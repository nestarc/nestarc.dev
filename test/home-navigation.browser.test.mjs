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

async function newPage(t, browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, serviceWorkers: 'block' })
  t.after(() => page.close())
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (/hydration|mismatch/i.test(message.text())) errors.push(message.text())
  })
  t.after(() => assert.deepEqual(errors, []))
  await page.route('**/*', serveBuild)
  return page
}

async function checkQuickstart(t, browser, prefix, width, early, section) {
  const page = await newPage(t, browser, width)
  const home = site + prefix + '/'
  const target = prefix + '/getting-started#' + section
  const quickstart = page.locator(`.VPHero a[href="${target}"]`)
  const mounted = () => page.waitForFunction(() => !!document.getElementById('app')?.__vue_app__)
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
  const heading = page.locator('main #' + section)
  await heading.waitFor()
  assert.equal(await page.locator('.VPHero').count(), 0)
  assert.equal(await heading.count(), 1)
  await page.waitForFunction(id => {
    const top = document.getElementById(id).getBoundingClientRect().top
    return top >= 48 && top < innerHeight / 2
  }, section)
  assert.equal(await page.evaluate(() => typeof window.resumeHome === 'function'), !early,
    'only navigation during initial loading should replace the document')

  await page.goBack({ waitUntil: 'domcontentloaded' })
  await page.waitForURL(home)
  await page.waitForFunction(() => typeof window.resumeHome === 'function')
  await page.evaluate(() => window.resumeHome())
  await mounted()
  await quickstart.waitFor()
  assert.equal(await heading.count(), 0)
}

test('home buttons open the localized tutorials before and after hydration', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  for (const prefix of ['', '/ko']) {
    for (const width of [390, 1440]) {
      for (const early of [true, false]) {
        for (const section of ['agent-actions', 'saas-api']) {
          await t.test(`${prefix || '/'} ${section} at ${width}px, ${early ? 'before' : 'after'} hydration`, async t => {
            await checkQuickstart(t, browser, prefix, width, early, section)
          })
        }
      }
    }
  }
})

test('local search finds package guides, the first read and ActionsService', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  for (const prefix of ['', '/ko']) {
    const page = await newPage(t, browser, prefix ? 390 : 1440)
    await page.goto(site + prefix + '/about')
    await page.waitForFunction(() => !!document.getElementById('app')?.__vue_app__)
    await page.locator('.VPNavBarSearch button').click()
    const input = page.locator('#localsearch-input')
    await input.waitFor()
    assert.equal(await input.getAttribute('placeholder'), prefix ? '검색' : 'Search')
    const results = page.locator('.VPLocalSearchBox a.result')
    for (const slug of ['tenancy', 'outbox', 'actions']) {
      await input.fill('@nestarc/' + slug)
      await page.waitForFunction(path =>
        document.querySelector('.VPLocalSearchBox a.result')?.pathname === path, prefix + '/packages/' + slug + '/')
    }
    const top = await results.evaluateAll(links => links.slice(0, 3).map(a => a.getAttribute('href')))
    assert.ok(top.includes(prefix + '/getting-started#agent-actions'), top.join(', '))

    await input.fill('ActionsService')
    const target = prefix ? '/ko/packages/actions/#api-reference' : '/api/actions/#actionsservice'
    await page.locator(`.VPLocalSearchBox a.result[href="${target}"]`).click()
    await page.waitForURL(site + target)
    await page.locator('main ' + new URL(page.url()).hash).waitFor()
    if (prefix) {
      await page.locator('main a[href="/api/actions/#api-actionsservice"]').click()
      await page.waitForURL(site + '/api/actions/#api-actionsservice')
      await page.locator('main #actionsservice').waitFor()
    }
  }
})

test('the language menu keeps the Actions task when switching between guides', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  for (const width of [390, 1440]) {
    const page = await newPage(t, browser, width)
    await page.goto(site + '/packages/actions/installation')
    await page.waitForFunction(() => !!document.getElementById('app')?.__vue_app__)
    async function expectSection(target) {
      await page.waitForURL(site + target)
      // Both documents can contain the same ID before the new view finishes loading.
      await page.waitForFunction(lang => {
        const top = document.getElementById(location.hash.slice(1))?.getBoundingClientRect().top
        return document.documentElement.lang === lang && top >= 48 && top < innerHeight / 2
      }, target.startsWith('/ko/') ? 'ko' : 'en')
    }
    async function switchLanguage(target) {
      const mobile = width === 390
      const menu = page.locator(mobile ? '.VPNavScreenTranslations' : '.VPNavBarTranslations')
      if (mobile) {
        await page.locator('.VPNavBarHamburger').click()
        await menu.locator('button').click()
      } else {
        await menu.locator('button').hover()
      }
      await menu.locator(`a[href="${target}"]`).click()
      await expectSection(target)
    }
    await switchLanguage('/ko/packages/actions/#first-read')
    await page.locator('main #recover-a-lost-response .header-anchor').click()
    await switchLanguage('/packages/actions/approval#recover-a-lost-response')
    await switchLanguage('/ko/packages/actions/#recover-a-lost-response')
    await page.goto(site + '/ko/packages/actions/#approval-binding')
    await expectSection('/ko/packages/actions/#approval-binding')
    await switchLanguage('/packages/actions/approval#approval-binding')
  }
})
