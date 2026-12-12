import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'

// Exercise the stable staging host without a GitHub account, API token or test session.
export async function verifyStaging(origin, { configured = true, request = fetch } = {}) {
  if (!/^https:\/\/[a-z0-9-]+\.pages\.dev$/.test(origin))
    throw new Error('Provide the project origin, e.g. https://example.pages.dev (no trailing slash).')

  async function check(path, status, options = {}) {
    const response = await request(origin + path, {
      ...options, redirect: 'manual', signal: AbortSignal.timeout(15_000),
    })
    assert.equal(response.status, status, path + ' returned ' + response.status + ', expected ' + status)
    if (path.startsWith('/support-api/')) {
      assert.match(response.headers.get('cache-control') || '', /no-store/)
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
    }
    return response
  }

  for (const [path, title] of [['/support/', 'Nestarc Support'], ['/ko/support/', '고객 지원']]) {
    const page = await check(path, 200)
    assert.match(page.headers.get('x-robots-tag') || '', /noindex/i)
    assert.ok((await page.text()).includes(title), 'Missing localized support page at ' + path)
  }

  // This endpoint is safe to probe without a session. It must still reject cross-site writes.
  const logout = headers => check('/support-api/logout', 403, { method: 'POST', headers })
  await logout({ Origin: 'https://example.invalid', 'X-Nestarc-Support': '1' })
  await logout({ Origin: origin })
  const session = await check('/support-api/session', configured ? 200 : 503)
  const data = await session.json()
  assert.ok(configured ? data.user === null : data.error === 503, 'Unexpected signed-out session')
  await check('/support-api/cases', configured ? 401 : 503)
  const login = await check('/support-api/login?lang=ko&product=outbox-console', configured ? 302 : 503)
  if (!configured) return

  // Never print the redirect, state or cookie. Do not follow the redirect to GitHub.
  const target = new URL(login.headers.get('location'))
  const query = target.searchParams
  assert.ok(target.origin + target.pathname === 'https://github.com/login/oauth/authorize')
  assert.ok(query.get('redirect_uri') === origin + '/support-api/callback')
  assert.ok(query.get('client_id') && !query.get('scope') && !query.has('client_secret'))
  assert.ok(query.get('code_challenge_method') === 'S256')
  const cookie = login.headers.getSetCookie().find(line => line.startsWith('__Host-nestarc_oauth='))
  assert.ok(cookie && ['Secure', 'HttpOnly', 'SameSite=Lax', 'Path=/'].every(flag => cookie.split(/;\s*/).includes(flag)))
  const pair = cookie.split(';')[0]
  const [state, verifier, lang, product] = pair.slice(pair.indexOf('=') + 1).split('.')
  assert.ok(state && state === query.get('state') && lang === 'ko' && product === 'outbox-console')
  assert.ok(verifier && createHash('sha256').update(verifier).digest('base64url') === query.get('code_challenge'))

  const canceled = await check('/support-api/callback?error=access_denied', 302, { headers: { cookie: pair } })
  assert.ok(new URL(canceled.headers.get('location'), origin).href === origin + '/ko/support/?error=login')
  assert.ok(!canceled.headers.getSetCookie().some(line => line.startsWith('__Host-nestarc_support=')))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [origin, mode, ...rest] = process.argv.slice(2)
  if (rest.length || (mode && mode !== '--unconfigured')) throw new Error('Unexpected staging check options.')
  await verifyStaging(origin, { configured: !mode })
  console.log(mode ? 'Support is unavailable as expected before setup.' : 'Signed-out support and OAuth redirect checks passed.')
}
