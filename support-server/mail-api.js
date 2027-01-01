import { normalizeAddress } from './mail-mime.js'
import { allowed, contact, hash, jsonBody, mailConfig, quota, reject, seal, unseal } from './mail-common.js'

export async function mailDetail(env, id) {
  const row = await env.SUPPORT_DB.prepare(`SELECT c.id, c.address, c.verified_at, (
    SELECT status FROM support_mail_outbox WHERE contact_id = c.id
    ORDER BY created_at DESC, rowid DESC LIMIT 1) AS delivery
    FROM support_mail_contacts c WHERE c.case_id = ? AND (c.verified_at IS NOT NULL OR c.expires_at > ?)`)
    .bind(id, Date.now()).first()
  if (!row) return { state: 'none', masked: null, delivery: null }
  const address = await unseal(env, 'address:' + row.id, row.address)
  const [user, domain] = address.split('@')
  return { state: row.verified_at ? 'verified' : 'pending',
    masked: user[0] + '•••@' + domain, delivery: row.delivery }
}

// A review is not a resend or a change to the provider outcome.
export async function reviewDelivery(request, env, user, id) {
  if (!user.admin) reject(403)
  if (!mailConfig(env)) reject(404)
  const { messageId } = await jsonBody(request)
  if (typeof messageId !== 'string' || messageId.length !== 36) reject()
  const result = await env.SUPPORT_DB.prepare(`UPDATE support_mail_outbox
    SET reviewed_at = ?, reviewed_by = ?
    WHERE kind = 'reply' AND message_id = ? AND reviewed_at IS NULL AND status IN ('failed','uncertain')
    AND contact_id = (SELECT id FROM support_mail_contacts WHERE case_id = ?) RETURNING id`)
    .bind(Date.now(), user.id, messageId, id).first()
  if (!result) reject(409)
  return Response.json({ id })
}

// Pin the verified contact for the write without exposing its ID to the browser.
export async function replyContact(env, config, id) {
  const row = await env.SUPPORT_DB.prepare(`SELECT id, address FROM support_mail_contacts
    WHERE case_id = ? AND verified_at IS NOT NULL`).bind(id).first()
  if (!row || !allowed(config, await unseal(env, 'address:' + row.id, row.address))) reject(409)
  return row.id
}

// Customer controls for a case already owned by a GitHub account.
export async function manageMail(request, env, user, id) {
  const config = mailConfig(env)
  if (!config) reject(404)
  if (user.admin) reject(403)
  const db = env.SUPPORT_DB
  const data = await jsonBody(request)
  const ticket = await db.prepare(`SELECT status,deletion_approved_at FROM support_cases
    WHERE id = ? AND owner_id = ?`).bind(id, user.id).first()
  if (!ticket) reject(404)
  if (data.action === 'disable') {
    await db.prepare('DELETE FROM support_mail_contacts WHERE case_id = ?').bind(id).run()
    return Response.json({ id })
  }
  if (ticket.status !== 'open' || ticket.deletion_approved_at !== null) reject(409)
  const now = Date.now()
  if (data.action === 'verify') {
    if (typeof data.code !== 'string' || !/^\d{6}$/.test(data.code)) reject()
    const match = await hash(env, 'code:' + id, data.code)
    const [result] = await db.batch([
      db.prepare(`UPDATE support_mail_contacts SET attempts = attempts + 1,
        verified_at = CASE WHEN code_hash = ? THEN ? END,
        expires_at = CASE WHEN code_hash = ? THEN NULL ELSE expires_at END,
        code_hash = CASE WHEN code_hash = ? THEN NULL ELSE code_hash END
        WHERE case_id = ? AND verified_at IS NULL AND expires_at > ? AND attempts < 5
        RETURNING verified_at`).bind(match, now, match, match, id, now),
      db.prepare(`DELETE FROM support_mail_contacts WHERE case_id = ? AND attempts >= 5 AND verified_at IS NULL`).bind(id),
    ])
    if (!result.results[0]?.verified_at) reject()
    return Response.json({ id })
  }
  if (data.action !== 'request' || typeof data.address !== 'string') reject()
  const address = normalizeAddress(data.address.trim())
  if (!allowed(config, address)) reject()
  const values = await contact(env, id, address, data.lang === 'ko' ? 'ko' : 'en')
  if (!await quota(db, 'request:' + id, 1, 60000, now) ||
      !await quota(db, 'send:' + values[3], 4, 3600000, now) ||
      !await quota(db, 'all-codes', 50, 3600000, now)) reject(429)
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0')
  const job = crypto.randomUUID()
  const [, inserted] = await db.batch([
    db.prepare('DELETE FROM support_mail_contacts WHERE case_id = ? AND verified_at IS NULL').bind(id),
    db.prepare(`INSERT INTO support_mail_contacts (id,case_id,address,address_hash,lang,reply_hash,code_hash,expires_at)
      SELECT ?,?,?,?,?,?,?,? FROM support_cases WHERE id = ? AND owner_id = ? AND status = 'open'
        AND deletion_approved_at IS NULL ON CONFLICT(case_id) DO NOTHING RETURNING id`)
      .bind(...values, await hash(env, 'code:' + id, code), now + 600000, id, user.id),
    db.prepare(`INSERT INTO support_mail_outbox (id,contact_id,kind,challenge,created_at,due_at)
      SELECT ?,id,'code',?,?,? FROM support_mail_contacts WHERE id = ?`)
      .bind(job, await seal(env, 'code:' + job, code), now, now, values[0]),
  ])
  if (!inserted.results.length) reject(409)
  return Response.json({ id }, { status: 202 })
}

// Only the explicit confirmation POST consumes a one-time link. A logged-in
// account does not acquire ownership just by opening someone else's mail.
export async function confirmMail(request, env, user) {
  const config = mailConfig(env)
  if (!config) reject(404)
  const { token, link } = await jsonBody(request)
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token) || typeof link !== 'boolean') reject()
  if (link && (!user || user.admin)) reject(user ? 403 : 401)
  const db = env.SUPPORT_DB
  const digest = await hash(env, 'intake', token)
  const pending = await db.prepare(`SELECT id,payload FROM support_mail_intake
    WHERE token_hash = ? AND deletion_case_id IS NULL AND expires_at > ?`).bind(digest, Date.now()).first()
  if (!pending) reject(404)
  const { address, subject, body, lang } = await unseal(env, 'intake:' + pending.id, pending.payload)
  if (!allowed(config, address)) reject(403)
  const id = crypto.randomUUID()
  const actor = link ? user.id : 'mail:' + id
  const author = link ? user.name : 'Email'
  // The first confirmation already carries a reply tag derived from this ID.
  // Linking changes the owner, never the reference the sender will reply to.
  const values = await contact(env, id, address, lang, pending.id)
  const now = Date.now()
  // Recheck the token in the transaction. If another request wins the race
  // the random case ID never exists, so no dependent row can be inserted.
  const [created] = await db.batch([
    db.prepare(`INSERT INTO support_cases
      (id,owner_id,author,subject,product,category,created_at,updated_at,last_role,channel)
      SELECT ?,?,?,?,'other','other',?,?,'customer','email' FROM support_mail_intake
      WHERE id = ? AND token_hash = ? AND expires_at > ? RETURNING id`)
      .bind(id, actor, author, subject, now, now, pending.id, digest, now),
    db.prepare(`INSERT INTO support_messages (id,case_id,author,role,body,created_at)
      SELECT ?,id,'Email','customer',?,? FROM support_cases WHERE id = ?`)
      .bind(crypto.randomUUID(), body, now, id),
    db.prepare(`INSERT INTO support_mail_contacts (id,case_id,address,address_hash,lang,reply_hash,verified_at)
      SELECT ?,?,?,?,?,?,? FROM support_cases WHERE id = ?`).bind(...values, now, id),
    db.prepare('DELETE FROM support_mail_intake WHERE id = ?').bind(pending.id),
  ]).catch(error => {
    if (error.message?.includes('support_case_quota')) reject(429)
    throw error
  })
  if (!created.results.length) reject(409)
  return Response.json({ id }, { status: 201 })
}

// Batched with the admin reply and audit record. No copy of the body in the queue.
export function queueReply(db, caseId, messageId, now) {
  return db.prepare(`INSERT INTO support_mail_outbox (id,contact_id,message_id,kind,created_at,due_at)
    SELECT ?,a.id,m.id,'reply',?,? FROM support_mail_contacts a
    JOIN support_messages m ON m.case_id = a.case_id
    WHERE a.case_id = ? AND a.verified_at IS NOT NULL AND m.id = ? AND m.role = 'admin'`)
    .bind(crypto.randomUUID(), now, now, caseId, messageId)
}
