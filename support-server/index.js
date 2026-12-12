import { supportProduct } from '../data/support-products.mjs'
import { intakeOnly, mailConfig } from './mail-common.js'
import { mailboxApi } from './mailbox-api.js'
import { mailboxEnabled } from './mailbox-storage.js'
import { confirmMail } from './mail-api.js'
import { manageGuestDeletion } from './mail-deletion.js'
import { cases } from './cases.js'
import { salesSettings } from './purchase.js'
import { checkHealth } from './health.js'

const sessionSeconds = 12 * 60 * 60
const callback = '/support-api/callback'
const loginPath = '/support-api/login'
const tokenPattern = /^[a-zA-Z0-9_-]{43}$/

function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function randomToken() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)))
}

async function digest(value) {
  return base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))))
}

function cookiesFor(request) {
  const secure = new URL(request.url).protocol === 'https:'
  const prefix = secure ? '__Host-nestarc_' : 'nestarc_'
  const cookies = request.headers.get('Cookie')?.split(/;\s*/) || []
  return {
    get(key) {
      const name = prefix + key + '='
      return cookies.find(item => item.startsWith(name))?.slice(name.length) || ''
    },
    set(key, value, ttl) {
      return prefix + key + '=' + value + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + ttl + (secure ? '; Secure' : '')
    },
  }
}

function redirect(location, ...cookies) {
  const response = new Response(null, { status: 302, headers: { Location: location } })
  for (const cookie of cookies) response.headers.append('Set-Cookie', cookie)
  return response
}

async function startLogin(url, env, cookies) {
  const state = randomToken()
  const verifier = randomToken()
  const lang = url.searchParams.get('lang') === 'ko' ? 'ko' : 'en'
  const product = supportProduct(url.searchParams.get('product'))
  const query = new URLSearchParams({
    client_id: env.SUPPORT_GITHUB_CLIENT_ID,
    redirect_uri: url.origin + callback,
    code_challenge_method: 'S256',
    code_challenge: await digest(verifier),
    state,
    scope: '',
  })
  const flow = [state, verifier, lang, product, Date.now()].join('.')
  return redirect('https://github.com/login/oauth/authorize?' + query,
    cookies.set('oauth', flow, 600))
}

async function finishLogin(url, env, cookies, fetchGitHub) {
  const [state, verifier, lang, product, started] = cookies.get('oauth').split('.')
  const clear = cookies.set('oauth', '', 0)
  const destination = lang === 'ko' ? '/ko/support/' : '/support/'
  const failure = (reason = 'invalid_callback') => {
    // Never log callback URLs, state, tokens, account data or provider response bodies.
    if (reason !== 'invalid_callback') console.warn('support.oauth.' + reason)
    return redirect(destination + '?error=login', clear)
  }
  const code = url.searchParams.get('code')
  if (!code || !tokenPattern.test(state) || !tokenPattern.test(verifier) ||
      url.searchParams.get('state') !== state || !Number.isFinite(Number(started)) ||
      Number(started) > Date.now() || Date.now() - Number(started) > 600000) return failure()

  // Workers at compatibility date 2026-06-01 rejects redirect: 'error'.
  // Inspect each response with .ok and never forward credentials to a redirect.
  const headers = { Accept: 'application/json', 'User-Agent': 'Nestarc-Support' }
  let profile
  try {
    const exchange = await fetchGitHub('https://github.com/login/oauth/access_token', {
      method: 'POST', headers, redirect: 'manual', signal: AbortSignal.timeout(12000),
      body: new URLSearchParams({
        client_id: env.SUPPORT_GITHUB_CLIENT_ID,
        client_secret: env.SUPPORT_GITHUB_CLIENT_SECRET,
        code, code_verifier: verifier, redirect_uri: url.origin + callback,
      }),
    })
    if (!exchange.ok) return failure('exchange_http')
    const token = await exchange.json()
    if (!token.access_token) return failure('exchange_rejected')
    const user = await fetchGitHub('https://api.github.com/user', {
      headers: { ...headers, Authorization: 'Bearer ' + token.access_token },
      redirect: 'manual', signal: AbortSignal.timeout(12000),
    })
    if (!user.ok) return failure('profile_http')
    profile = await user.json()
    if (!Number.isSafeInteger(profile.id) || profile.id < 1 ||
        typeof profile.login !== 'string' || !profile.login) return failure('invalid_profile')
  } catch {
    return failure('provider_unavailable')
  }

  const db = env.SUPPORT_DB
  const session = randomToken()
  const now = Date.now()
  // Store only the session hash. Never persist an OAuth access token.
  await db.batch([
    db.prepare('DELETE FROM support_sessions WHERE expires_at <= ? OR digest = ?')
      .bind(now, await digest(cookies.get('support'))),
    db.prepare('DELETE FROM support_write_limits WHERE window < ?').bind(Math.floor(now / 60000) - 1),
    db.prepare('INSERT INTO support_sessions (digest, github_id, login, expires_at) VALUES (?, ?, ?, ?)')
      .bind(await digest(session), String(profile.id), profile.login, now + sessionSeconds * 1000),
  ])
  return redirect(destination + (supportProduct(product) ? '?product=' + product : ''),
    cookies.set('support', session, sessionSeconds), clear)
}

async function currentUser(env, token) {
  if (!tokenPattern.test(token)) return null
  const user = await env.SUPPORT_DB.prepare(
    'SELECT github_id, login FROM support_sessions WHERE digest = ? AND expires_at > ?',
  ).bind(await digest(token), Date.now()).first()
  if (!user) return null
  const admins = (env.SUPPORT_ADMIN_IDS || '').split(',').map(value => value.trim())
  return { id: 'github:' + user.github_id, name: user.login, admin: admins.includes(user.github_id) }
}

async function allowWrite(db, id) {
  const row = await db.prepare(`
    INSERT INTO support_write_limits (github_id, window, requests) VALUES (?, ?, 1)
    ON CONFLICT(github_id) DO UPDATE SET
      requests = CASE WHEN window = excluded.window THEN requests + 1 ELSE 1 END,
      window = excluded.window
    RETURNING requests
  `).bind(id, Math.floor(Date.now() / 60000)).first()
  return row.requests <= 12
}

function error(status) {
  return Response.json({ error: status }, { status })
}

async function route(request, env, fetchGitHub) {
  const url = new URL(request.url)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (local && env.SUPPORT_ORIGIN && url.origin !== env.SUPPORT_ORIGIN) return error(403)
  if (!local && (url.protocol !== 'https:' || url.origin !== (env.SUPPORT_ORIGIN || 'https://nestarc.dev')))
    return error(403)
  if (!url.pathname.startsWith('/support-api/')) return error(404)
  const read = request.method === 'GET'
  if (!read && request.method !== 'POST') return error(405)
  if (!read && (request.headers.get('Origin') !== url.origin ||
      request.headers.get('X-Nestarc-Support') !== '1')) return error(403)
  if (!env.SUPPORT_DB || !env.SUPPORT_FILES || !env.SUPPORT_GITHUB_CLIENT_ID ||
      !env.SUPPORT_GITHUB_CLIENT_SECRET) return error(503)

  const cookies = cookiesFor(request)
  if (read && url.pathname === loginPath) return startLogin(url, env, cookies)
  if (read && url.pathname === callback) return finishLogin(url, env, cookies, fetchGitHub)

  const token = cookies.get('support')
  const path = url.pathname.slice('/support-api'.length)
  if (!read && path === '/logout') {
    if (tokenPattern.test(token))
      await env.SUPPORT_DB.prepare('DELETE FROM support_sessions WHERE digest = ?').bind(await digest(token)).run()
    return new Response(null, { status: 204, headers: { 'Set-Cookie': cookies.set('support', '', 0) } })
  }
  const user = await currentUser(env, token)
  const operator = user?.admin && user.id === 'github:' + env.SUPPORT_MAILBOX_ADMIN_ID && mailboxEnabled(env)
  if (read && path === '/session') {
    const mail = mailConfig(env)
    const info = user ? { user: { name: user.name, admin: user.admin }, ...salesSettings(env) } : { user: null }
    if (operator) info.mailboxEnabled = true
    if (intakeOnly(env)) return Response.json({ ...info, mailIntakeOnly: true, mailAddress: env.SUPPORT_MAIL_ADDRESS })
    return Response.json(mail ? { ...info, mailEnabled: true, mailAddress: mail.address } : info)
  }
  if (!read && (path === '/email/deletion/start' || path === '/email/deletion/confirm'))
    return manageGuestDeletion(request, env, path)
  if (!read && path === '/email/confirm') return confirmMail(request, env, user)
  if (!user) return error(401)
  if (read && path === '/health') return user.admin ? checkHealth(env) : error(403)
  if (!read && !await allowWrite(env.SUPPORT_DB, user.id)) return error(429)
  if (path === '/mailbox' || path.startsWith('/mailbox/'))
    return operator ? mailboxApi(request, env, user, path) : error(403)
  return cases(request, env, user, path)
}

export async function handleRequest(request, env, fetchGitHub = fetch) {
  let response
  try {
    response = await route(request, env, fetchGitHub)
  } catch (failure) {
    response = failure instanceof Response ? error(failure.status) : error(500)
  }
  if (response.status >= 500) console.error('support.http.' + response.status)
  response.headers.set('Cache-Control', 'private, no-store')
  response.headers.set('Referrer-Policy', 'no-referrer')
  response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin')
  response.headers.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; sandbox")
  return response
}
