import assert from 'node:assert/strict'
import { test } from 'node:test'
import { verifyStaging } from '../scripts/verify-support-staging.mjs'
import { handleRequest } from '../support-server/index.js'

const origin = 'https://test-staging.pages.dev'
function fixture(configured) {
  const env = { SUPPORT_ORIGIN: origin }
  if (configured) Object.assign(env, {
    SUPPORT_DB: {}, SUPPORT_FILES: {},
    SUPPORT_GITHUB_CLIENT_ID: 'test-client', SUPPORT_GITHUB_CLIENT_SECRET: 'test-secret',
  })
  return (url, options) => {
    const request = new Request(url, options)
    assert.equal(request.redirect, 'manual')
    assert.equal(new URL(url).origin, origin)
    if (url.startsWith(origin + '/support-api/'))
      return handleRequest(request, env, () => assert.fail('Unexpected GitHub exchange'))
    return new Response(url.includes('/ko/') ? '고객 지원' : 'Nestarc Support', {
      headers: { 'X-Robots-Tag': 'noindex, nofollow' },
    })
  }
}

test('staging checks distinguish a configured login from unavailable bindings', async () => {
  await verifyStaging(origin, { request: fixture(true) })
  await verifyStaging(origin, { request: fixture(false), configured: false })
  await assert.rejects(verifyStaging(origin, { request: fixture(false) }), /expected 200/)
  await assert.rejects(verifyStaging(origin, { request: fixture(true), configured: false }), /expected 503/)
})

test('staging checks refuse production, deployment aliases and URLs containing credentials', async () => {
  for (const url of ['https://nestarc.dev', 'https://hash.example.pages.dev', 'https://user@example.pages.dev'])
    await assert.rejects(verifyStaging(url, { request: () => assert.fail('Unexpected request') }), /project origin/)
})
