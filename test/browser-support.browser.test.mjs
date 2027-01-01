import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright'
import { serveBuild, site } from './browser-site.mjs'
import { fixture, form, mailbox, tokenFrom } from './mail-fixture.mjs'

// Exercise the real handlers, migrations and browser forms without contacting
// a support site, GitHub, Cloudflare or an email provider.
async function open(t, f, { width = 1440, user = 1, intercept, fragment = '' } = {}) {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width, height: 844 }, serviceWorkers: 'block' })
  page.setDefaultTimeout(7000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', log => {
    if (['warning', 'error'].includes(log.type()) && !/Failed to load resource: .*401/.test(log.text())) errors.push(log.text())
  })
  t.after(() => assert.deepEqual(errors, []))
  await page.route('**/*', async route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin !== site || !url.pathname.startsWith('/support-api/')) return serveBuild(route)
    const path = url.pathname.slice('/support-api'.length) + url.search
    let fields
    if (request.method() === 'POST') {
      const payload = new Response(request.postDataBuffer(), { headers: request.headers() })
      fields = request.headers()['content-type'].startsWith('multipart/') ? await payload.formData() : await payload.json()
    }
    const response = await f.request(user, path, fields)
    if (await intercept?.({ path, fields, response, route })) return
    await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: Buffer.from(await response.arrayBuffer()) })
  })
  const url = site + (width === 390 ? '/ko' : '') + '/support/'
  await page.goto(url + fragment)
  await page.locator('.sc-account').waitFor()
  assert.equal(page.url(), url)
  assert.match(await page.title(), width === 390 ? /고객 지원/ : /Nestarc Support/)
  assert.equal(await page.locator('vite-error-overlay').count(), 0)
  return page
}

async function capture(page, name) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (process.env.BROWSER_EVIDENCE)
    await page.screenshot({ path: process.env.BROWSER_EVIDENCE + '/' + name + '.png', fullPage: true })
}

for (const width of [390, 1440]) {
  test(`support at ${width}px retains drafts and safely retries a lost submission`, async t => {
    const f = fixture(t)
    await f.create()
    const held = Promise.withResolvers()
    const attempts = []
    let sessions = 0
    const page = await open(t, f, { width, async intercept({ path, fields, response, route }) {
      if (path === '/session') sessions++
      if (path !== '/cases') return
      attempts.push(fields.get('requestId'))
      assert.equal(response.status, 200)
      if (attempts.length > 1) return
      await held.promise
      // The commit succeeded, but the browser never received the full JSON.
      await route.fulfill({ contentType: 'application/json', body: '{' })
      return true
    } })
    const body = page.locator('.sc-composer textarea')
    const submit = page.locator('.sc-composer button[type=submit]')
    await page.locator('.sc-row').click()
    await body.fill('Unfinished reply')
    await page.locator('.sc-composer input[type=file]').setInputFiles({
      name: 'sample.log', mimeType: 'text/plain', buffer: Buffer.from('example log'),
    })
    if (width === 390) await page.locator('.sc-back').click()
    await page.locator('.sc-tabs button').nth(1).click()
    await page.locator('.sc-tabs button').first().click()
    await page.locator('.sc-row').click()
    assert.equal(await body.inputValue(), 'Unfinished reply')
    assert.match(await page.locator('.sc-composer .sc-attachment').innerText(), /sample\.log/)
    page.once('dialog', d => d.dismiss())
    await page.locator('.sc-policy a').click()
    assert.equal(await body.inputValue(), 'Unfinished reply')
    await page.locator('.sc-heading .sc-primary').click()
    assert.equal(await body.inputValue(), '')
    await page.locator('[name=product]').selectOption('tenancy')
    await page.locator('[name=category]').selectOption('license')
    await page.locator('[name=subject]').fill('Retry test')
    await body.fill('Posted once')
    if (width === 1440) {
      await page.locator('.sc-row').click()
      assert.equal(await body.inputValue(), 'Unfinished reply')
      await page.locator('.sc-heading .sc-primary').click()
      assert.equal(await body.inputValue(), 'Posted once')
      assert.equal(await page.locator('[name=category]').inputValue(), 'license')
    }
    await submit.click()
    try {
      await page.locator('.sc-composer textarea[readonly]').waitFor()
      assert.equal(await page.locator('[name=subject]').isEditable(), false)
      assert.equal(await page.locator('[name=product]').isEnabled(), false)
      assert.equal(await submit.isEnabled(), false)
      await capture(page, 'submitting-' + width)
    } finally { held.resolve() }
    await page.locator('.sc-composer [role=alert]').waitFor()
    assert.equal(await body.inputValue(), 'Posted once')
    await submit.click()
    await page.locator('.sc-subject h2', { hasText: 'Retry test' }).waitFor()
    assert.match(attempts[0], /^[a-f0-9-]{36}$/)
    assert.deepEqual(attempts, [attempts[0], attempts[0]])
    assert.equal(f.sql.prepare('SELECT count(*) n FROM support_cases').get().n, 2)
    assert.equal(await body.inputValue(), '')
    page.once('dialog', d => d.dismiss())
    await page.locator('.sc-account button').click()
    assert.equal(await page.locator('.sc-account').count(), 1)
    page.once('dialog', d => d.accept())
    await page.locator('.sc-account button').click()
    await checkGuest(page, 'logout-' + width)
    assert.equal(sessions, 2)
  })
}

async function checkGuest(page, name) {
  await page.locator('.sc-welcome .sc-primary').waitFor()
  await page.locator('.sc-delete-entry').waitFor()
  assert.equal(await page.locator('.sc-mail-contact a').getAttribute('href'), 'mailto:' + mailbox)
  assert.equal(await page.locator('.sc-composer, .sc-account, .sc-row').count(), 0)
  await capture(page, name)
}

test('canceling back navigation keeps the support draft in the current tab', async t => {
  const f = fixture(t)
  await f.create()
  const page = await open(t, f)
  await page.goto(site + '/about')
  await page.waitForFunction(() => !!document.getElementById('app')?.__vue_app__)
  await page.locator('.VPNavBarMenu a[href="/support/"]').click()
  await page.locator('.sc-row').click()
  const body = page.locator('.sc-composer textarea')
  await body.fill('Unsent reply')
  await body.click()
  const prompt = page.waitForEvent('dialog')
  await page.evaluate(() => history.back())
  const dialog = await prompt
  assert.equal(dialog.type(), 'confirm')
  await dialog.dismiss()
  assert.equal(await body.inputValue(), 'Unsent reply')
  assert.equal(page.url(), site + '/support/')
  await body.fill('')
  await page.goBack()
  await page.waitForURL(site + '/about')
  await page.locator('.sc-composer').waitFor({ state: 'detached' })
  await page.locator('main #maintainers-and-authorship').waitFor()
})

test('a linked confirmation keeps the original subject for replies and STOP', async t => {
  const f = fixture(t)
  const log = 'Install failed\n> npm run build\n> tsc\nTS2322: Type error\n설정을 확인해 주세요.'
  await f.receive({ body: log })
  await f.flush()
  // Encode the Korean words as a mail client would on the wire.
  const subject = 'Re: ' + f.sent[0].subject.replace(/^(.+?)(?= \[N-)/,
    label => '=?UTF-8?B?' + Buffer.from(label).toString('base64') + '?=')
  let posts = 0
  const page = await open(t, f, { width: 390, fragment: '#mail=' + tokenFrom(f.sent[0]),
    intercept({ path }) { if (path === '/email/confirm') posts++ } })
  assert.equal(posts, 0)
  const panel = page.locator('.sc-confirm-mail')
  await panel.locator('[type=checkbox]').check()
  await panel.locator('.sc-primary').click()
  await page.locator('.sc-row').click()
  assert.equal(posts, 1)
  assert.equal(await page.locator('.sc-messages article p').innerText(), log)
  const refresh = page.locator('.sc-meta-actions button').first()
  await f.receive({ subject, body: 'One more detail\n\n> old text' })
  await refresh.click()
  await page.locator('.sc-messages article p', { hasText: 'One more detail' }).waitFor()
  assert.equal(await page.locator('.sc-messages article p').last().innerText(), 'One more detail')
  await f.receive({ subject, body: 'STOP' })
  await refresh.click()
  await page.locator('button', { hasText: '답변을 이메일로 받기' }).waitFor()
  assert.equal(await page.locator('.sc-messages article').count(), 2)
  assert.equal(f.sent.length, 1)
})

test('a retry preserves the uploaded reply and resets only the submitted draft', async t => {
  const f = fixture(t)
  const id = await f.create()
  const attempts = []
  const page = await open(t, f, { async intercept({ path, route, fields, response }) {
    if (path !== '/cases/' + id + '/replies') return
    assert.equal(response.status, 200)
    attempts.push(fields.get('requestId'))
    if (attempts.length !== 1) return
    await route.fulfill({ contentType: 'application/json', body: '{' })
    return true
  } })
  await page.locator('.sc-row').click()
  const body = page.locator('.sc-composer textarea')
  await body.fill('See attachment')
  await page.locator('.sc-composer input[type=file]').setInputFiles({
    name: 'build.log', mimeType: 'text/plain', buffer: Buffer.from('Build output'),
  })
  const submit = page.locator('.sc-composer button[type=submit]')
  await submit.click()
  await page.locator('.sc-composer [role=alert]').waitFor()
  await page.locator('.sc-heading .sc-primary').click()
  await body.fill('Another question')
  await page.locator('.sc-row').click()
  assert.equal(await body.inputValue(), 'See attachment')
  await submit.click()
  const link = page.locator('.sc-messages a[download="build.log"]')
  await link.waitFor()
  const file = await link.evaluate(async a => (await fetch(a.href)).text())
  assert.equal(file, 'Build output')
  assert.equal(f.files.size, 1)
  assert.equal(await page.locator('.sc-messages article').count(), 2)
  assert.ok(attempts[0])
  assert.deepEqual(attempts, [attempts[0], attempts[0]])
  assert.equal(await body.inputValue(), '')
  await page.locator('.sc-heading .sc-primary').click()
  assert.equal(await body.inputValue(), 'Another question')
})

test('a 401 clears private case data and refreshes public email settings', async t => {
  const f = fixture(t)
  await f.create()
  const page = await open(t, f, { width: 390 })
  await page.locator('.sc-delete-entry').click()
  await page.locator('.sc-guest-delete input[type=email]').fill('customer@example.test')
  await page.locator('.sc-guest-delete input[type=text]').fill('N-' + 'a'.repeat(32))
  await page.locator('.sc-row').click()
  await page.locator('.sc-composer textarea').fill('Private draft')
  f.sql.exec('DELETE FROM support_sessions')
  await page.locator('.sc-meta-actions button').first().click()
  await checkGuest(page, 'expired-390')
  assert.match(await page.locator('.sc-root [role=alert]').innerText(), /로그인 기한/)
  await page.locator('.sc-delete-entry').click()
  assert.equal(await page.locator('.sc-guest-delete input[type=email]').inputValue(), '')
  assert.equal(await page.locator('.sc-guest-delete input[type=text]').inputValue(), '')
})

test('staff review independent delivery outcomes on a closed case without resending', async t => {
  const f = fixture(t)
  await f.receive()
  await f.flush()
  const { id } = await (await f.request(null, '/email/confirm', { token: tokenFrom(f.sent[0]), link: false })).json()
  const send = t.mock.method(f.env.SUPPORT_EMAIL, 'send')
  for (const code of ['E_FAILURE', undefined]) {
    send.mock.mockImplementationOnce(async () => { throw Object.assign(new Error(), { code }) })
    const response = await f.request(2, '/cases/' + id + '/replies', form({ body: code ? 'First reply' : 'Second reply', sendEmail: 'yes' }))
    assert.equal(response.status, 200)
    await f.flush()
  }
  assert.equal((await f.request(2, '/cases/' + id + '/status', { status: 'closed' })).status, 200)
  const page = await open(t, f, { user: 2 })
  for (const [status, label] of [['failed', 'Delivery failed'], ['uncertain', 'Delivery unconfirmed']]) {
    const count = page.locator('.sc-queues button', { hasText: label })
    await count.filter({ hasText: /1/ }).click()
    const button = page.locator(`[data-review="${status}"] button`)
    await button.waitFor()
    await capture(page, 'review-' + status)
    await button.click()
    await count.filter({ hasText: /0/ }).waitFor()
    assert.equal(await button.count(), 0)
  }
  assert.equal(await page.locator('.sc-delivery', { hasText: 'Reviewed' }).count(), 2)
  await f.flush()
  assert.equal(send.mock.callCount(), 2)
})
