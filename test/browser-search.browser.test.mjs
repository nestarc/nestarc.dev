import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright'
import { serveBuild, site } from './browser-site.mjs'

for (const width of [390, 1440]) {
  test(`detailed search at ${width}px defers the index and never initializes a support preview`, async t => {
    const browser = await chromium.launch()
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width, height: 844 }, serviceWorkers: 'block' })
    page.setDefaultTimeout(10_000)
    const errors = []
    const requests = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', log => { if (['error', 'warning'].includes(log.type())) errors.push(log.text()) })
    page.on('request', req => requests.push(decodeURI(new URL(req.url()).pathname)))
    await page.route('**/*', route => serveBuild(route))
    await page.route(site + '/support-api/**', route => route.fulfill({ json: { user: null } }))
    await page.addInitScript(() => localStorage.setItem('vitepress:local-search-detailed-list', 'true'))
    const ko = width === 390
    const prefix = ko ? '/ko' : ''
    const support = prefix + '/support/#support'
    const query = ko ? '고객 지원' : 'InMemoryApiKeyStorage'
    const api = '/api/api-keys/#inmemoryapikeystorage'
    await page.goto(site + prefix + '/about')
    await page.waitForFunction(() => !!document.getElementById('app')?.__vue_app__)
    const indexes = () => requests.filter(url => url.includes('@localSearchIndex'))
    assert.deepEqual(indexes(), [])
    const start = performance.now()
    await page.locator('.VPNavBarSearch button').click()
    const input = page.locator('#localsearch-input')
    const top = page.locator('.VPLocalSearchBox a.result').first()
    await input.fill(query)
    await top.waitFor()
    t.diagnostic(`${width}px local search opened with first results in ${Math.round(performance.now() - start)}ms`)
    assert.equal(await top.getAttribute('href'), ko ? support : api)
    assert.equal(indexes().length, 1)
    assert.ok(indexes()[0].includes(ko ? 'Indexko.' : 'Indexroot.'))
    await page.locator('.toggle-layout-button.detailed-list').waitFor()
    if (ko) await top.locator('.excerpt').waitFor()
    if (process.env.BROWSER_EVIDENCE)
      await page.screenshot({ path: process.env.BROWSER_EVIDENCE + '/search-' + width + '.png' })
    if (!ko) {
      await top.click()
      await page.waitForURL(site + api)
      await page.locator('main #inmemoryapikeystorage').waitFor()
      assert.match(await page.title(), /api-keys/)
      await page.locator('.VPNavBarSearch button').click()
      await input.fill('contact support')
    }
    const excerpt = page.locator(`.VPLocalSearchBox a.result[href="${support}"] .excerpt`)
    await excerpt.waitFor()
    assert.match(await excerpt.innerText(), /GitHub/)
    assert.equal(await excerpt.locator('input, button, form').count(), 0)
    assert.equal(await top.getAttribute('href'), support)
    assert.deepEqual(requests.filter(path => path.startsWith('/support-api/')), [])
    await top.click()
    await page.waitForURL(site + support)
    await page.locator('main #support').waitFor()
    await page.locator('.sc-welcome .sc-primary').waitFor()
    assert.deepEqual(requests.filter(path => path.startsWith('/support-api/')), ['/support-api/session'])
    assert.equal(await page.locator('vite-error-overlay').count(), 0)
    assert.deepEqual(errors, [])
  })
}
