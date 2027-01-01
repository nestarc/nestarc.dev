import PostalMime from 'postal-mime'
import { allowed, cipher, day, hash, mailConfig, reject, seal, unseal } from './mail-common.js'
import { normalizeAddress, operatorReplyAddress } from './mail-mime.js'

export const aliases = ['support', 'contact', 'sales', 'billing', 'privacy', 'security']
const addresses = new Set(aliases.map(alias => alias + '@nestarc.dev'))
const previewLimit = 1024 * 1024
const key = id => 'mailbox/' + id + '.eml'

export function mailboxEnabled(env) {
  return env.SUPPORT_MAILBOX_ENABLED === 'true' && !!env.SUPPORT_FILES &&
    mailConfig(env)?.origin === 'https://nestarc.dev'
}

function clean(value) {
  return (value || '').replace(/[\x00-\x1f\x7f-\x9f\u2028-\u202e\u2066-\u2069]+/gu, ' ').trim().slice(0, 300)
}

// Parse just the headers of large or malformed messages. Keep the original
// available as a download even if the safe text preview is unavailable.
async function parse(raw) {
  const options = { maxHeadersSize: 65536, maxPartCount: 80, maxNestingDepth: 8,
    maxRfc822NestingDepth: 0, forceRfc822Attachments: true }
  if (raw.length <= previewLimit) {
    try { return await PostalMime.parse(raw, options) } catch {}
  }
  const head = new TextDecoder().decode(raw.subarray(0, 65536)).split(/\r?\n\r?\n/, 1)[0]
  try {
    return { ...await PostalMime.parse(head + '\r\n\r\n', options), limited: true }
  } catch { return { limited: true } }
}

export async function describeOriginal(raw) {
  const mail = await parse(raw)
  // Vue renders the result as text only. Never embed remote images, links or HTML.
  const body = mail.text || mail.html?.slice(0, 80000).replace(/<[^<>]{0,1024}>/g, ' ') || ''
  return { body: body.trim().slice(0, 40000), hasAttachments: !!mail.attachments?.length || !!mail.limited }
}

const aad = id => new TextEncoder().encode('original:' + id)

async function storeOriginal(env, id, raw) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad(id) },
    await cipher(env), raw)
  const bytes = new Uint8Array(iv.length + encrypted.byteLength)
  bytes.set(iv)
  bytes.set(new Uint8Array(encrypted), iv.length)
  await env.SUPPORT_FILES.put(key(id), bytes, { httpMetadata: { contentType: 'application/octet-stream' } })
}

export async function readOriginal(env, id) {
  const object = await env.SUPPORT_FILES.get(key(id))
  if (!object) reject(404)
  const bytes = new Uint8Array(await new Response(object.body).arrayBuffer())
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12),
    additionalData: aad(id) }, await cipher(env), bytes.subarray(12)))
}

// For private retention checks only. No public route, message contents or deletion authority.
export async function reviewMailboxRemoval(env, id) {
  if (typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id)) throw new Error('Expected an inbox message ID')
  const [object, row] = await Promise.all([
    env.SUPPORT_FILES.head(key(id)),
    env.SUPPORT_DB.prepare(`SELECT
      EXISTS (SELECT 1 FROM support_mailbox_messages WHERE id = ?) AS message,
      EXISTS (SELECT 1 FROM support_mailbox_pending WHERE id = ?) AS pending,
      count(*) AS replies, count(*) FILTER (WHERE status IN ('queued','sending','uncertain')) AS unsettled
      FROM support_mailbox_replies WHERE message_id = ?`).bind(id, id, id).first(),
  ])
  if ((object !== null && !Number.isSafeInteger(object?.size)) || ![0, 1].includes(row?.message) ||
      row.pending !== 0 || !Number.isSafeInteger(row.replies) || !Number.isSafeInteger(row.unsettled)) {
    throw new Error('Incomplete inbox check')
  }
  return { original: object !== null, message: !!row.message, replies: row.replies, unsettled: row.unsettled }
}

// One read-only page for a private restore or pre-migration inventory. Report
// only opaque IDs. An untracked object may have been intentionally removed.
export async function reviewMailboxOriginals(env, cursor) {
  const page = await env.SUPPORT_FILES.list({ prefix: 'mailbox/', limit: 50, cursor })
  if (!Array.isArray(page?.objects) || typeof page.truncated !== 'boolean' ||
      (page.truncated && (!page.cursor || page.cursor === cursor))) throw new Error('Incomplete inbox listing')
  const ids = page.objects.map(object => /^mailbox\/([a-f0-9]{64})\.eml$/.exec(object.key)?.[1]).filter(Boolean)
  const { results } = ids.length ? await env.SUPPORT_DB.prepare(`WITH originals(id) AS (VALUES ${ids.map(() => '(?)').join(',')})
    SELECT id FROM originals o WHERE NOT EXISTS (SELECT 1 FROM support_mailbox_messages WHERE id = o.id)
    AND NOT EXISTS (SELECT 1 FROM support_mailbox_pending WHERE id = o.id)`).bind(...ids).all() : { results: [] }
  return {
    checked: ids.length, unexpectedKeys: page.objects.length - ids.length,
    untracked: results.map(row => row.id), cursor: page.truncated ? page.cursor : null,
  }
}

export async function routeMail(message, env, config, receive) {
  const recipient = normalizeAddress(message.to)
  if (!addresses.has(recipient)) reject()
  if (message.rawSize > 25 * 1024 * 1024) reject(413)
  const raw = new Uint8Array(await new Response(message.raw).arrayBuffer())
  if (recipient === config.address && raw.length <= 256 * 1024) {
    try {
      return await receive({ to: recipient, from: message.from, rawSize: raw.length,
        raw: new Response(raw).body }, env, config)
    } catch (error) {
      // A rejected MIME format never gets appended to a case. Only the operator
      // may inspect it. Storage failures must propagate for provider retry.
      if (!(error instanceof Response)) throw error
    }
  }
  const mail = await parse(raw)
  const verified = operatorReplyAddress(mail, message.from)
  const from = verified || normalizeAddress(mail.from?.address) || normalizeAddress(message.from) || ''
  const subject = clean(mail.subject)
  // Never bypass consent for tagged, rejected case replies or opt-outs.
  const canReply = !!verified && !/\[N-/i.test(subject) && !/^STOP$/i.test(mail.text?.trim() || '')
  const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', raw)))
  const id = await hash(env, 'mailbox-id', [recipient, message.from, fingerprint])
  const metadata = await seal(env, 'mailbox:' + id, { subject, from, canReply })
  const now = Date.now()
  const db = env.SUPPORT_DB
  // Reserve before writing the original. An identical redelivery can finish
  // an interrupted upload without resetting an already published message.
  await db.prepare(`INSERT INTO support_mailbox_pending(id,recipient,metadata,received_at,check_at)
    SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM support_mailbox_messages WHERE id = ?)
    ON CONFLICT(id) DO UPDATE SET check_at = excluded.check_at`).bind(id, recipient, metadata, now, now + 300000, id).run()
  if (!await db.prepare('SELECT 1 FROM support_mailbox_pending WHERE id = ?').bind(id).first()) return
  await storeOriginal(env, id, raw)
  await publishOriginal(db, id)
}

async function publishOriginal(db, id) {
  await db.batch([
    db.prepare(`INSERT INTO support_mailbox_messages(id,recipient,metadata,received_at)
      SELECT id,recipient,metadata,received_at FROM support_mailbox_pending WHERE id = ?
      ON CONFLICT(id) DO NOTHING`).bind(id),
    db.prepare('DELETE FROM support_mailbox_pending WHERE id = ?').bind(id),
  ])
}

// Recover only known uploads. Never recreate manually removed correspondence
// merely because a restored bucket also contains an older copy of the object.
async function reconcileOriginals(env, now) {
  const db = env.SUPPORT_DB
  const { results } = await db.prepare(`UPDATE support_mailbox_pending SET check_at = ?
    WHERE id IN (SELECT id FROM support_mailbox_pending WHERE check_at <= ? ORDER BY check_at LIMIT 5)
    RETURNING id, received_at`).bind(now + 300000, now).all()
  for (const { id, received_at } of results) {
    const object = await env.SUPPORT_FILES.head(key(id))
    if (object === null) {
      if (received_at <= now - day) await db.prepare(`DELETE FROM support_mailbox_pending
        WHERE id = ? AND received_at = ? AND check_at = ?`).bind(id, received_at, now + 300000).run()
    } else if (Number.isSafeInteger(object?.size) && object.size > 0) {
      await publishOriginal(db, id)
    } else {
      throw new Error('Incomplete inbox check')
    }
  }
}

export async function dispatchMailbox(env, config, deliver) {
  const db = env.SUPPORT_DB
  const now = Date.now()
  await db.prepare("UPDATE support_mailbox_replies SET status = 'uncertain' WHERE status = 'sending' AND due_at <= ?")
    .bind(now).run()
  const { results } = await db.prepare(`SELECT r.id,r.message_id,r.body,m.recipient,m.metadata
    FROM support_mailbox_replies r JOIN support_mailbox_messages m ON m.id = r.message_id
    WHERE r.status = 'queued' AND r.due_at <= ? ORDER BY r.due_at, r.rowid LIMIT 5`).bind(now).all()
  for (const row of results) {
    const claimed = await db.prepare(`UPDATE support_mailbox_replies SET status = 'sending', attempts = attempts + 1,
      due_at = ? WHERE id = ? AND status = 'queued' AND due_at <= ? RETURNING attempts`)
      .bind(now + 600000, row.id, now).first()
    if (!claimed) continue
    const finish = (state, due = now) => db.prepare(`UPDATE support_mailbox_replies SET status = ?, due_at = ?
      WHERE id = ? AND status = 'sending'`).bind(state, due, row.id).run()
    const meta = await unseal(env, 'mailbox:' + row.message_id, row.metadata)
    if (meta.canReply !== true || !allowed(config, meta.from) || !addresses.has(row.recipient)) {
      await finish('failed')
      continue
    }
    const text = await unseal(env, 'mailbox-reply:' + row.id, row.body)
    await deliver(env, {
      from: { name: 'Nestarc', email: row.recipient }, to: meta.from, replyTo: row.recipient,
      subject: 'Re: ' + (clean(meta.subject).replace(/^(re:\s*)+/i, '') || 'Nestarc'),
      text, headers: { 'Auto-Submitted': 'auto-generated' },
    }, claimed, finish, now)
  }
  await reconcileOriginals(env, now)
}
