import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { supportPortalLink } from '../.vitepress/theme/console-offer.mjs'
import { linkPurchase, readPurchase, salesSettings } from '../support-server/purchase.js'

const owner = { id: 'github:1', admin: false }
const other = { id: 'github:2', admin: false }
const agent = { id: 'github:3', admin: true }
const code = 'ocs_' + 'aB-9_0'.repeat(4)
const receipt = {
  reference: 'ocr_' + 'r'.repeat(43), status: 'active', version: '1.0.0-rc.1',
  purchasedAt: 1800000000000, expiresAt: 1831536000000, transactionId: 'txn_' + '1'.repeat(26),
}
const staging = {
  SUPPORT_ORIGIN: 'https://nestarc-support-staging.pages.dev',
  SUPPORT_SALES_ORIGIN: 'https://staging-console.nestarc.dev',
  SUPPORT_SALES_SECRET: 'test'.repeat(8),
}
const production = {
  ...staging, SUPPORT_ORIGIN: 'https://nestarc.dev', SUPPORT_SALES_ORIGIN: 'https://console.nestarc.dev',
}
const unavailable = { status: 'unavailable', version: null, expiresAt: null }
const fails = status => error => error instanceof Response && error.status === status

function fixture(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const dir = new URL('../migrations/', import.meta.url)
  for (const name of readdirSync(dir).filter(name => name.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(name, dir), 'utf8'))
  }
  const env = {
    ...staging,
    SUPPORT_DB: {
      prepare(sql) {
        const query = db.prepare(sql)
        return { bind: (...args) => ({ async first() { return query.get(...args) ?? null } }) }
      },
    },
  }
  function add(id, user = owner, product = 'outbox-console') {
    db.prepare(`INSERT INTO support_cases
      (id, owner_id, author, product, subject, category, created_at, updated_at, last_role)
      VALUES (?, ?, 'User', ?, 'Installation', 'technical', 1, 1, 'customer')`).run(id, user.id, product)
  }
  add('case')
  const requests = []
  const sales = { reply: () => Response.json(receipt) }
  async function mock(url, init) {
    requests.push({ url, ...init })
    return sales.reply()
  }
  function link(user = owner, id = 'case', payload = { code }, type = 'application/json') {
    const req = new Request(staging.SUPPORT_ORIGIN + '/support-api/cases/' + id + '/purchase', {
      method: 'POST',
      headers: { 'Content-Type': type, Cookie: 'private=session', Authorization: 'not-a-sales-token' },
      body: typeof payload === 'string' ? payload : JSON.stringify(payload),
    })
    return linkPurchase(req, env, user, id, mock)
  }
  const read = (user = owner, id = 'case') => readPurchase(env, user, id, mock)
  return { env, db, add, requests, sales, link, read }
}

test('sales is opt-in and restricted to the matching staging or production portal', async t => {
  for (const setting of [staging, production]) {
    assert.deepEqual(salesSettings(setting),
      { salesEnabled: true, portalUrl: setting.SUPPORT_SALES_ORIGIN + '/portal' })
  }
  const { env, link, requests } = fixture(t)
  for (const bad of [
    { SUPPORT_ORIGIN: undefined }, { SUPPORT_ORIGIN: production.SUPPORT_ORIGIN },
    { SUPPORT_ORIGIN: 'http://127.0.0.1' }, { SUPPORT_SALES_ORIGIN: undefined },
    { SUPPORT_SALES_ORIGIN: production.SUPPORT_SALES_ORIGIN },
    { SUPPORT_SALES_ORIGIN: staging.SUPPORT_SALES_ORIGIN + '.example.invalid' },
    { SUPPORT_SALES_SECRET: undefined }, { SUPPORT_SALES_SECRET: 'x'.repeat(31) },
  ]) {
    Object.assign(env, staging, bad)
    assert.deepEqual(salesSettings(env), { salesEnabled: false, portalUrl: null })
    await assert.rejects(link(), fails(503))
  }
  assert.equal(requests.length, 0)
})

test('support portal links carry only the selected language to the paired portal', () => {
  for (const setting of [staging, production]) {
    const { portalUrl } = salesSettings(setting)
    for (const lang of ['en', 'ko']) {
      assert.equal(supportPortalLink(portalUrl, lang), setting.SUPPORT_SALES_ORIGIN + '/portal?lang=' + lang)
    }
    for (const suffix of ['?case=private', '?lang=en', '#token', '/other']) {
      assert.equal(supportPortalLink(portalUrl + suffix, 'ko'), null)
    }
  }
  assert.equal(supportPortalLink('http://127.0.0.1:4310/portal', 'ko'), 'http://127.0.0.1:4310/portal?lang=ko')
  for (const bad of [null, '', '/portal', 'javascript:alert(1)', 'http://console.nestarc.dev/portal',
    'https://user:password@console.nestarc.dev/portal']) {
    assert.equal(supportPortalLink(bad, 'en'), null)
  }
})

test('only the owner of an open Outbox Console case can spend a code', async t => {
  const { db, link, add, requests } = fixture(t)
  add('other-product', owner, 'outbox')
  await assert.rejects(link(other), fails(404))
  await assert.rejects(link(agent), fails(403))
  await assert.rejects(link(owner, 'missing'), fails(404))
  await assert.rejects(link(owner, 'other-product'), fails(400))
  for (const payload of [null, {}, '{', { code: [code] }, { code: 'k'.repeat(43) }, { code: code + '+' },
    { code, reference: receipt.reference }, { code, url: 'https://example.invalid' }, ' '.repeat(300) + JSON.stringify({ code })]) {
    await assert.rejects(link(owner, 'case', payload), fails(400))
  }
  await assert.rejects(link(owner, 'case', { code }, 'text/plain'), fails(400))
  db.exec("UPDATE support_cases SET status = 'closed'")
  await assert.rejects(link(), fails(409))
  db.exec("UPDATE support_cases SET status = 'open', deletion_requested_at = 1, deletion_approved_at = 2")
  await assert.rejects(link(), fails(409))
  assert.equal(requests.length, 0)
})

test('only the opaque reference is retained and no browser headers or other data go upstream', async t => {
  const { db, link, requests, read } = fixture(t)
  assert.equal(await read(), null)
  assert.deepEqual(await (await link()).json(), { id: 'case' })
  assert.equal(requests.length, 1)
  const request = requests[0]
  assert.equal(request.url, staging.SUPPORT_SALES_ORIGIN + '/support/verify')
  assert.equal(request.method, 'POST')
  assert.equal(request.redirect, 'manual')
  assert.deepEqual(request.headers,
    { 'Content-Type': 'application/json', Authorization: 'Bearer ' + staging.SUPPORT_SALES_SECRET })
  assert.deepEqual(JSON.parse(request.body), { code })
  assert.deepEqual({ ...db.prepare('SELECT * FROM support_purchases').get() },
    { case_id: 'case', reference: receipt.reference })
  assert.deepEqual({ ...db.prepare('SELECT case_id, actor_id, action FROM support_audit_events').get() },
    { case_id: 'case', actor_id: owner.id, action: 'purchase_link' })
  await assert.rejects(link(), fails(409))
  assert.equal(await read(other), null)
  assert.equal(requests.length, 1)
  db.exec("DELETE FROM support_cases WHERE id = 'case'")
  assert.equal(db.prepare('SELECT count(*) AS n FROM support_purchases').get().n, 0)
  assert.equal(db.prepare('SELECT count(*) AS n FROM support_audit_events').get().n, 0)
})

test('case reads recheck each time, expose transaction IDs only to admins and never expose references', async t => {
  const { db, read, link, sales, requests } = fixture(t)
  await link()
  const { version, expiresAt, transactionId, reference } = receipt
  for (const status of ['active', 'expired', 'revoked']) {
    sales.reply = () => Response.json({ ...receipt, status, ignored: 'hidden' })
    assert.deepEqual(await read(), { version, expiresAt, status })
    assert.deepEqual(await read(agent), { version, expiresAt, status, transactionId })
  }
  db.exec('UPDATE support_cases SET deletion_requested_at = 1, deletion_approved_at = 2')
  assert.equal(await read(), null)
  assert.equal(await read(agent), null)
  assert.equal(requests.length, 7)
  for (const request of requests.slice(1)) assert.deepEqual(JSON.parse(request.body), { reference })
})

test('different cases of one customer can share a purchase but a different owner cannot claim it', async t => {
  const { db, add, link } = fixture(t)
  add('another')
  add('unrelated', other)
  await link()
  await link(owner, 'another', { code: 'ocs_' + 'x'.repeat(24) })
  await assert.rejects(link(other, 'unrelated', { code: 'ocs_' + 'y'.repeat(24) }), fails(409))
  assert.equal(db.prepare('SELECT count(*) AS n FROM support_purchases').get().n, 2)
  assert.equal(db.prepare('SELECT count(*) AS n FROM support_audit_events').get().n, 2)
})

test('eligibility and uniqueness are rechecked even if a case changes during verification', async t => {
  const { db, link, sales } = fixture(t)
  sales.reply = () => {
    db.exec("UPDATE support_cases SET status = 'closed'")
    return Response.json(receipt)
  }
  await assert.rejects(link(), fails(409))
  assert.equal(db.prepare('SELECT count(*) AS n FROM support_purchases').get().n, 0)
  db.exec("UPDATE support_cases SET status = 'open'")
  sales.reply = () => {
    db.prepare('INSERT INTO support_purchases VALUES (?, ?)').run('case', receipt.reference)
    return Response.json({ ...receipt, reference: 'ocr_' + 'z'.repeat(43) })
  }
  await assert.rejects(link(), fails(409))
  assert.equal(db.prepare('SELECT reference FROM support_purchases').get().reference, receipt.reference)
  assert.equal(db.prepare('SELECT count(*) AS n FROM support_audit_events').get().n, 1)
})

test('invalid codes, redirects, malformed replies and outages leave the case available without stale data', async t => {
  const { env, db, requests, sales, link, read } = fixture(t)
  const failures = [
    () => new Response(null, { status: 404 }),
    () => Response.redirect('https://example.invalid/', 307),
    () => new Response(null, { status: 500 }),
    () => { throw new Error('Offline') },
    () => new Response('not-json'),
    () => Response.json({ ...receipt, reference: 'invalid' }),
    () => Response.json({ ...receipt, status: 'unknown' }),
    () => Response.json({ ...receipt, expiresAt: null }),
  ]
  for (const [index, fail] of failures.entries()) {
    sales.reply = fail
    await assert.rejects(link(), fails(index === 0 ? 400 : 503))
    assert.equal(await read(), null)
  }
  assert.equal(requests.length, failures.length)
  sales.reply = () => Response.json(receipt)
  await link()
  for (const fail of [...failures, () => Response.json({ ...receipt, reference: 'ocr_' + 'z'.repeat(43) })]) {
    sales.reply = fail
    assert.deepEqual(await read(agent), unavailable)
  }
  env.SUPPORT_SALES_SECRET = undefined
  assert.deepEqual(await read(), unavailable)
  assert.equal(db.prepare('SELECT reference FROM support_purchases').get().reference, receipt.reference)
})
