import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import MarkdownIt from 'markdown-it'
import { checkConsolePolicyPage, checkConsolePolicySources, configureConsolePolicyMarkdown } from '../.vitepress/console-policy-guard.mjs'
import { consoleLink, consoleVisitSource, displayOffer, trackConsoleSource, visitOffer, visitSource } from '../.vitepress/theme/console-offer.mjs'
import {
  extractAttributes,
  extractSrcsetUrls,
  outputPathForUrl,
  robotsDisallowsPath,
  validateConsolePrivacyLink,
  validateConsolePrivacyPair,
  validateSitemapLocation,
  wildcardRobotsDisallowRules,
} from '../scripts/validate-site.mjs'
import {
  canonicalPathForPage,
  editorialLastUpdatedForPage,
  headForPage,
  metadataForPage,
  siteDescriptions,
  structuredDataForPage,
} from '../.vitepress/seo-metadata.mjs'

const rootDir = path.resolve(import.meta.dirname, '..')

test('extracts rendered asset attributes and srcset candidates', () => {
  const html = '<img src="/hero.png" srcset="/hero.png 1x, /hero@2x.png 2x"><video poster="/poster.jpg"></video>'
  assert.deepEqual(extractAttributes(html, 'src'), ['/hero.png'])
  assert.deepEqual(extractAttributes(html, 'poster'), ['/poster.jpg'])
  assert.deepEqual(extractSrcsetUrls(extractAttributes(html, 'srcset')[0]), [
    '/hero.png',
    '/hero@2x.png',
  ])
})

test('uses page-appropriate structured data for home, hubs, articles, docs, and API references', () => {
  const page = (relativePath, frontmatter = {}) => ({
    relativePath,
    title: 'Example',
    description: 'Example description',
    frontmatter,
  })

  const home = structuredDataForPage(page('index.md'))
  assert.equal(home['@type'], 'WebSite')
  assert.equal(home.name, 'nestarc')
  assert.equal(structuredDataForPage(page('blog/index.md'))['@type'], 'Blog')
  assert.equal(structuredDataForPage(page('guide/index.md'))['@type'], 'CollectionPage')
  assert.equal(structuredDataForPage(page('ko/guide/index.md'))['@type'], 'CollectionPage')
  const roadmap = structuredDataForPage(page('ko/guide/adoption-roadmap.md'))
  assert.equal(roadmap.breadcrumb.itemListElement.at(-2).item, 'https://nestarc.dev/ko/guide/')
  assert.equal(structuredDataForPage(page('tools/mcp-guard/index.md'))['@type'], 'SoftwareApplication')
  assert.equal(structuredDataForPage(page('guide/example.md'))['@type'], 'TechArticle')
  assert.equal(structuredDataForPage(page('api/webhook/index.md'))['@type'], 'APIReference')

  const article = structuredDataForPage(page('blog/example.md', {
    date: '2026-04-06',
    reviewed: '2026-08-18',
    versionScope: 'NestJS 10/11',
  }))
  assert.equal(article['@type'], 'BlogPosting')
  assert.equal(article.datePublished, '2026-04-06')
  assert.equal(article.dateModified, '2026-08-18')
  assert.equal(article.about, 'NestJS 10/11')
  assert.equal(editorialLastUpdatedForPage(page('blog/example.md', {
    reviewed: '2026-08-18',
  })), Date.UTC(2026, 7, 18))
})

test('both locales describe Actions and SaaS without replacing page-specific metadata', () => {
  for (const lang of ['en', 'ko']) {
    const prefix = lang === 'ko' ? 'ko/' : ''
    const relativePath = prefix + 'blog/nestjs-ai-agent-human-approval.md'
    const page = {
      relativePath, filePath: relativePath, title: 'A role change', description: 'Check the reviewer.',
      frontmatter: { date: '2026-12-19', reviewed: '2026-12-20' },
    }
    const blog = structuredDataForPage({ ...page, relativePath: prefix + 'blog/index.md' })
    const article = structuredDataForPage(page)
    assert.equal(blog['@type'], 'Blog')
    assert.equal(article['@type'], 'BlogPosting')
    assert.equal(article.inLanguage, lang)
    assert.equal(article.breadcrumb.itemListElement.at(-2).item, blog.url)
    assert.equal(article.description, page.description)
    assert.equal(article.publisher.description, siteDescriptions[lang])
    assert.match(article.publisher.description, /@nestarc\/actions.*SaaS/)
    assert.equal(editorialLastUpdatedForPage(page), Date.UTC(2026, 11, 20))

    const head = headForPage(page).map(([, attributes]) => attributes)
    const meta = key => head.find(tag => (tag.property || tag.name) === key)?.content
    assert.equal(meta('og:type'), 'article')
    assert.equal(meta('og:locale'), lang === 'ko' ? 'ko_KR' : 'en_US')
    assert.equal(meta('og:image'), article.image)
    assert.equal(meta('twitter:image'), article.image)
    assert.match(meta('og:image:alt'), /@nestarc\/actions/)
    assert.equal(meta('twitter:image:alt'), meta('og:image:alt'))
    assert.equal(meta('twitter:description'), page.description)
    const alternates = Object.fromEntries(head.filter(t => t.rel === 'alternate').map(t => [t.hreflang, t.href]))
    assert.equal(alternates[lang], article.url)
    assert.equal(alternates['x-default'], alternates.en)
    assert.deepEqual(Object.keys(alternates).sort(), ['en', 'ko', 'x-default'])
    const untranslated = headForPage({ ...page, relativePath: 'blog/hello-nestarc.md' })
    assert.ok(!untranslated.some(([, attrs]) => attrs.hreflang))
  }
})

test('breadcrumbs use existing canonical hierarchy and preserve directory slashes', () => {
  const page = (relativePath, title = 'Example') => ({
    relativePath,
    title,
    description: 'Example description',
    frontmatter: {},
  })

  const packageItems = structuredDataForPage(page('packages/tenancy/index.md')).breadcrumb.itemListElement
  assert.deepEqual(packageItems.map(({ item }) => item), [
    'https://nestarc.dev/',
    'https://nestarc.dev/packages/',
    'https://nestarc.dev/packages/tenancy/',
  ])

  const nestedApiItems = structuredDataForPage(page('api/rbac/integrations/api-keys.md')).breadcrumb.itemListElement
  assert.deepEqual(nestedApiItems.map(({ item }) => item), [
    'https://nestarc.dev/',
    'https://nestarc.dev/api/',
    'https://nestarc.dev/api/rbac/',
    'https://nestarc.dev/api/rbac/integrations/api-keys',
  ])
})

test('rejects decoded output paths that escape the build directory', () => {
  assert.equal(outputPathForUrl('/tmp/site-dist', '/assets/app.js'), '/tmp/site-dist/assets/app.js')
  assert.equal(outputPathForUrl('/tmp/site-dist', '/%2e%2e%2fconfig.mts'), null)
})

test('validates sitemap origin and forbids query or fragment suffixes', () => {
  assert.equal(
    validateSitemapLocation('https://nestarc.dev/packages/'),
    '/packages/',
  )
  assert.throws(
    () => validateSitemapLocation('https://wrong.example/packages/'),
    /unexpected origin/,
  )
  assert.throws(
    () => validateSitemapLocation('https://nestarc.dev/packages/?preview=1'),
    /query strings and fragments/,
  )
})

test('detects wildcard robots rules that cover the public API', () => {
  assert.equal(robotsDisallowsPath('User-agent: *\nDisallow: /', '/api/'), true)
  assert.equal(robotsDisallowsPath('User-agent: *\nDisallow: /api*', '/api/'), true)
  assert.equal(robotsDisallowsPath('User-agent: *\nDisallow: /private', '/api/'), false)
  assert.deepEqual(
    wildcardRobotsDisallowRules('User-agent: BadBot\nDisallow: /\nUser-agent: *\nAllow: /'),
    [],
  )
})

test('derives extensionless canonical paths while preserving directory URLs', () => {
  assert.equal(canonicalPathForPage('index.md'), '/')
  assert.equal(canonicalPathForPage('packages/webhook/index.md'), '/packages/webhook/')
  assert.equal(canonicalPathForPage('packages/rbac/migration-0.2.md'), '/packages/rbac/migration-0.2')
})

test('separates package landing, guide, and generated API search intent', () => {
  const packageLanding = metadataForPage({
    relativePath: 'packages/webhook/index.md',
    title: '@nestarc/webhook',
    description: 'Outbound webhook delivery for NestJS.',
  })
  assert.equal(packageLanding.title, 'NestJS Outbound Webhooks with @nestarc/webhook')
  assert.equal(packageLanding.canonicalUrl, 'https://nestarc.dev/packages/webhook/')

  const packageGuide = metadataForPage({
    relativePath: 'packages/webhook/installation.md',
    title: 'Installation',
    description: 'Install the package.',
  })
  assert.equal(packageGuide.title, 'Installation - @nestarc/webhook')

  const apiPage = metadataForPage({
    relativePath: 'api/webhook/index.md',
    title: '@nestarc/webhook',
    description: '',
  })
  assert.equal(apiPage.title, '@nestarc/webhook API reference')
  assert.match(apiPage.description, /API reference for @nestarc\/webhook/)

  const module = metadataForPage({ relativePath: 'api/rbac/prisma.md' })
  assert.equal(module.title, '@nestarc/rbac/prisma API reference')
  assert.match(module.description, /PrismaRbacStorage/)
  assert.doesNotMatch(module.description, /\]\(/)
  const directory = metadataForPage({ relativePath: 'api/rbac/modules.md' })
  assert.equal(directory.title, '@nestarc/rbac import paths')
  assert.match(directory.description, /integrations\/tenancy/)
})

async function redirectRules() {
  const redirects = await readFile(path.join(rootDir, 'public/_redirects'), 'utf8')
  return redirects
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.split(/\s+/))
}

test('legacy crawler URLs permanently redirect to published canonical pages', async () => {
  const rules = (await redirectRules()).filter(([, target]) => target.startsWith('/'))
  assert.equal(rules.length, 74)
  assert.ok(!rules.some(([source]) => source === '/ko/blog/'))
  for (const page of ['operations', 'self-hosting']) {
    const source = `/ko/packages/webhook/${page}.html`
    assert.deepEqual(rules.find(([from]) => from === source), [source, `/packages/webhook/${page}`, '301'])
  }

  const observedEnglishLegacyUrls = new Set([
    '/blog/cursor-vs-offset-pagination-prisma.html',
    '/blog/nestjs-audit-log-without-refactoring.html',
    '/blog/nestjs-idempotency-implementation-broken.html',
    '/packages/webhook/self-hosted-vs-cloud.html',
    '/packages/webhook/self-hosted-vs-cloud',
    '/api/soft-delete/_media/unique-constraints',
    '/api/soft-delete/_media/unique-constraints.html',
  ])

  const sources = new Set()
  for (const [source, destination, status, ...extra] of rules) {
    assert.equal(extra.length, 0, `${source}: redirect rule has unexpected fields`)
    assert.equal(status, '301', `${source}: redirect must be permanent`)
    assert.equal(
      source.startsWith('/ko/') || observedEnglishLegacyUrls.has(source),
      true,
      `${source}: redirect source is not an approved legacy URL`,
    )
    assert.doesNotMatch(destination, /^\/ko\//)
    assert.doesNotMatch(destination, /\.html$/)
    assert.equal(sources.has(source), false, `${source}: duplicate redirect source`)
    sources.add(source)

    const destinationMarkdown = destination.endsWith('/')
      ? path.join(rootDir, destination, 'index.md')
      : path.join(rootDir, `${destination}.md`)
    assert.equal(
      existsSync(destinationMarkdown),
      true,
      `${source}: missing redirect destination ${destination}`,
    )

    if (source.startsWith('/ko/')) {
      const sourceMarkdown = source.endsWith('/')
        ? path.join(rootDir, source, 'index.md')
        : path.join(rootDir, source.replace(/\.html$/, '.md'))
      assert.equal(
        existsSync(sourceMarkdown),
        false,
        `${source}: redirect would override a translated page`,
      )
    }
  }

  assert.deepEqual(
    new Set([...sources].filter((source) => !source.startsWith('/ko/'))),
    observedEnglishLegacyUrls,
  )
})

test('About, FAQ and site policies have localized metadata with their own canonical URLs', () => {
  for (const name of ['about', 'faq', 'terms', 'privacy']) {
    for (const prefix of ['', 'ko/']) {
      const page = structuredDataForPage({
        relativePath: prefix + name + '.md', title: name, description: 'Example description',
      })
      assert.equal(page['@type'], name === 'about' ? 'AboutPage' : 'WebPage')
      assert.equal(page.inLanguage, prefix ? 'ko' : 'en')
      assert.equal(page.url, 'https://nestarc.dev/' + prefix + name)
      assert.equal(page.breadcrumb.itemListElement.at(-1).item, page.url)
    }
  }
})

test('console pages identify the product and support in both locales', () => {
  for (const prefix of ['', 'ko/']) {
    const data = path => structuredDataForPage({
      relativePath: prefix + path + '/index.md', title: 'Example', description: 'Example description',
    })
    assert.equal(data('products')['@type'], 'CollectionPage')
    assert.equal(data('products/outbox-console')['@type'], 'SoftwareApplication')
    assert.equal(data('products/outbox-console').screenshot,
      'https://nestarc.dev/outbox-console-preview-' + (prefix ? 'ko' : 'en') + '.png')
    const support = data('support')
    assert.equal(support['@type'], 'ContactPage')
    assert.equal(support.url, 'https://nestarc.dev/' + prefix + 'support/')
    assert.equal(support.inLanguage, prefix ? 'ko' : 'en')
    assert.equal(support.breadcrumb.itemListElement.at(-1).item, support.url)
    const privacy = structuredDataForPage({
      relativePath: prefix + 'support/privacy.md', title: 'Privacy', description: 'Support data',
    })
    assert.equal(privacy['@type'], 'WebPage')
    assert.equal(privacy.breadcrumb.itemListElement.at(-2).item, support.url)
    const chain = data('products/outbox-console').breadcrumb.itemListElement
    assert.deepEqual(chain.slice(-2).map(item => item.item), [
      'https://nestarc.dev/' + prefix + 'products/',
      'https://nestarc.dev/' + prefix + 'products/outbox-console/',
    ])
  }
})

const offer = {
  available: true, amount: 12345, currency: 'usd',
  terms: 'https://example.org/terms', refund: 'https://example.org/refund', privacy: 'https://example.org/privacy',
}

test('only migrated Console guides and v1 policies redirect externally in both languages and slash variants', async () => {
  const rules = await redirectRules()
  const external = rules.filter(([, target]) => !target.startsWith('/'))
  assert.equal(external.length, 20)
  for (const prefix of ['', '/ko']) {
    for (const [oldPage, newPage] of [['/pricing', '/pricing/'], ['/products/outbox-console/docs', '/docs/']]) {
      const route = prefix + oldPage
      assert.equal(existsSync(path.join(rootDir, route, 'index.md')), false)
      assert.equal(existsSync(path.join(rootDir, route + '.md')), false)
      for (const source of [route, route + '/']) {
        const expected = 'https://console.nestarc.dev' + prefix + newPage
        assert.deepEqual(rules.filter(([from]) => from === source), [[source, expected, '301']])
      }
    }
    for (const kind of ['terms', 'refund', 'privacy']) {
      const route = prefix + '/products/outbox-console/legal/v1/' + kind + '/'
      for (const source of [route, route.slice(0, -1)]) {
        const expected = 'https://console.nestarc.dev' + route
        assert.deepEqual(rules.filter(([from]) => from === source), [[source, expected, '301']])
      }
    }
  }
})

test('both general privacy notices link only to the selected Console version and language', async () => {
  const md = new MarkdownIt()
  for (const prefix of ['', '/ko']) {
    const source = await readFile(path.join(rootDir, prefix, 'privacy.md'), 'utf8')
    validateConsolePrivacyLink(extractAttributes(md.render(source), 'href'), prefix)
    const target = 'https://console.nestarc.dev' + prefix + '/products/outbox-console/legal/'
    for (const version of ['v1', 'v2']) {
      const expected = target + version + '/privacy/'
      const other = target + (version === 'v1' ? 'v2' : 'v1') + '/privacy/'
      const wrongLanguage = expected.replace('.dev' + prefix + '/', prefix ? '.dev/' : '.dev/ko/')
      validateConsolePrivacyLink([prefix + '/support/privacy', expected], prefix, version)
      for (const links of [[], [other], [expected, other], [wrongLanguage], [expected + '?draft']]) {
        assert.throws(() => validateConsolePrivacyLink(links, prefix, version), /Console privacy notice/)
      }
    }
  }
})

test('Console v1 archives and v2 drafts can render only in isolated, complete previews', () => {
  const routes = version => ['', '/ko'].flatMap(prefix => ['terms', 'refund', 'privacy'].map(kind =>
    prefix + '/products/outbox-console/legal/' + version + '/' + kind + '/'))
  const published = routes('v1')
  const drafts = routes('v2')
  const pages = new Set(published)
  const check = preview => checkConsolePolicySources(route => pages.has(route), preview)
  check(false)
  check(true)
  for (const route of published) {
    pages.delete(route)
    assert.throws(() => check(false), /Incomplete Outbox Console policies/)
    assert.throws(() => check(true), /Incomplete Outbox Console policies/)
    pages.add(route)
    assert.throws(() => checkConsolePolicyPage(route, undefined), /Unpublished/)
    checkConsolePolicyPage(route, undefined, true)
    checkConsolePolicyPage(route, true, true)
    assert.throws(() => checkConsolePolicyPage(route, true), /Unpublished/)
  }
  for (const route of drafts) pages.add(route)
  assert.throws(() => check(false), /Unpublished/)
  check(true)
  for (const route of drafts) {
    pages.delete(route)
    for (const preview of [true, false]) assert.throws(() => check(preview), /Incomplete Outbox Console v2/)
    pages.add(route)
    assert.throws(() => checkConsolePolicyPage(route, true), /Unpublished/)
    assert.throws(() => checkConsolePolicyPage(route, undefined), /Unpublished/)
    for (const flag of [undefined, false, 'true']) {
      assert.throws(() => checkConsolePolicyPage(route, flag, true), /policyReview/)
    }
    checkConsolePolicyPage(route, true, true)
  }
  for (const version of ['v1', 'v2']) {
    for (const suffix of ['terms', 'README', 'privacy/index.html', 'refund.md']) {
      const route = '/ko/products/outbox-console/legal/' + version + '/' + suffix
      assert.throws(() => checkConsolePolicyPage(route, true, true), /Unpublished/)
    }
  }
})

test('isolated policy previews link directly to the localized guides without rewriting site policies', () => {
  const md = new MarkdownIt()
  configureConsolePolicyMarkdown(md)
  for (const prefix of ['', '/ko']) {
    const links = `[Docs](${prefix}/products/outbox-console/docs/) [Pricing](${prefix}/pricing/) [Privacy](${prefix}/privacy)`
    for (const version of ['v1', 'v2']) {
      const relativePath = `${prefix}/products/outbox-console/legal/${version}/terms/index.md`.slice(1)
      const html = md.render(links, { relativePath })
      assert.ok(html.includes(`href="https://console.nestarc.dev${prefix}/docs/"`))
      assert.ok(html.includes(`href="https://console.nestarc.dev${prefix}/pricing/"`))
      assert.ok(html.includes(`href="${prefix}/privacy"`))
    }
  }
})

test('the six archived Console policies retain their original links and publication dates', async () => {
  for (const prefix of ['', 'ko/']) {
    for (const kind of ['terms', 'refund', 'privacy']) {
      const route = '/' + prefix + 'products/outbox-console/legal/v1/' + kind + '/'
      const policy = await readFile(path.join(rootDir, route, 'index.md'), 'utf8')
      assert.ok(policy.includes('](/' + prefix + 'pricing/)'))
      if (kind === 'terms') assert.ok(policy.includes('](/' + prefix + 'products/outbox-console/docs/)'))
      assert.match(policy, prefix ? /v1 · 2026년 12월 13일 게시/ : /v1 · Published December 13, 2026/)
      assert.doesNotMatch(policy, /policyReview|미시행|검토본|Not in effect|localhost|staging-console/i)
      assert.ok(policy.includes('](/' + prefix + 'support/?product=outbox-console)'))
      const addresses = policy.match(/[\w.+-]+@[\w.-]+\.[a-z]+/gi) ?? []
      assert.ok(addresses.every(address => ['support@nestarc.dev', 'privacy@nestarc.dev'].includes(address)))
    }
  }
})

test('switching or reverting the two privacy notices requires the reviewed versions and dates together', async () => {
  const md = new MarkdownIt()
  const read = async prefix => md.render(await readFile(path.join(rootDir, prefix, 'privacy.md'), 'utf8'))
  const [en, ko] = await Promise.all([read(''), read('ko')])
  validateConsolePrivacyPair({ '': en, '/ko': ko })
  const sample = (v, english, korean) => Object.fromEntries(['', '/ko'].map(prefix => [
    prefix, `<strong>${prefix ? '최종 수정일 ' + korean : 'Last updated ' + english}</strong>` +
      `<a href="https://console.nestarc.dev${prefix}/products/outbox-console/legal/${v}/privacy/">Policy</a>`,
  ]))
  const old = sample('v1', 'December 19, 2026', '2026년 12월 19일')
  const updated = sample('v2', 'February 29, 2028', '2028년 2월 29일')
  const check = pair => validateConsolePrivacyPair(pair, 'v2', '2028-02-29')
  check(updated)
  for (const prefix of ['', '/ko']) {
    for (const html of ['', old[prefix], old[prefix].replace('/v1/', '/v2/'), updated[prefix] + '<strong>Last updated today</strong>']) {
      assert.throws(() => check({ ...updated, [prefix]: html }), /privacy/)
    }
  }
  assert.throws(() => validateConsolePrivacyPair(updated, 'v2', '2027-02-29'), /revision/)
  assert.throws(() => validateConsolePrivacyPair(updated, 'v1', '2026-12-19'), /privacy/)
  validateConsolePrivacyPair(old, 'v1', '2026-12-19')
})

test('live checkout requires US$99 and the exact Console v2 policy URLs', async t => {
  const origin = 'https://console.nestarc.dev'
  const live = (version, host = origin) => {
    const base = host + '/products/outbox-console/legal/' + version + '/'
    return {
      available: true, amount: 9900, currency: 'usd', sandbox: false,
      terms: base + 'terms/', refund: base + 'refund/', privacy: base + 'privacy/',
    }
  }
  const current = Object.freeze(live('v2'))
  const shown = displayOffer(current, 'en-US', origin)
  assert.equal(shown.price.replace(/\s/g, ''), 'USD99.00')
  assert.equal(shown.sandbox, false)
  const korean = displayOffer(current, 'ko-KR', origin)
  assert.match(shown.taxNotice, /Taxes vary by location and tax status.*final total at checkout/)
  assert.match(korean.taxNotice, /구매 지역과 과세 구분.*최종 결제 금액.*결제창/)
  const preview = displayOffer({ ...current, sandbox: true }, 'ko-KR', 'https://staging-console.nestarc.dev')
  for (const key of ['terms', 'refund', 'privacy']) {
    assert.equal(shown[key], current[key])
    assert.equal(korean[key], origin + '/ko/products/outbox-console/legal/v2/' + key + '/')
    assert.equal(preview[key], current[key])
  }
  assert.equal(displayOffer({ ...current, ...korean }, 'ko-KR', origin), null)
  for (const invalid of [
    { available: false }, { amount: 9899 }, { amount: '9900' }, { currency: 'USD' }, { currency: 'eur' },
    { sandbox: true }, { sandbox: 'false' }, { sandbox: undefined },
    live('v0'), live('v01'), live('v-1'), live('v1.2'), live('v1/../v2'), live('v1'), live('v12'),
    live('v1', 'https://nestarc.dev'), live('v2', 'https://nestarc.dev'),
    { refund: live('v1').refund }, { privacy: live('v1').privacy }, { terms: current.refund },
    { terms: current.terms.replace('nestarc.dev', 'other.example') },
    { refund: current.refund.slice(0, -1) }, { privacy: current.privacy + '?source=checkout' },
    { terms: current.terms + '#terms' }, { refund: current.refund.replace('https:', 'http:') },
  ]) assert.equal(displayOffer({ ...current, ...invalid }, 'ko-KR', origin), null, JSON.stringify(invalid))

  const sandbox = { ...offer, sandbox: true }
  t.mock.method(globalThis, 'fetch', async url => url.endsWith('/offer')
    ? Response.json(sandbox) : new Response(null, { status: 204 }))
  assert.equal(await visitOffer(origin, 'direct', 'en-US'), null)
  const staging = await visitOffer('https://staging-console.nestarc.dev', 'direct', 'ko-KR')
  assert.equal(staging.sandbox, true)
  assert.equal(staging.terms, sandbox.terms)
})

test('only complete offers display a price, using the currency minor unit', () => {
  for (const [currency, price] of [['usd', '123.45'], ['krw', '12,345'], ['kwd', '12.345']]) {
    const formatted = displayOffer({ ...offer, currency }, 'en-US')
    assert.equal(formatted.price.replace(/\s/g, ''), currency.toUpperCase() + price)
  }
  for (const invalid of [{ available: false }, { amount: -1 }, { amount: 1.5 }, { terms: '' }, { privacy: 'data:text/plain,x' }]) {
    assert.equal(displayOffer({ ...offer, ...invalid }, 'ko-KR'), null)
  }
})

test('HTTP policies require the exact loopback sandbox origin and matching policy paths', async t => {
  const sandboxOffer = origin => ({
    ...offer, sandbox: true,
    terms: origin + '/sandbox/terms', refund: origin + '/sandbox/refund', privacy: origin + '/sandbox/privacy',
  })
  for (const origin of ['http://127.0.0.1:54321', 'http://localhost:8080', 'http://[::1]:8080']) {
    const local = sandboxOffer(origin)
    assert.equal(displayOffer(local, 'ko-KR', origin).sandbox, true)
    assert.equal(displayOffer(local, 'ko-KR'), null)
    for (const invalid of [
      { sandbox: false }, { sandbox: 'true' }, { terms: local.refund },
      { refund: local.refund + '/' }, { privacy: local.privacy + '?q=1' },
      { terms: local.terms + '#section' }, { refund: origin + '/sandbox/../sandbox/refund' },
    ]) {
      assert.equal(displayOffer({ ...local, ...invalid }, 'ko-KR', origin), null)
    }
  }
  for (const origin of ['http://console.example.org', 'http://localhost.example.org', 'http://127.0.0.1:8080/other']) {
    assert.equal(displayOffer(sandboxOffer(origin), 'en-US', origin), null)
  }
  const origin = 'http://127.0.0.1:54321'
  assert.equal(displayOffer(sandboxOffer(origin), 'en-US', 'http://127.0.0.1:54322'), null)
  assert.equal(displayOffer(sandboxOffer(origin), 'en-US', 'https://console.example.org'), null)
  t.mock.method(globalThis, 'fetch', async url => url === origin + '/offer'
    ? Response.json(sandboxOffer(origin)) : new Response(null, { status: 204 }))
  const shown = await visitOffer(origin, 'direct', 'en-US')
  assert.equal(shown.terms, sandboxOffer(origin).terms)
  assert.equal(shown.price, displayOffer(offer, 'en-US').price)
})

test('Console links include the locale and only use a configured landing page on the Console origin', () => {
  const origin = 'https://console.nestarc.dev'
  for (const path of [undefined, '', ' ', 'not a URL', '//other.example/', 'javascript:alert(1)', 'https://[', 'https://user@console.nestarc.dev/']) {
    assert.equal(consoleLink(origin, path, 'products', 'en'), null)
  }
  assert.equal(consoleLink(origin, '/demo/outbox-console/', 'products', 'ko'),
    origin + '/demo/outbox-console/?src=products&lang=ko')
  assert.equal(consoleLink(origin, origin + '/?plan=team&src=old&lang=ko#features', 'guide', 'en'),
    origin + '/?plan=team&src=guide&lang=en#features')
})

test('Console product pages retain attribution across languages and ignore migrated routes', () => {
  const origin = 'https://nestarc.dev'
  for (const prefix of ['', '/ko']) {
    const product = new URL(prefix + '/products/outbox-console/', origin)
    const translated = new URL((prefix ? '' : '/ko') + '/products/outbox-console/', origin)
    for (const [path, expected] of [
      ['/', 'home'], ['/guide/retry-failed-outbox-events', 'guide'], ['/packages/outbox/', 'docs'],
      ['/products/', 'products'], ['/support/', 'direct'],
    ]) {
      const source = consoleVisitSource(product, origin + prefix + path + '?q=private#example')
      assert.equal(source, expected)
      assert.equal(consoleVisitSource(translated, product.href, source), expected)
    }
    for (const path of ['/pricing/', '/products/outbox-console/docs/']) {
      const migrated = new URL(prefix + path + '?src=github', origin)
      assert.equal(consoleVisitSource(migrated, product.href, 'github'), 'direct')
      assert.equal(consoleVisitSource(product, migrated.href, 'github'), 'direct')
    }
    assert.equal(consoleVisitSource(product, 'https://example.org/guide/'), 'direct')
    assert.equal(consoleVisitSource(product, 'https://www.google.com/search?q=private'), 'search')
    const products = new URL(prefix + '/products/', origin)
    const listingSource = consoleVisitSource(products, 'https://www.npmjs.com/')
    assert.equal(consoleVisitSource(product, products.href, listingSource), 'npm')
    assert.equal(consoleVisitSource(product, translated.href, 'private'), 'direct')
    assert.equal(consoleVisitSource(new URL('?src=github', product), 'https://www.npmjs.com/'), 'npm')
    assert.equal(consoleVisitSource(new URL('?src=home', product), ''), 'home')
    assert.equal(consoleVisitSource(new URL('?src=home&src=docs', product), origin + '/'), 'direct')
  }
})

test('Console sources survive reload and back without carrying over to a new visit', () => {
  const browser = {
    document: { referrer: '' },
    location: { origin: 'https://nestarc.dev' },
    history: { state: {}, replaceState(value) { this.state = value } },
    navigation: { currentEntry: null },
  }
  const router = { route: {} }
  const readSource = trackConsoleSource(router, browser)
  function open(key, path, state = {}) {
    browser.navigation.currentEntry = { key }
    browser.history.state = state
    router.onAfterPageLoad(path)
    router.route = { component: {}, path }
    return readSource()
  }
  assert.equal(open('a', '/products/?src=github'), 'github')
  assert.equal(open('b', '/products/outbox-console/'), 'github')
  assert.equal(open('c', '/support/?product=outbox-console'), 'direct')
  assert.equal(open('b', '/products/outbox-console/', { scrollPosition: 70 }), 'github')
  assert.deepEqual(browser.history.state, { scrollPosition: 70, consoleSource: 'github' })
  const reloaded = { route: {} }
  const afterReload = trackConsoleSource(reloaded, { ...browser, navigation: undefined })
  reloaded.onAfterPageLoad('/products/outbox-console/')
  assert.equal(afterReload(), 'github')
  assert.equal(open('d', '/guide/retry-failed-outbox-events'), 'direct')
  assert.equal(open('e', '/products/outbox-console/'), 'guide')
})

test('product visits send only a source category and product view, independently of the offer request', async t => {
  assert.equal(visitSource('?src=alice%40example.org'), 'direct')
  assert.equal(visitSource('?src=github&src=guide'), 'direct')
  assert.equal(visitSource('', 'products'), 'products')
  assert.equal(visitSource('?src=github', 'direct', 'https://www.npmjs.com/'), 'npm')
  assert.equal(visitSource('?src=github', 'direct', 'https://github.com/'), 'github')
  assert.equal(visitSource('', 'direct', 'https://www.google.com/search?q=private'), 'search')
  assert.equal(visitSource('', 'direct', 'https://www.google.com.example.org/'), 'direct')
  const origin = 'https://console.example.org'
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push({ url, method: options.method ?? 'GET', body: options.body && JSON.parse(options.body),
      credentials: options.credentials, referrerPolicy: options.referrerPolicy })
    if (url === origin + '/events') {
      throw new Error('Analytics unavailable')
    }
    return Response.json(offer)
  })
  const source = visitSource('?src=github&email=private')
  assert.equal((await visitOffer(origin, source, 'en-US')).terms, offer.terms)
  const anonymous = { credentials: 'omit', referrerPolicy: 'no-referrer' }
  assert.deepEqual(requests, [
    { ...anonymous, url: origin + '/events', method: 'POST', body: { event: 'product_view', source: 'github' } },
    { ...anonymous, url: origin + '/offer', method: 'GET', body: undefined },
  ])
})
