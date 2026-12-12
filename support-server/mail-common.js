import { normalizeAddress } from './mail-mime.js'

const encoder = new TextEncoder()
const decoder = new TextDecoder()
const staging = 'https://nestarc-support-staging.pages.dev'
const production = 'https://nestarc.dev'
export const day = 86_400_000

export function intakeOnly(env) {
  return env.SUPPORT_ORIGIN === staging && env.SUPPORT_MAIL_ENABLED === 'receive-only' &&
    env.SUPPORT_MAIL_ADDRESS === 'support-test@nestarc.dev'
}

export function mailConfig(env) {
  if (env.SUPPORT_MAIL_ENABLED !== 'true' || !/^[a-f0-9]{64}$/.test(env.SUPPORT_MAIL_SECRET || '') ||
      [env.SUPPORT_SALES_SECRET, env.SUPPORT_GITHUB_CLIENT_SECRET].includes(env.SUPPORT_MAIL_SECRET)) return null
  const origin = env.SUPPORT_ORIGIN
  const address = env.SUPPORT_MAIL_ADDRESS
  if (origin === production && address === 'support@nestarc.dev' && !env.SUPPORT_MAIL_TEST_TO)
    return { address, origin }
  if (origin !== staging && !/^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/.test(origin)) return null
  const only = normalizeAddress(env.SUPPORT_MAIL_TEST_TO || '')
  if (address === 'support-test@nestarc.dev' && only && !only.endsWith('@nestarc.dev'))
    return { address, origin, only }
  return null
}

export function allowed(config, address) {
  return !!address && address === normalizeAddress(address) &&
    !address.endsWith('@nestarc.dev') && (!config.only || config.only === address)
}

export function reject(status = 400) {
  throw new Response(null, { status })
}

function hex(bytes) {
  return [...bytes].map(n => n.toString(16).padStart(2, '0')).join('')
}

export const randomHex = () => hex(crypto.getRandomValues(new Uint8Array(32)))

export async function hash(env, label, value) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(env.SUPPORT_MAIL_SECRET),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const bytes = await crypto.subtle.sign('HMAC', key, encoder.encode(JSON.stringify([env.SUPPORT_ORIGIN, label, value])))
  return hex(new Uint8Array(bytes))
}

export async function cipher(env) {
  const key = await hash(env, 'mail/key', 'v1')
  return crypto.subtle.importKey('raw', Uint8Array.from(key.match(/../g), pair => parseInt(pair, 16)), 'AES-GCM', false, ['encrypt', 'decrypt'])
}

export async function seal(env, context, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode(context) },
    await cipher(env), encoder.encode(JSON.stringify(value)))
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(data)))
}

export async function unseal(env, context, value) {
  const bytes = Uint8Array.from(atob(value), c => c.charCodeAt(0))
  const raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12),
    additionalData: encoder.encode(context) }, await cipher(env), bytes.slice(12))
  return JSON.parse(decoder.decode(raw))
}

export const replyTag = async (env, id) => (await hash(env, 'reply', id)).slice(0, 32)

// One atomic upsert per counter. Account for untrusted email separately from GitHub writes.
export async function quota(db, bucket, limit, duration, now) {
  const row = await db.prepare(`INSERT INTO support_mail_limits(bucket, requests, expires_at)
    VALUES (?, 1, ?) ON CONFLICT(bucket) DO UPDATE SET
    requests = CASE WHEN expires_at <= ? THEN 1 ELSE requests + 1 END,
    expires_at = CASE WHEN expires_at <= ? THEN excluded.expires_at ELSE expires_at END
    WHERE expires_at <= ? OR requests < ? RETURNING requests`)
    .bind(bucket, now + duration, now, now, now, limit).first()
  return !!row
}

export async function contact(env, caseId, address, lang, id = crypto.randomUUID()) {
  return [id, caseId, await seal(env, 'address:' + id, address), await hash(env, 'address', address), lang,
    await hash(env, 'tag', await replyTag(env, id))]
}

export async function jsonBody(request) {
  if (!request.body || !/^application\/json(?:;|$)/i.test(request.headers.get('content-type') || '')) reject()
  const reader = request.body.getReader()
  const bytes = new Uint8Array(1024)
  let length = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (length + value.length > bytes.length) {
      await reader.cancel()
      reject(413)
    }
    bytes.set(value, length)
    length += value.length
  }
  const body = await new Response(bytes.slice(0, length)).json().catch(() => reject())
  if (!body || typeof body !== 'object' || Array.isArray(body)) reject()
  return body
}
