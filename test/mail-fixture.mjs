import assert from 'node:assert/strict'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { handleRequest } from '../support-server/index.js'
import worker from '../support-server/mail-worker.js'

export const origin = 'https://nestarc-support-staging.pages.dev'
export const address = 'customer@example.com'
export const mailbox = 'support-test@nestarc.dev'

function migrate(sql) {
  const migrations = new URL('../migrations/', import.meta.url)
  for (const file of readdirSync(migrations).filter(name => name.endsWith('.sql')).sort()) {
    sql.exec(readFileSync(new URL(file, migrations), 'utf8'))
  }
}

function memoryD1(sql) {
  const meta = sql.prepare('SELECT changes() AS changes, last_insert_rowid() AS last_row_id')
  return {
    prepare(text) {
      const stmt = sql.prepare(text)
      function bind(...args) {
        function execute() {
          const results = stmt.all(...args)
          return { success: true, results, meta: meta.get() }
        }
        return {
          bind,
          async first(column) {
            const row = stmt.get(...args)
            return column === undefined ? row ?? null : row?.[column] ?? null
          },
          async run() { return execute() },
          async all() { return execute() },
          execute,
        }
      }
      return bind()
    },
    async batch(queries) {
      // Execute synchronously so no other request can interleave with the transaction.
      sql.exec('BEGIN')
      try {
        const results = queries.map(query => query.execute())
        sql.exec('COMMIT')
        return results
      } catch (error) {
        sql.exec('ROLLBACK')
        throw error
      }
    },
  }
}

export function form(fields) {
  const value = new FormData()
  for (const [key, field] of Object.entries(fields)) value.append(key, field)
  return value
}

export function inbound({
  from = address, to = mailbox, subject = 'Installation question', body = 'Can you help with setup?',
  messageId = '<' + randomUUID() + '@example.com>', headers = {},
} = {}) {
  const fields = {
    'Authentication-Results': 'mx.cloudflare.net; spf=pass; dkim=pass; dmarc=pass',
    From: from, To: to, Subject: subject, Date: new Date().toUTCString(), 'Message-ID': messageId,
    'MIME-Version': '1.0', 'Content-Type': 'text/plain; charset=utf-8',
    'Content-Transfer-Encoding': '8bit', ...headers,
  }
  const lines = Object.entries(fields).map(([key, value]) => key + ': ' + value)
  const raw = new TextEncoder().encode([...lines, '', body, ''].join('\r\n'))
  const message = {
    from, to, headers: new Headers(fields), rawSize: raw.byteLength, raw: new Response(raw).body,
    setReject(reason) { message.rejected = reason },
  }
  return message
}

export function codeFrom(message) {
  const match = message?.text?.match(/\b([0-9]{6})\b/)
  assert.ok(match, 'Expected a six-digit code in the delivered message')
  return match[1]
}

export function tokenFrom(message) {
  const match = message?.text?.match(/https:\/\/[^\s<>"#]+#mail=([0-9a-f]{64})(?![0-9a-f])/)
  assert.ok(match, 'Expected an HTTPS confirmation link with a token in the fragment')
  const url = new URL(match[0])
  assert.equal(url.origin, origin)
  assert.match(url.pathname, /^\/(ko\/)?support\/$/)
  assert.ok(!url.search.includes(match[1]))
  return match[1]
}

// A restored test database already has its schema. Only give it local storage bindings.
export function storageBindings(sql, files) {
  return {
    SUPPORT_DB: memoryD1(sql),
    SUPPORT_FILES: {
      async head(key) { return files.has(key) ? { size: files.get(key).byteLength } : null },
      async put(key, bytes) { files.set(key, new Uint8Array(await new Response(bytes).arrayBuffer())) },
      async get(key) { return files.has(key) ? { body: files.get(key), size: files.get(key).byteLength } : null },
      async delete(keys) { for (const key of [keys].flat()) files.delete(key) },
    },
  }
}

export function fixture(t, overrides = {}) {
  const sql = new DatabaseSync(':memory:')
  t.after(() => sql.close())
  migrate(sql)
  const sent = []
  const files = new Map()
  const env = {
    ...storageBindings(sql, files),
    SUPPORT_GITHUB_CLIENT_ID: 'fixture-client',
    SUPPORT_GITHUB_CLIENT_SECRET: 'fixture-secret',
    SUPPORT_ADMIN_IDS: '2',
    SUPPORT_ORIGIN: origin,
    SUPPORT_MAIL_ADDRESS: mailbox,
    SUPPORT_MAIL_SECRET: 'a'.repeat(64),
    SUPPORT_MAIL_TEST_TO: address,
    SUPPORT_MAIL_ENABLED: 'true',
    SUPPORT_EMAIL: {
      async send(message) {
        sent.push(message)
        return { messageId: randomUUID() + '@example.com' }
      },
    },
    ...overrides,
  }
  const sessions = new Map()
  for (const id of [1, 2, 3]) {
    const token = randomBytes(32).toString('base64url')
    sql.prepare('INSERT INTO support_sessions(digest, github_id, login, expires_at) VALUES (?, ?, ?, ?)')
      .run(createHash('sha256').update(token).digest('base64url'), String(id), 'user-' + id, Date.now() + 3600000)
    sessions.set(id, '__Host-nestarc_support=' + token)
  }

  function request(id, path, fields) {
    const headers = new Headers({
      Origin: env.SUPPORT_ORIGIN,
      'X-Nestarc-Support': '1',
      'CF-Connecting-IP': '192.0.2.' + (id || 99),
    })
    if (id != null) headers.set('Cookie', sessions.get(id))
    let body = fields
    if (fields !== undefined && !(fields instanceof FormData)) {
      headers.set('Content-Type', 'application/json')
      body = JSON.stringify(fields)
    }
    const req = new Request(env.SUPPORT_ORIGIN + '/support-api' + path, {
      method: fields === undefined ? 'GET' : 'POST', headers, body,
    })
    return handleRequest(req, env, () => assert.fail('Unexpected OAuth request'))
  }

  async function create(owner = 1, fields = {}) {
    const response = await request(owner, '/cases', form({
      subject: 'Help with setup', product: 'outbox-console', category: 'technical', body: 'Initial web question',
      ...fields,
    }))
    assert.equal(response.status, 200)
    const { id } = await response.json()
    assert.ok(id)
    return id
  }
  async function receive(options) {
    const message = inbound(options)
    await worker.email(message, env)
    return message
  }
  const flush = () => worker.scheduled({}, env)
  return { env, sql, sent, files, request, create, receive, flush }
}
