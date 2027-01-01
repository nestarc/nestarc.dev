import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { chromium } from 'playwright'
import { dist, serveBuild, site } from './browser-site.mjs'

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
  await page.route('**/*', route => serveBuild(route, true))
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

test('the catalog still opens the OSS Outbox guide without loading the retired product', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  for (const prefix of ['', '/ko']) {
    const page = await newPage(t, browser, prefix ? 390 : 1440)
    const requests = []
    page.on('request', request => {
      if (/console\.nestarc\.dev|outbox-console|outbox-layers\.png/.test(request.url())) requests.push(request.url())
    })
    await page.goto(site + prefix + '/products/')
    await page.waitForFunction(() => !!document.getElementById('app')?.__vue_app__)
    const guide = prefix + '/packages/outbox/'
    assert.doesNotMatch(await page.content(), /outbox[ -]console|console\.nestarc\.dev/i)
    await page.locator(`main a[href="${guide}"]`).click()
    await page.waitForURL(site + guide)
    await page.locator('main h1').waitFor()
    assert.doesNotMatch(await page.content(), /outbox[ -]console|console\.nestarc\.dev/i)
    assert.deepEqual(requests, [])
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
    for (const slug of ['tenancy', 'pagination', 'idempotency', 'outbox', 'actions']) {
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

test('the first read leads to a role change lab with recovery and two blocked outcomes', async t => {
  const browser = await chromium.launch()
  t.after(() => browser.close())
  for (const prefix of ['', '/ko']) {
    const page = await newPage(t, browser, prefix ? 390 : 1440)
    await page.goto(site + prefix + '/getting-started#agent-actions')
    await page.waitForFunction(() => !!document.getElementById('app')?.__vue_app__)
    const path = prefix + '/guide/actions-role-change'
    await page.locator(`main a[href="${path}"]`).click()
    await page.waitForURL(site + path)
    const lab = page.locator('.role-change-lab')
    const advance = () => lab.locator('.advance').click()
    const check = async (step, id, role, count) => {
      assert.equal(await lab.getAttribute('data-step'), step)
      assert.deepEqual(await lab.locator('.facts b').allTextContents(), [id, role, count])
    }
    for (const [permission, error] of [['unchanged'], ['withdrawn', 'FORBIDDEN'], ['reissued', 'STALE_PLAN']]) {
      await check('start', '—', 'member', '0')
      await advance()
      await check('pending', 'act-01', 'member', '0')
      await advance()
      await check('approved', 'act-01', 'member', '0')
      await lab.locator(`label:has(input[value="${permission}"])`).click()
      await advance()
      if (error) {
        await check('blocked', 'act-01', 'member', '0')
        assert.ok((await lab.locator('[role=status]').innerText()).includes(error))
      } else {
        await check('unknown', 'act-01', '?', '?')
        await advance()
        await check('executed', 'act-01', 'admin', '1')
      }
      await lab.locator('.reset').click()
    }
    const file = await page.locator('main a[download]').getAttribute('href')
    const source = await readFile(dist + file, 'utf8')
    await page.locator('main details summary').click()
    assert.equal((await page.locator('main details pre code').innerText()).trim(), source.trim())
  }
})

async function checkLinkContrast(page, scheme, t) {
  await page.emulateMedia({ colorScheme: scheme })
  await page.locator(scheme === 'dark' ? 'html.dark' : 'html:not(.dark)').waitFor()
  const colors = await page.locator('main a[href="/ko/packages/inbox/#tenancy-018"]').first().evaluate(link => {
    const foreground = getComputedStyle(link).color
    for (let element = link; element; element = element.parentElement) {
      const background = getComputedStyle(element).backgroundColor
      if (background !== 'rgba(0, 0, 0, 0)') return [foreground, background]
    }
    throw new Error('Expected an opaque document background')
  })
  const [lo, hi] = colors.map(color => {
    assert.match(color, /^rgb\(\d+, \d+, \d+\)$/)
    const [r, g, b] = color.match(/\d+/g).map(c => {
      const s = Number(c) / 255
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }).sort((a, b) => a - b)
  const ratio = (hi + 0.05) / (lo + 0.05)
  t.diagnostic(`${scheme} document link contrast ${ratio.toFixed(2)}:1 (${colors.join(' on ')})`)
  assert.ok(ratio >= 4.5)
}

test('the language menu preserves Actions and FAQ sections and updates navigation labels', async t => {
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
    assert.equal(await page.locator('main button.copy').first().getAttribute('title'), '코드 복사')
    await page.locator('main #recover-a-lost-response .header-anchor').click()
    await switchLanguage('/packages/actions/approval#recover-a-lost-response')
    await switchLanguage('/ko/packages/actions/#recover-a-lost-response')
    await page.goto(site + '/ko/packages/actions/#approval-binding')
    await expectSection('/ko/packages/actions/#approval-binding')
    await switchLanguage('/packages/actions/approval#approval-binding')

    const faq = '/faq#which-nestjs-versions-are-supported'
    await page.goto(site + faq)
    await expectSection(faq)
    await switchLanguage('/ko' + faq)
    const text = async selector => (await page.locator(selector).textContent()).trim()
    assert.equal(await text('#main-nav-aria-label'), '주 메뉴')
    assert.equal(await text('.VPSkipLink'), '본문으로 건너뛰기')
    assert.equal(await page.locator('.VPNavBarHamburger').getAttribute('aria-label'), '모바일 메뉴')
    const heading = page.locator('main #which-nestjs-versions-are-supported .header-anchor')
    assert.match(await heading.getAttribute('aria-label'), /항목 링크/)
    for (const scheme of ['light', 'dark']) {
      await checkLinkContrast(page, scheme, t)
      if (process.env.BROWSER_EVIDENCE && (width === 390) === (scheme === 'dark'))
        await page.screenshot({ path: process.env.BROWSER_EVIDENCE + '/faq-' + width + '.png' })
    }
    await switchLanguage(faq)
    assert.equal(await text('#main-nav-aria-label'), 'Main Navigation')
    assert.equal(await text('.VPSkipLink'), 'Skip to content')
  }
})
