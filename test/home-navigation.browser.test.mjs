import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import { chromium } from 'playwright'

const dist = path.resolve(import.meta.dirname, '../.vitepress/dist')
const site = 'https://nestarc.test'

async function serveBuild(route) {
  const { origin, pathname } = new URL(route.request().url())
  if (origin !== site || route.request().method() !== 'GET') return route.abort()
  const file = path.join(dist, pathname.endsWith('/') ? pathname + 'index.html'
    : path.extname(pathname) ? pathname : pathname + '.html')
  if (!file.startsWith(dist + path.sep)) return route.abort()

  if (/^\/assets\/(ko_)?index\.md\.[^/]+\.lean\.js$/.test(pathname)) {
    // Pausing module evaluation lets VitePress install its click handler
    // while Vue still has to mount the server-rendered homepage.
    const source = await readFile(file, 'utf8')
    return route.fulfill({
      contentType: 'text/javascript',
      body: 'await new Promise(resolve => { window.resumeHome = resolve })\n' + source,
    })
  }
  return route.fulfill({ path: file })
}

async function checkQuickstart(t, browser, prefix, width, early) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, serviceWorkers: 'block' })
  t.after(() => page.close())
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (/hydration|mismatch/i.test(message.text())) errors.push(message.text())
  })
  const home = site + prefix + '/'
  const target = prefix + '/getting-started#saas-api'
  const quickstart = page.locator(`.VPHero a[href="${target}"]`)
  const mounted = () => page.waitForFunction(() => !!document.getElementById('app')?.__vue_app__)
  await page.route('**/*', serveBuild)
  await page.goto(home, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => typeof window.resumeHome === 'function')
  if (!early) {
    await page.evaluate(() => window.resumeHome())
    await mounted()
  }

  await quickstart.click()
  await page.waitForURL(site + target)
  await page.evaluate(() => window.resumeHome?.())
  await mounted()
  await page.locator('main #saas-api').waitFor()
  assert.equal(await page.locator('.VPHero').count(), 0)
  assert.equal(await page.locator('main #saas-api').count(), 1)
  await page.waitForFunction(() => {
    const top = document.getElementById('saas-api').getBoundingClientRect().top
    return top >= 48 && top < innerHeight / 2
  })
  assert.equal(await page.evaluate(() => typeof window.resumeHome === 'function'), !early,
    'only navigation during initial loading should replace the document')

  await page.goBack({ waitUntil: 'domcontentloaded' })
  await page.waitForURL(home)
  await page.waitForFunction(() => typeof window.resumeHome === 'function')
  await page.evaluate(() => window.resumeHome())
  await mounted()
  await quickstart.waitFor()
  assert.equal(await page.locator('main #saas-api').count(), 0)
  assert.deepEqual(errors, [])
}

test('SaaS quickstart opens the localized tutorial before and after hydration', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  for (const prefix of ['', '/ko']) {
    for (const width of [390, 1440]) {
      for (const early of [true, false]) {
        await t.test(`${prefix || '/'} at ${width}px, ${early ? 'before' : 'after'} hydration`, async t => {
          await checkQuickstart(t, browser, prefix, width, early)
        })
      }
    }
  }
})
