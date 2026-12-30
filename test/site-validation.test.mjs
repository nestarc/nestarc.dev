import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import MarkdownIt from 'markdown-it'
import {
  extractAttributes,
  extractSrcsetUrls,
  outputPathForUrl,
  robotsDisallowsPath,
  validatePrivacyPair,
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

test('product catalog and support metadata remain localized', () => {
  for (const prefix of ['', 'ko/']) {
    const data = path => structuredDataForPage({
      relativePath: prefix + path + '/index.md', title: 'Example', description: 'Example description',
    })
    assert.equal(data('products')['@type'], 'CollectionPage')
    assert.equal(data('products').url, 'https://nestarc.dev/' + prefix + 'products/')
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
  }
})

test('retired commercial redirects and local product files are absent, with OSS docs retained', async () => {
  const rules = await redirectRules()
  for (const [from, to] of rules) {
    assert.doesNotMatch(from, /outbox-console|\/pricing\/?$/i)
    assert.match(to, /^\/(?!\/)/)
    assert.doesNotMatch(to, /outbox-console/i)
  }
  for (const prefix of ['', 'ko/']) {
    for (const route of ['products/outbox-console', 'pricing']) {
      assert.equal(existsSync(path.join(rootDir, prefix, route, 'index.md')), false)
      assert.equal(existsSync(path.join(rootDir, prefix, route + '.md')), false)
    }
    assert.ok(existsSync(path.join(rootDir, prefix, 'packages/outbox/index.md')))
  }
})

test('both privacy notices use the reviewed revision date', async () => {
  const md = new MarkdownIt()
  const read = async prefix => md.render(await readFile(path.join(rootDir, prefix, 'privacy.md'), 'utf8'))
  const notices = { '': await read(''), '/ko': await read('ko') }
  validatePrivacyPair(notices)
  for (const prefix of ['', '/ko']) {
    for (const html of ['', notices[prefix].replace('2026', '2025'), notices[prefix] + '<strong>Last updated today</strong>']) {
      assert.throws(() => validatePrivacyPair({ ...notices, [prefix]: html }), /privacy/)
    }
  }
  assert.throws(() => validatePrivacyPair(notices, '2027-02-29'), /revision/)
  assert.throws(() => validatePrivacyPair(notices, '2026-12-19'), /privacy/)
})
