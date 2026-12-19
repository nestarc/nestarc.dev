import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { chromium } from 'playwright'

const dist = path.resolve(import.meta.dirname, '../.vitepress/dist')
const site = 'https://nestarc.test'
const consoleOrigin = 'https://console.nestarc.dev'
const policies = ['terms', 'refund', 'privacy']
const root = '/products/outbox-console/legal/v2/'
const active = {
  available: true, sandbox: false, amount: 9900, currency: 'usd',
  ...Object.fromEntries(policies.map(name => [name, consoleOrigin + root + name + '/'])),
}

test('only a valid offer displays purchase controls on the built product pages', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  for (const lang of ['en', 'ko']) {
    const ko = lang === 'ko'
    const prefix = ko ? '/ko' : ''
    const product = prefix + '/products/outbox-console/'
    const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width: ko ? 390 : 1280, height: 840 } })
    const errors = []
    const events = []
    page.on('pageerror', error => errors.push(error.message))
    // The observed fetch settles before Vue updates the DOM. A stalled request only ends on abort.
    await page.addInitScript(origin => {
      const request = window.fetch
      window.fetch = async (url, options) => {
        if (url !== origin + '/offer') return request(url, options)
        window.offerStarted = true
        if (location.search === '?slow') {
          await new Promise(resolve => options.signal.addEventListener('abort', resolve, { once: true }))
          window.offerResult = 'aborted'
          throw options.signal.reason
        }
        const response = await request(url, options)
        window.offerResult = 'returned'
        return response
      }
    }, consoleOrigin)
    let offer
    // Never forward a request to the public site, analytics or a payment provider.
    await page.route('**/*', async route => {
      const { origin, pathname } = new URL(route.request().url())
      if (origin === consoleOrigin && pathname === '/events') {
        events.push(route.request().method())
        return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': site,
          'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST' } })
      }
      if (origin === consoleOrigin && pathname === '/offer') {
        return route.fulfill({ status: offer === 'error' ? 503 : 200, json: offer,
          headers: { 'access-control-allow-origin': site } })
      }
      if (origin !== site || route.request().method() !== 'GET') {
        errors.push(pathname)
        return route.abort()
      }
      const file = path.join(dist, pathname, pathname.endsWith('/') ? 'index.html' : '')
      if (!file.startsWith(dist + path.sep)) return route.abort()
      return route.fulfill({ path: file })
    })
    await readFile(path.join(dist, product, 'index.html'))
    await page.clock.install()
    for (const response of [active, { available: false }, { ...active, refund: active.refund.replace('/v2/', '/v1/') },
      { ...active, amount: 9899 }, 'error', 'slow']) {
      offer = response
      const target = site + product + (offer === 'slow' ? '?slow' : '')
      await page.goto(target)
      assert.equal(page.url(), target)
      assert.match(await page.title(), /Outbox Console/)
      await page.locator('.product-buttons a').first().waitFor()
      await page.waitForFunction(() => window.offerStarted)
      if (offer === 'slow') {
        await page.clock.fastForward(8100)
        await page.waitForFunction(() => window.offerResult === 'aborted')
      } else {
        await page.waitForFunction(() => window.offerResult === 'returned')
      }
      await page.waitForLoadState('networkidle')
      const buy = page.locator('.console-buy')
      if (offer === active) {
        await buy.waitFor({ state: 'visible' })
        assert.equal(await buy.innerText(), ko ? 'Paddle에서 구매하기' : 'Buy with Paddle')
        assert.equal(await buy.getAttribute('href'), consoleOrigin + '/checkout?src=direct&lang=' + lang)
        const box = page.locator('.console-offer')
        assert.match((await box.innerText()).replace(/\s/g, ''), /USD99\.00/)
        assert.match(await box.locator('#console-tax-notice').innerText(), ko ? /세금.*최종 결제 금액/ : /Taxes.*final total/)
        for (const name of policies) {
          assert.equal(await box.locator(`a[href="${consoleOrigin + prefix + root + name}/"]`).count(), 1)
        }
      } else {
        assert.equal(await page.locator('.console-offer, .console-buy, a[href*="/checkout"]').count(), 0)
      }
      assert.equal(await page.locator('vite-error-overlay').count(), 0)
    }
    assert.ok(events.includes('POST'))
    assert.deepEqual(errors, [])
    await page.close()
  }
})
