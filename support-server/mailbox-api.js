import { jsonBody, reject, seal, unseal } from './mail-common.js'
import { aliases, describeOriginal, readOriginal } from './mailbox-storage.js'

const recipients = new Set(aliases)
const pageSize = 20
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const sensitive = /\b(?:oc1|ocs|ocr|txn|pdl_live|pdl_sdbx|gh[pousr]|github_pat|sk_live|sk_test)_[\w-]{8,}|-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----|\bBearer\s+[\w.~+/=-]{8,}|#(?:mail|delete-request|delete-cancel)=[a-f0-9]{64}/i

async function summary(env, row) {
  const { subject, from, canReply } = await unseal(env, 'mailbox:' + row.id, row.metadata)
  return {
    id: row.id, recipient: row.recipient, subject, from, receivedAt: row.received_at,
    read: row.read_at !== null, canReply: canReply === true,
  }
}

async function list(env, params) {
  for (const name of params.keys()) {
    if (!['recipient', 'offset'].includes(name) || params.getAll(name).length !== 1) reject()
  }
  const offset = params.get('offset') ?? '0'
  const recipient = params.get('recipient') ?? 'all'
  if (!/^\d+$/.test(offset) || !Number.isSafeInteger(Number(offset))) reject()
  if (recipient !== 'all' && !recipients.has(recipient)) reject()
  const db = env.SUPPORT_DB
  const filter = recipient === 'all' ? '' : 'WHERE m.recipient = ?'
  const args = recipient === 'all' ? [] : [recipient + '@nestarc.dev']
  const [page, counts] = await db.batch([
    db.prepare('SELECT m.id, m.recipient, m.metadata, m.received_at, m.read_at, ' +
      'EXISTS (SELECT 1 FROM support_mailbox_replies r WHERE r.message_id = m.id) AS replied ' +
      'FROM support_mailbox_messages m ' + filter + ' ORDER BY m.received_at DESC, m.id DESC LIMIT ? OFFSET ?')
      .bind(...args, pageSize + 1, Number(offset)),
    db.prepare('SELECT count(*) AS unread FROM support_mailbox_messages WHERE read_at IS NULL'),
  ])
  const items = await Promise.all(page.results.slice(0, pageSize).map(async row => {
    const { canReply, ...item } = await summary(env, row)
    return { ...item, replied: !!row.replied }
  }))
  return Response.json({ items, more: page.results.length > pageSize, unread: counts.results[0].unread })
}

async function detail(env, message) {
  const raw = await readOriginal(env, message.id)
  const { body, hasAttachments } = await describeOriginal(raw)
  const { results } = await env.SUPPORT_DB.prepare('SELECT id, body, created_at, status FROM support_mailbox_replies ' +
    'WHERE message_id = ? ORDER BY created_at, rowid').bind(message.id).all()
  const replies = await Promise.all(results.map(async row => ({
    body: await unseal(env, 'mailbox-reply:' + row.id, row.body),
    createdAt: row.created_at, status: row.status,
  })))
  return Response.json({ ...message, body, hasAttachments, replies })
}

async function original(env, id) {
  return new Response(await readOriginal(env, id), { headers: {
    'Content-Type': 'application/octet-stream',
    'Content-Disposition': 'attachment; filename="message.eml"',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'Cache-Control': 'private, no-store',
  } })
}

async function replyFields(request) {
  // A JSON escape can use six bytes per UTF-16 code unit. Bound streamed bodies as well.
  const limit = 32 * 1024
  if (!request.body || !/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) reject()
  if (Number(request.headers.get('content-length')) > limit) reject(413)
  const reader = request.body.getReader()
  const bytes = new Uint8Array(limit)
  let length = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (length + value.length > limit) {
      await reader.cancel()
      reject(413)
    }
    bytes.set(value, length)
    length += value.length
  }
  let data
  try {
    data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length)))
  } catch { reject() }
  if (typeof data?.requestId !== 'string' || !uuid.test(data.requestId) ||
      typeof data.body !== 'string' || Object.keys(data).length !== 2) reject()
  const body = data.body.replace(/\r\n?/g, '\n').trim()
  if (!body || body.length > 5000 || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\ud800-\udfff]/u.test(body) ||
      sensitive.test(body)) reject()
  return { body, id: data.requestId.toLowerCase() }
}

async function reply(request, env, message) {
  if (!message.canReply) reject(409)
  const { id, body } = await replyFields(request)
  const db = env.SUPPORT_DB
  const now = Date.now()
  const encrypted = await seal(env, 'mailbox-reply:' + id, body)
  // The client UUID identifies one logical send. A retry cannot change the message,
  // text or delivery status, even if the first response was lost after commit.
  const [, saved] = await db.batch([
    db.prepare("INSERT INTO support_mailbox_replies (id, message_id, body, created_at, status, due_at) " +
      "SELECT ?, id, ?, ?, 'queued', ? FROM support_mailbox_messages WHERE id = ? ON CONFLICT(id) DO NOTHING")
      .bind(id, encrypted, now, now, message.id),
    db.prepare('SELECT message_id, body, status FROM support_mailbox_replies WHERE id = ?').bind(id),
  ])
  const row = saved.results[0]
  if (!row || row.message_id !== message.id ||
      await unseal(env, 'mailbox-reply:' + id, row.body) !== body) reject(409)
  return Response.json({ status: row.status }, { status: 202 })
}

export async function mailboxApi(request, env, user, path) {
  if (!user) reject(401)
  if (user.admin !== true) reject(403)
  const params = new URL(request.url).searchParams
  if (path === '/mailbox/pending') {
    if (request.method !== 'GET') reject(405)
    const offset = params.get('offset') ?? '0'
    if (params.size > Number(params.has('offset')) || !/^\d+$/.test(offset) || !Number.isSafeInteger(Number(offset))) reject()
    const { results } = await env.SUPPORT_DB.prepare(`SELECT id,payload,expires_at FROM support_mail_intake
      WHERE deletion_case_id IS NULL AND expires_at > ? ORDER BY expires_at DESC,id DESC LIMIT ? OFFSET ?`)
      .bind(Date.now(), pageSize + 1, Number(offset)).all()
    const items = await Promise.all(results.slice(0, pageSize).map(async row => {
      const { address, subject, body } = await unseal(env, 'intake:' + row.id, row.payload)
      return { from: address, subject, body, expiresAt: row.expires_at }
    }))
    return Response.json({ items, more: results.length > pageSize })
  }
  if (path === '/mailbox') {
    if (request.method !== 'GET') reject(405)
    return list(env, params)
  }
  const match = /^\/mailbox\/([a-zA-Z0-9_-]{1,128})(?:\/(original|read|reply))?$/.exec(path)
  if (!match) reject(404)
  const [, id, action] = match
  if (request.method !== (action === 'read' || action === 'reply' ? 'POST' : 'GET')) reject(405)
  if (params.size) reject()
  const db = env.SUPPORT_DB
  if (action === 'read') {
    if (Object.keys(await jsonBody(request)).length) reject()
    const updated = await db.prepare('UPDATE support_mailbox_messages SET read_at = coalesce(read_at, ?) ' +
      'WHERE id = ? RETURNING id').bind(Date.now(), id).first()
    if (!updated) reject(404)
    return Response.json({ read: true })
  }
  const row = await db.prepare('SELECT id, recipient, metadata, received_at, read_at FROM support_mailbox_messages WHERE id = ?')
    .bind(id).first()
  if (!row) reject(404)
  if (action === 'original') return original(env, id)
  const message = await summary(env, row)
  return action === 'reply' ? reply(request, env, message) : detail(env, message)
}
