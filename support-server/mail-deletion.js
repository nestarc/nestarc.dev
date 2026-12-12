import { normalizeAddress } from './mail-mime.js'
import { allowed, hash, jsonBody, mailConfig, quota, randomHex, reject, seal } from './mail-common.js'
import { guestDeletion } from './retention.js'

const lifetime = 15 * 60_000
const accepted = () => Response.json({ accepted: true }, { status: 202 })

// The subject reference is a routing hint, never permission to change the case.
async function start(request, env, config, data) {
  const address = normalizeAddress(typeof data.address === 'string' ? data.address.trim() : '')
  const match = typeof data.reference === 'string' &&
    /^(?:N-([a-f0-9]{32})|\[N-([a-f0-9]{32})\])$/i.exec(data.reference.trim())
  if (!address || !match || !allowed(config, address)) return accepted()
  const db = env.SUPPORT_DB
  const now = Date.now()
  const ip = await hash(env, 'deletion-ip', request.headers.get('CF-Connecting-IP') || 'local')
  if (!await quota(db, 'delete-ip:' + ip, 20, 3600000, now)) return accepted()
  const tag = await hash(env, 'tag', (match[1] || match[2]).toLowerCase())
  const sender = await hash(env, 'address', address)
  const key = await hash(env, 'guest-deletion', [tag, sender])
  const ticket = await db.prepare(`SELECT id, deletion_requested_at AS pending, guest_deletion_key AS stopped FROM support_cases
    WHERE id IN (SELECT case_id FROM support_mail_contacts
        WHERE reply_hash = ? AND address_hash = ? AND verified_at IS NOT NULL
      UNION ALL SELECT id FROM support_cases WHERE guest_deletion_key = ?)
    AND channel = 'email' AND owner_id = 'mail:' || id AND deletion_approved_at IS NULL`)
    .bind(tag, sender, key).first()
  if (!ticket || !await quota(db, 'delete:' + key, 1, 60000, now) ||
      !await quota(db, 'send:' + sender, 4, 3600000, now) ||
      !await quota(db, 'all-deletions', 50, 3600000, now)) return accepted()

  const action = ticket.pending === null ? 'request' : 'cancel'
  const id = crypto.randomUUID()
  const job = crypto.randomUUID()
  const token = randomHex()
  const lang = data.lang === 'ko' ? 'ko' : 'en'
  const payload = await seal(env, 'intake:' + id, { address, lang, action, suffix: (match[1] || match[2]).slice(-8).toLowerCase() })
  // Do not replace the undo proof if a confirmation or STOP won the race.
  const eligible = `SELECT id FROM support_cases WHERE id = ? AND owner_id = 'mail:' || id
    AND deletion_requested_at IS ? AND guest_deletion_key IS ? AND deletion_approved_at IS NULL`
  const params = [ticket.id, ticket.pending, ticket.stopped]
  await db.batch([
    db.prepare(`DELETE FROM support_mail_intake WHERE deletion_case_id IN (${eligible})`).bind(...params),
    db.prepare(`INSERT INTO support_mail_intake(id,payload,token_hash,expires_at,deletion_case_id)
      SELECT ?,?,?,?,id FROM (${eligible})`)
      .bind(id, payload, await hash(env, 'delete-' + action, token), now + lifetime, ...params),
    db.prepare(`INSERT INTO support_mail_outbox(id,intake_id,kind,challenge,created_at,due_at)
      SELECT ?,id,'confirm',?,?,? FROM support_mail_intake WHERE id = ?`)
      .bind(job, await seal(env, 'confirm:' + job, token), now, now, id),
  ])
  return accepted()
}

export async function manageGuestDeletion(request, env, path) {
  const config = mailConfig(env)
  if (!config) reject(404)
  const data = await jsonBody(request)
  if (path === '/email/deletion/start') return start(request, env, config, data)
  const { token, action } = data
  if (!['request', 'cancel'].includes(action) || typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) reject()
  const digest = await hash(env, 'delete-' + action, token)
  const row = await env.SUPPORT_DB.prepare(`SELECT deletion_case_id AS id FROM support_mail_intake
    WHERE token_hash = ? AND deletion_case_id IS NOT NULL AND expires_at > ?`)
    .bind(digest, Date.now()).first()
  if (!row) reject(404)
  const cancelToken = action === 'request' ? randomHex() : null
  const replacement = cancelToken ? await hash(env, 'delete-cancel', cancelToken) : null
  await guestDeletion(env, row.id, action, digest, replacement)
  return Response.json(cancelToken ? { pending: true, cancelToken } : { pending: false })
}
