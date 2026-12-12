import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { handleRequest } from '../support-server/index.js'

const origin = 'https://nestarc.dev'
const sessionCookie = '__Host-nestarc_support'
const migration = readFileSync(new URL('../migrations/0002_support_auth.sql', import.meta.url), 'utf8')

function memoryD1(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(migration)

  function prepare(sql, args = []) {
    const stmt = db.prepare(sql)
    return {
      bind: (...values) => prepare(sql, values),
      async first(column) {
        const row = stmt.get(...args)
        return column === undefined ? row ?? null : row?.[column] ?? null
      },
      async all() {
        const results = stmt.all(...args)
        const meta = db.prepare('SELECT changes() AS changes, last_insert_rowid() AS last_row_id').get()
        return { success: true, results, meta }
      },
      async run() {
        return this.all()
      },
    }
  }

  return {
    prepare,
    async batch(statements) {
      db.exec('BEGIN')
      try {
        const results = []
        for (const statement of statements) results.push(await statement.all())
        db.exec('COMMIT')
        return results
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
  }
}

function fixture(t, profile = { id: 42, login: 'octo-support' }, redirectAt = 0) {
  const env = {
    SUPPORT_DB: memoryD1(t),
    SUPPORT_FILES: {},
    SUPPORT_GITHUB_CLIENT_ID: 'fixture-client',
    SUPPORT_GITHUB_CLIENT_SECRET: 'fixture-secret',
    SUPPORT_ADMIN_IDS: '42,51',
  }
  const calls = []
  async function github(input, options) {
    const request = new Request(input, options)
    const url = new URL(request.url)
    calls.push(request)
    if (calls.length === redirectAt) return Response.redirect('https://example.invalid/', 307)
    if (url.href === 'https://github.com/login/oauth/access_token') {
      return Response.json({ access_token: 'fixture-access-token', token_type: 'bearer' })
    }
    if (url.href === 'https://api.github.com/user') return Response.json(profile)
    throw new Error('Unexpected GitHub request')
  }

  function send(path, cookie = '', headers) {
    const request = new Request(origin + '/support-api/' + path, {
      method: headers ? 'POST' : 'GET',
      headers: { ...(cookie && { cookie }), ...headers },
    })
    return handleRequest(request, env, github)
  }

  async function begin() {
    const response = await send('login?lang=ko&product=outbox-console')
    assert.equal(response.status, 302)
    const url = new URL(response.headers.get('location'))
    assert.equal(url.origin + url.pathname, 'https://github.com/login/oauth/authorize')
    assert.equal(url.searchParams.get('client_id'), env.SUPPORT_GITHUB_CLIENT_ID)
    assert.equal(url.searchParams.get('code_challenge_method'), 'S256')
    const state = url.searchParams.get('state')
    const challenge = url.searchParams.get('code_challenge')
    assert.ok(state)
    assert.ok(challenge)
    const cookies = response.headers.getSetCookie().map(line => line.split(';')[0]).join('; ')
    assert.ok(cookies)
    return { state, challenge, cookies }
  }

  const callback = (state, cookies) => send('callback?' + new URLSearchParams({ code: 'c', state }), cookies)
  async function login() {
    const { state, challenge, cookies } = await begin()
    const response = await callback(state, cookies)
    assert.equal(response.status, 302)
    assert.equal(new URL(response.headers.get('location'), origin).href, origin + '/ko/support/?product=outbox-console')
    assert.equal(calls.length, 2)
    const [exchange, profileRequest] = calls
    assert.equal(exchange.method, 'POST')
    assert.equal(exchange.redirect, 'manual')
    assert.equal(profileRequest.redirect, 'manual')
    const body = await exchange.text()
    const fields = exchange.headers.get('content-type')?.includes('application/json')
      ? JSON.parse(body) : Object.fromEntries(new URLSearchParams(body))
    assert.equal(fields.code, 'c')
    assert.equal(fields.client_id, env.SUPPORT_GITHUB_CLIENT_ID)
    assert.equal(fields.client_secret, env.SUPPORT_GITHUB_CLIENT_SECRET)
    assert.equal(createHash('sha256').update(fields.code_verifier).digest('base64url'), challenge)
    assert.match(profileRequest.headers.get('authorization'), /^Bearer fixture-access-token$/i)
    const session = response.headers.getSetCookie().find(line => line.startsWith(sessionCookie + '='))
    assert.match(session, /;\s*Secure\b/i)
    assert.match(session, /;\s*HttpOnly\b/i)
    assert.doesNotMatch(session, /fixture-access-token/)
    return session.split(';')[0]
  }

  async function session(cookie) {
    const response = await send('session', cookie)
    assert.equal(response.status, 200)
    return response.json()
  }
  return { env, calls, send, begin, callback, login, session }
}

test('support session is anonymous without a valid cookie', async t => {
  const { session, calls } = fixture(t)
  assert.deepEqual(await session(), { user: null })
  assert.deepEqual(await session(sessionCookie + '=invalid'), { user: null })
  assert.equal(calls.length, 0)
})

test('GitHub PKCE login restores the Korean product page and rechecks current admin IDs', async t => {
  const { env, login, session } = fixture(t)
  const cookie = await login()
  assert.deepEqual(await session(cookie), { user: { name: 'octo-support', admin: true }, salesEnabled: false, portalUrl: null })
  env.SUPPORT_ADMIN_IDS = '51'
  assert.deepEqual(await session(cookie), { user: { name: 'octo-support', admin: false }, salesEnabled: false, portalUrl: null })
})

test('a GitHub login matching an admin ID grants no privilege', async t => {
  const { login, session } = fixture(t, { id: 999, login: '42' })
  assert.deepEqual(await session(await login()), { user: { name: '42', admin: false }, salesEnabled: false, portalUrl: null })
})

test('OAuth callback rejects bad state or missing cookies before contacting GitHub', async t => {
  const { begin, callback, calls } = fixture(t)
  for (const missingCookie of [false, true]) {
    const { state, cookies } = await begin()
    const response = await callback(missingCookie ? state : state + 'x', missingCookie ? '' : cookies)
    assert.equal(response.status, 302)
    const url = new URL(response.headers.get('location'), origin)
    assert.equal(url.origin, origin)
    assert.ok(['/support/', '/ko/support/'].includes(url.pathname))
    assert.equal(url.searchParams.get('error'), 'login')
    assert.ok(!response.headers.getSetCookie().some(line =>
      line.startsWith(sessionCookie + '=') && !line.startsWith(sessionCookie + '=;')))
    assert.equal(calls.length, 0)
  }
})

test('GitHub redirects at either OAuth step stop the login without issuing a session', async t => {
  for (const step of [1, 2]) {
    const { begin, callback, calls } = fixture(t, undefined, step)
    const { state, cookies } = await begin()
    const result = await callback(state, cookies)
    assert.equal(result.status, 302)
    assert.equal(result.headers.get('location'), '/ko/support/?error=login')
    assert.equal(calls.length, step)
    assert.ok(calls.every(request => request.redirect === 'manual'))
    assert.ok(!result.headers.getSetCookie().some(line => line.startsWith(sessionCookie + '=')))
  }
})

test('logout requires same-origin intent and invalidates the old server session', async t => {
  const { login, session, send } = fixture(t)
  const cookie = await login()
  const intent = { 'X-Nestarc-Support': '1' }
  for (const headers of [{ origin }, intent, { origin: 'https://other.example', ...intent }]) {
    assert.equal((await send('logout', cookie, headers)).status, 403)
    assert.ok((await session(cookie)).user)
  }
  assert.equal((await send('logout', cookie, { origin, ...intent })).status, 204)
  assert.deepEqual(await session(cookie), { user: null })
})

test('support endpoints never cache private data and reject anonymous reads and writes', async t => {
  const { send } = fixture(t)
  const headers = { origin, 'X-Nestarc-Support': '1' }
  for (const response of [await send('cases'), await send('cases', '', headers)]) {
    assert.equal(response.status, 401)
    assert.match(response.headers.get('cache-control'), /no-store/)
    assert.equal(response.headers.get('referrer-policy'), 'no-referrer')
  }
  assert.equal((await send('cases', '', { origin })).status, 403)
})

test('unsupported origins and missing cloud bindings fail closed', async t => {
  const { send, env } = fixture(t)
  const request = new Request('https://preview.example.com/support-api/login')
  assert.equal((await handleRequest(request, env)).status, 403)
  for (const key of ['SUPPORT_GITHUB_CLIENT_SECRET', 'SUPPORT_FILES', 'SUPPORT_DB']) {
    const previous = env[key]
    delete env[key]
    assert.equal((await send('session')).status, 503)
    env[key] = previous
  }
})

test('authenticated writes have a per-account request limit', async t => {
  const { send, login } = fixture(t, { id: 55, login: 'customer' })
  // Avoid the boundary of the fixed minute window.
  t.mock.method(Date, 'now', () => 1800000000000)
  const session = await login()
  const headers = { origin, 'X-Nestarc-Support': '1' }
  for (let i = 0; i < 12; i++)
    assert.equal((await send('cases', session, headers)).status, 400)
  assert.equal((await send('cases', session, headers)).status, 429)
})

test('health is restricted to staff and exposes only component status', async t => {
  const { env, send, login } = fixture(t)
  assert.equal((await send('health')).status, 401)
  const cookie = await login()
  const health = await send('health', cookie)
  assert.deepEqual(await health.json(), {
    healthy: false, checks: { database: false, files: false, sales: null, retention: null },
  })
  env.SUPPORT_ADMIN_IDS = ''
  assert.equal((await send('health', cookie)).status, 403)
})

test('site settings keep the support portal and sandbox paired', async t => {
  const { env, login, session } = fixture(t)
  const cookie = await login()
  env.SUPPORT_ORIGIN = origin
  env.SUPPORT_SALES_SECRET = 'test-only'.repeat(5)
  env.SUPPORT_SALES_ORIGIN = 'https://staging-console.nestarc.dev'
  assert.equal((await session(cookie)).salesEnabled, false)
  env.SUPPORT_SALES_ORIGIN = 'https://console.nestarc.dev'
  assert.deepEqual(await session(cookie), {
    user: { name: 'octo-support', admin: true }, salesEnabled: true, portalUrl: 'https://console.nestarc.dev/portal',
  })
})
