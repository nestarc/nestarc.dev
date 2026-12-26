import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { packageCatalog, toolCatalog } from '../data/package-catalog.mjs'
import { consolePolicyPath } from '../.vitepress/console-policy-guard.mjs'
import { consoleLink } from '../.vitepress/theme/console-offer.mjs'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDir = path.join(rootDir, '.vitepress', 'dist')
const siteOrigin = 'https://nestarc.dev'
// Move this pin with both general privacy notices after Console publication.
// It never changes the archived v1 routes or enables an offer.
const publishedConsolePrivacyVersion = 'v1'
// Site revision dates, independent of the product's publication and effective dates.
const consolePrivacyRevisions = { v1: '2026-12-19' }

const forbiddenPublicRoutes = [
  {
    pattern: consolePolicyPath,
    reason: 'Outbox Console policies belong on console.nestarc.dev. Exclude local archives and previews',
  },
  {
    pattern: /^\/docs\/superpowers(?:\/|$)/,
    reason: 'internal implementation plans must not be published',
  },
  {
    pattern: /^\/api\/[^/]+\/(?:README|LICENSE|CHANGELOG)(?:\.html)?$/i,
    reason: 'generated package README, license, and changelog files are support inputs, not public reference pages',
  },
  {
    pattern: /^\/api\/[^/]+\/_media(?:\/|$)/,
    reason: 'generated API media sources must not be published as standalone pages',
  },
]

const failures = []

function fail(message) {
  failures.push(message)
}

function decodeHtml(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&apos;', "'")
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replace(/&#(\d+);/g, (_, codePoint) => String.fromCodePoint(Number(codePoint)))
    .replace(/&#x([\da-f]+);/gi, (_, codePoint) => String.fromCodePoint(Number.parseInt(codePoint, 16)))
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

async function walkFiles(directory) {
  const files = []
  const entries = await readdir(directory, { withFileTypes: true })

  for (const entry of entries) {
    const absolute = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...await walkFiles(absolute))
    } else if (entry.isFile()) {
      files.push(absolute)
    }
  }

  return files
}

function routeForHtml(relativeFile) {
  const posixFile = relativeFile.split(path.sep).join('/')
  if (posixFile === 'index.html') return '/'
  if (posixFile === '404.html') return '/404.html'
  if (posixFile.endsWith('/index.html')) {
    return `/${posixFile.slice(0, -'index.html'.length)}`
  }
  return `/${posixFile.slice(0, -'.html'.length)}`
}

function routeCandidates(pathname) {
  const decoded = safeDecode(pathname)
  const candidates = new Set([decoded])

  if (decoded.endsWith('/')) {
    candidates.add(`${decoded}index.html`)
  } else if (!path.posix.extname(decoded)) {
    candidates.add(`${decoded}.html`)
    candidates.add(`${decoded}/index.html`)
  }

  return [...candidates]
}

export function extractAttributes(html, attribute) {
  const values = []
  const expression = new RegExp(`(?:^|\\s)${attribute}\\s*=\\s*(["'])(.*?)\\1`, 'gis')
  for (const match of html.matchAll(expression)) {
    values.push(decodeHtml(match[2]))
  }
  return values
}

function extractTagAttributes(html, tagName) {
  return [...html.matchAll(new RegExp(`<${tagName}\\b[^>]*>`, 'gis'))]
    .map((match) => match[0])
}

function extractTitle(html) {
  const match = /<title>(.*?)<\/title>/is.exec(html)
  return match ? decodeHtml(match[1]).trim() : ''
}

function extractStructuredData(html) {
  return [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>(.*?)<\/script>/gis)]
    .map((match) => decodeHtml(match[1]).trim())
}

function tagsWithAttribute(html, tagName, attribute, expectedValue) {
  return extractTagAttributes(html, tagName).filter((tag) =>
    extractAttributes(tag, attribute).some((value) => value === expectedValue))
}

function alternateLanguages(markup) {
  return tagsWithAttribute(markup, '(?:xhtml:)?link', 'rel', 'alternate')
    .map(tag => [extractAttributes(tag, 'hreflang')[0], extractAttributes(tag, 'href')[0]].join(' '))
    .sort().join('\n')
}

export function extractSrcsetUrls(srcset) {
  return srcset
    .split(',')
    .map((candidate) => candidate.trim().split(/\s+/, 1)[0])
    .filter((candidate) => candidate && !candidate.startsWith('data:'))
}

export function outputPathForUrl(outputRoot, pathname) {
  const decoded = safeDecode(pathname)
  const absolute = path.resolve(outputRoot, `.${decoded.startsWith('/') ? decoded : `/${decoded}`}`)
  const relative = path.relative(outputRoot, absolute)
  if (relative.startsWith('..') || path.isAbsolute(relative)) return null
  return absolute
}

function robotsWildcardPattern(value) {
  const anchored = value.endsWith('$')
  const body = anchored ? value.slice(0, -1) : value
  const escaped = body
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replaceAll('*', '.*')
  return new RegExp(`^${escaped}${anchored ? '$' : ''}`)
}

export function wildcardRobotsDisallowRules(robots) {
  const groups = []
  let agents = []
  let disallows = []
  let hasDirectives = false

  const flush = () => {
    if (agents.length > 0) groups.push({ agents, disallows })
    agents = []
    disallows = []
    hasDirectives = false
  }

  for (const rawLine of robots.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim()
    if (!line) continue
    const separator = line.indexOf(':')
    if (separator === -1) continue
    const field = line.slice(0, separator).trim().toLowerCase()
    const value = line.slice(separator + 1).trim()

    if (field === 'user-agent') {
      if (hasDirectives) flush()
      agents.push(value.toLowerCase())
    } else if (agents.length > 0) {
      hasDirectives = true
      if (field === 'disallow' && value) disallows.push(value)
    }
  }
  flush()

  return groups
    .filter(({ agents: groupAgents }) => groupAgents.includes('*'))
    .flatMap(({ disallows: groupDisallows }) => groupDisallows)
}

export function robotsDisallowsPath(robots, pathname) {
  return wildcardRobotsDisallowRules(robots).some((rule) =>
    robotsWildcardPattern(rule).test(pathname))
}

export function validateSitemapLocation(rawLocation, expectedOrigin = siteOrigin) {
  const url = new URL(decodeHtml(rawLocation))
  if (url.origin !== expectedOrigin) {
    throw new Error(`unexpected origin ${url.origin}`)
  }
  if (url.search || url.hash) {
    throw new Error('query strings and fragments are not allowed')
  }
  return url.pathname
}

function normalizeVisibleText(value) {
  return decodeHtml(value
    .replace(/<!--.*?-->/gs, '')
    .replace(/<script\b[^>]*>.*?<\/script>/gis, ' ')
    .replace(/<style\b[^>]*>.*?<\/style>/gis, ' ')
    .replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

function extractElementHtml(html, openingMatch) {
  const [openingTag, tagName] = openingMatch
  const tagExpression = new RegExp(`<\\/?${tagName}\\b[^>]*>`, 'gis')
  tagExpression.lastIndex = openingMatch.index + openingTag.length
  let depth = 1

  for (let match = tagExpression.exec(html); match; match = tagExpression.exec(html)) {
    if (/^<\//.test(match[0])) {
      depth -= 1
    } else if (!/\/>$/.test(match[0])) {
      depth += 1
    }

    if (depth === 0) {
      return html.slice(openingMatch.index, tagExpression.lastIndex)
    }
  }

  return null
}

function extractParagraphTexts(html) {
  const texts = []
  for (const match of html.matchAll(/<p\b[^>]*>(.*?)<\/p>/gis)) {
    texts.push(normalizeVisibleText(match[1]))
  }
  return texts
}

function extractElementByClass(html, tagName, className) {
  const expression = new RegExp(
    `<(${tagName})\\b(?=[^>]*\\bclass\\s*=\\s*["'][^"']*\\b${className}\\b[^"']*["'])[^>]*>`,
    'i',
  )
  const match = expression.exec(html)
  return match ? extractElementHtml(html, match) : null
}

function canonicalRouteFromHref(rawHref, sourceRoute) {
  let target
  try {
    target = new URL(rawHref, `${siteOrigin}${sourceRoute}`)
  } catch {
    return null
  }
  if (target.origin !== siteOrigin) return null

  let pathname = safeDecode(target.pathname)
  if (pathname.endsWith('/index.html')) {
    pathname = pathname.slice(0, -'index.html'.length)
  } else if (pathname.endsWith('.html')) {
    pathname = pathname.slice(0, -'.html'.length)
  }
  return pathname
}

function extractEntryBody(html) {
  return extractElementByClass(html, 'main', 'product-page')
    ?? extractElementByClass(html, 'div', 'vp-doc')
}

function validateRequiredEntryLink({ routeToPage, pathname, target, scope }) {
  const page = pageForPath(routeToPage, pathname)
  if (!page) {
    fail(`${pathname}: missing page required for ${scope} entry-link contract`)
    return
  }

  const html = scope === 'sidebar'
    ? extractElementByClass(page.html, 'aside', 'VPSidebar')
    : extractEntryBody(page.html)
  if (!html) {
    fail(`${pathname}: missing ${scope} element for entry-link contract`)
    return
  }

  const exact = target.includes('?') || target.includes('#') || target.startsWith('https://')
  const hasTarget = extractAttributes(html, 'href').some((href) =>
    exact ? href === target : canonicalRouteFromHref(href, pathname) === target)
  if (!hasTarget) {
    fail(`${pathname}: ${scope} must link to ${target}`)
  }
}

function validateRequiredPageLink({ routeToPage, pathname, target, label }) {
  const page = pageForPath(routeToPage, pathname)
  if (!page) {
    fail(`${pathname}: missing page required for ${label}`)
    return
  }
  // A hreflang tag can point to a translation without providing a clickable link.
  const hasTarget = extractTagAttributes(page.html, 'a').some(tag =>
    extractAttributes(tag, 'href').some(href => canonicalRouteFromHref(href, pathname) === target))
  if (!hasTarget) fail(`${pathname}: ${label} must link to ${target}`)
}

function extractIds(html) {
  return new Set([
    ...extractAttributes(html, 'id'),
    ...extractAttributes(html, 'name'),
  ].map(safeDecode))
}

function extractCatalogEntries(html, kind, surface) {
  const entries = []
  const attribute = `data-catalog-${kind}`
  const expression = new RegExp(
    `<([a-z][\\w:-]*)\\b(?=[^>]*\\b${attribute}\\s*=)[^>]*>`,
    'gis',
  )

  for (const match of html.matchAll(expression)) {
    const openingTag = match[0]
    const tagSurface = extractAttributes(openingTag, 'data-catalog-surface')[0]
    if (tagSurface !== surface) continue

    const elementHtml = extractElementHtml(html, match)

    entries.push({
      slug: extractAttributes(openingTag, attribute)[0],
      version: extractAttributes(openingTag, 'data-version')[0],
      status: extractAttributes(openingTag, 'data-status')[0],
      html: elementHtml,
      hrefs: elementHtml ? extractAttributes(elementHtml, 'href') : [],
      paragraphTexts: elementHtml ? extractParagraphTexts(elementHtml) : [],
      visibleText: elementHtml ? normalizeVisibleText(elementHtml) : '',
    })
  }

  return entries
}

function pageForPath(routeToPage, pathname) {
  for (const candidate of routeCandidates(pathname)) {
    const route = candidate.endsWith('/index.html')
      ? routeForHtml(candidate.slice(1))
      : candidate
    const page = routeToPage.get(route)
    if (page) return page
  }
  return null
}

function validateCatalogSurface({
  routeToPage,
  pathname,
  surface,
  kind,
  items,
  statusField,
  expectedHrefs,
  expectedVisibleText,
  summaryLocale,
}) {
  const page = pageForPath(routeToPage, pathname)
  if (!page) {
    fail(`${pathname}: missing page required for catalog surface ${surface}`)
    return
  }

  const entries = extractCatalogEntries(page.html, kind, surface)
  const actualOrder = entries.map(({ slug }) => slug)
  const expectedOrder = items.map(({ slug }) => slug)
  if (actualOrder.join('\n') !== expectedOrder.join('\n')) {
    fail(
      `${pathname}: ${surface} order is [${actualOrder.join(', ')}], expected [${expectedOrder.join(', ')}]`,
    )
    return
  }

  for (const [index, item] of items.entries()) {
    const entry = entries[index]
    if (!entry.html) {
      fail(`${pathname}: ${surface} ${item.slug} has no matching closing element in SSR output`)
      continue
    }
    if (entry.version !== item.version) {
      fail(
        `${pathname}: ${surface} ${item.slug} renders version ${entry.version ?? '(missing)'}, expected ${item.version}`,
      )
    }
    if (entry.status !== item[statusField]) {
      fail(
        `${pathname}: ${surface} ${item.slug} renders status ${entry.status ?? '(missing)'}, expected ${item[statusField]}`,
      )
    }

    if (expectedHrefs) {
      const actual = [...new Set(entry.hrefs)].sort()
      const expected = [...new Set(expectedHrefs(item))].sort()
      if (actual.join('\n') !== expected.join('\n')) {
        fail(
          `${pathname}: ${surface} ${item.slug} renders hrefs [${actual.join(', ')}], expected [${expected.join(', ')}]`,
        )
      }
    }

    if (expectedVisibleText) {
      const expected = normalizeVisibleText(expectedVisibleText(item))
      if (entry.visibleText !== expected) {
        fail(
          `${pathname}: ${surface} ${item.slug} renders visible text ${JSON.stringify(entry.visibleText)}, expected ${JSON.stringify(expected)}`,
        )
      }
    }

    if (summaryLocale) {
      if (summaryLocale === 'ko' && entry.visibleText.includes('(영문)') !== entry.hrefs.includes(`/packages/${item.slug}/`)) {
        fail(`${pathname}: ${surface} ${item.slug} must mark English-only links with (영문)`)
      }
      const expectedSummary = normalizeVisibleText(item.homeSummary[summaryLocale])
      const rendersSummary = entry.paragraphTexts.some((paragraph) =>
        paragraph === expectedSummary || paragraph.startsWith(`${expectedSummary} `))
      if (!rendersSummary) {
        fail(
          `${pathname}: ${surface} ${item.slug} does not render the ${summaryLocale.toUpperCase()} catalog summary as visible paragraph text`,
        )
      }
    }
  }
}

function forbiddenReason(route) {
  return forbiddenPublicRoutes.find(({ pattern }) => pattern.test(route))?.reason
}

async function fileExists(absolutePath) {
  try {
    return (await stat(absolutePath)).isFile()
  } catch {
    return false
  }
}

export function validateConsolePrivacyLink(hrefs, prefix, version = publishedConsolePrivacyVersion) {
  if (!['v1', 'v2'].includes(version)) throw new Error('Unknown Console privacy version')
  const target = 'https://console.nestarc.dev' + prefix + '/products/outbox-console/legal/' + version + '/privacy/'
  const links = hrefs.filter(href => href.includes('/products/outbox-console/legal/') && href.includes('/privacy'))
  if (links.length !== 1 || links[0] !== target) {
    throw new Error(prefix + '/privacy must link to exactly one Console privacy notice at ' + target)
  }
}

export function validateConsolePrivacyPair(bodies, version = publishedConsolePrivacyVersion, revision = consolePrivacyRevisions[version]) {
  const date = new Date(revision + 'T00:00:00Z')
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== revision) {
    throw new Error('Missing or invalid site privacy revision for ' + version)
  }
  const notices = {
    '': 'Last updated ' + date.toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' }),
    '/ko': `최종 수정일 ${date.getUTCFullYear()}년 ${date.getUTCMonth() + 1}월 ${date.getUTCDate()}일`,
  }
  for (const [prefix, label] of Object.entries(notices)) {
    const html = bodies[prefix] ?? ''
    validateConsolePrivacyLink(extractAttributes(html, 'href'), prefix, version)
    const dates = [...html.matchAll(/<strong>((?:Last updated|최종 수정일)[^<]*)<\/strong>/g)]
    if (dates.length !== 1 || dates[0][1] !== label) {
      throw new Error(prefix + '/privacy must use the reviewed revision date for ' + version)
    }
  }
}

function validateProductNavigation(routeToPage) {
  try {
    validateConsolePrivacyPair({
      '': extractEntryBody(routeToPage.get('/privacy')?.html ?? ''),
      '/ko': extractEntryBody(routeToPage.get('/ko/privacy')?.html ?? ''),
    })
  } catch (error) {
    fail(error.message)
  }
  const consoleOrigin = new URL(process.env.VITE_CONSOLE_ORIGIN || 'https://console.nestarc.dev').origin
  const demo = consoleOrigin + '/demo/outbox-console/'

  for (const prefix of ['', '/ko']) {
    const products = prefix + '/products/'
    const product = prefix + '/products/outbox-console/'
    const lang = prefix ? 'ko' : 'en'
    const menu = extractElementByClass(routeToPage.get(products)?.html ?? '', 'nav', 'VPNavBarMenu')
    // Products is the active dropdown on the product listing page.
    const dropdown = extractElementByClass(menu ?? '', 'div', 'active')
    const links = extractAttributes(dropdown ?? '', 'href')
    if (links.length !== 2 || links[0] !== products || links[1] !== product) {
      fail(products + ': Products menu must contain only the product list and Outbox Console, in that order')
    }

    for (const target of [product, prefix + '/packages/', '/tools/mcp-guard/']) {
      validateRequiredEntryLink({ routeToPage, pathname: products, target, scope: 'Products' })
    }
    for (const oldRoute of [product + 'docs/', prefix + '/pricing/']) {
      if (routeToPage.has(oldRoute)) fail(oldRoute + ': migrated Console guide must redirect without a local copy')
    }
    for (const target of [
      consoleLink(consoleOrigin, prefix + '/docs/', 'direct', lang),
      consoleLink(consoleOrigin, prefix + '/pricing/', 'direct', lang),
      prefix + '/guide/retry-failed-outbox-events',
    ]) {
      validateRequiredEntryLink({ routeToPage, pathname: product, target, scope: 'Outbox Console' })
    }
    const landing = consoleLink(consoleOrigin, process.env.VITE_CONSOLE_LANDING_URL || '/', 'direct', lang)
    const buttons = extractElementByClass(routeToPage.get(product)?.html ?? '', 'div', 'product-buttons')
    if (landing && extractAttributes(buttons ?? '', 'href')[0] !== landing) {
      fail(`${product}: the first product button must link to ${landing}`)
    }
    for (const pathname of [products, product]) {
      const body = extractEntryBody(routeToPage.get(pathname)?.html ?? '')
      const hasDemo = extractAttributes(body ?? '', 'href').some(href => {
        if (!href.startsWith(demo + '?')) return false
        const params = new URL(href).searchParams
        return params.get('src')?.trim() && params.get('lang') === lang
      })
      if (!hasDemo) fail(`${pathname}: must link to ${demo} with src and lang=${lang}`)
    }
  }
}

async function main() {
  if (!await fileExists(path.join(distDir, 'index.html'))) {
    throw new Error('VitePress output is missing. Run `npm run docs:build` first.')
  }

  const allFiles = await walkFiles(distDir)
  const htmlFiles = allFiles.filter((file) => file.endsWith('.html')).sort()
  const routeToPage = new Map()
  const titleToRoutes = new Map()
  const descriptionToRoutes = new Map()
  const breadcrumbReferences = []

  for (const file of htmlFiles) {
    const relative = path.relative(distDir, file)
    const route = routeForHtml(relative)
    const html = await readFile(file, 'utf8')
    routeToPage.set(route, { file, html, ids: extractIds(html) })

    const reason = forbiddenReason(route)
    if (reason) fail(`${route}: ${reason}`)

    if (route !== '/404.html') {
      const prefix = route.startsWith('/ko/') ? '/ko' : ''
      const menu = extractElementByClass(html, 'nav', 'VPNavBarMenu')
      if (extractAttributes(menu ?? '', 'href')[0] !== prefix + '/packages/actions/') {
        fail(`${route}: expected Actions first in main navigation`)
      }
      for (const path of ['/packages/actions/', '/getting-started', '/guide/', '/blog/', '/support/']) {
        const links = tagsWithAttribute(menu ?? '', 'a', 'href', prefix + path)
        const direct = links.filter(tag => extractAttributes(tag, 'class').join(' ').split(/\s+/).includes('VPNavBarMenuLink'))
        if (direct.length !== 1 || (path === '/support/' && links.length !== 1)) {
          fail(`${route}: expected one top-level link to ${prefix + path} in main navigation`)
        }
      }

      const footer = extractElementByClass(html, 'footer', 'site-footer')
      const footerNav = footer && extractElementByClass(footer, 'nav', 'site-footer__links')
      const footerLinks = extractAttributes(footerNav ?? '', 'href')
      const expectedLinks = ['/support/', '/terms', '/privacy'].map(path => prefix + path)
      if (footerLinks.length !== expectedLinks.length || !expectedLinks.every(link => footerLinks.includes(link))) {
        fail(`${route}: missing or incorrect localized support or policy links in footer`)
      }

      const canonicalTags = tagsWithAttribute(html, 'link', 'rel', 'canonical')
      const expectedCanonical = new URL(route, siteOrigin).href
      const canonicalUrls = canonicalTags.flatMap((tag) => extractAttributes(tag, 'href'))
      if (canonicalUrls.length !== 1) {
        fail(`${route}: expected exactly one canonical link, found ${canonicalUrls.length}`)
      } else if (canonicalUrls[0] !== expectedCanonical) {
        fail(`${route}: canonical is ${canonicalUrls[0]}, expected ${expectedCanonical}`)
      }

      const title = extractTitle(html)
      const expectedOgTitle = title.replace(/ \| nestarc$/, '')
      const descriptionTags = tagsWithAttribute(html, 'meta', 'name', 'description')
      const descriptions = descriptionTags.flatMap((tag) => extractAttributes(tag, 'content'))
      const ogTitleTags = tagsWithAttribute(html, 'meta', 'property', 'og:title')
      const ogTitles = ogTitleTags.flatMap((tag) => extractAttributes(tag, 'content'))
      const ogDescriptionTags = tagsWithAttribute(html, 'meta', 'property', 'og:description')
      const ogDescriptions = ogDescriptionTags.flatMap((tag) => extractAttributes(tag, 'content'))
      const ogUrlTags = tagsWithAttribute(html, 'meta', 'property', 'og:url')
      const ogUrls = ogUrlTags.flatMap((tag) => extractAttributes(tag, 'content'))
      const ogImageTags = tagsWithAttribute(html, 'meta', 'property', 'og:image')
      const ogImages = ogImageTags.flatMap((tag) => extractAttributes(tag, 'content'))
      const structuredDataScripts = extractStructuredData(html)

      if (!title) fail(`${route}: document title is missing`)
      if (descriptions.length !== 1 || !descriptions[0]) {
        fail(`${route}: expected exactly one non-empty meta description`)
      }
      if (ogTitles.length !== 1 || ogTitles[0] !== expectedOgTitle) {
        fail(`${route}: og:title must match the page-specific document title`)
      }
      if (ogDescriptions.length !== 1 || ogDescriptions[0] !== descriptions[0]) {
        fail(`${route}: og:description must match the page meta description`)
      }
      if (ogUrls.length !== 1 || ogUrls[0] !== expectedCanonical) {
        fail(`${route}: og:url must equal the absolute canonical URL`)
      }
      if (ogImages.length !== 1 || !ogImages[0].startsWith(`${siteOrigin}/`)) {
        fail(`${route}: expected exactly one absolute same-origin og:image`)
      }
      const twitterImages = tagsWithAttribute(html, 'meta', 'name', 'twitter:image')
        .flatMap(tag => extractAttributes(tag, 'content'))
      if (twitterImages.length !== 1 || twitterImages[0] !== ogImages[0]) {
        fail(`${route}: Twitter and Open Graph must use the same image`)
      }

      if (structuredDataScripts.length !== 1) {
        fail(`${route}: expected exactly one JSON-LD object, found ${structuredDataScripts.length}`)
      } else {
        try {
          const structuredData = JSON.parse(structuredDataScripts[0])
          const routeTypes = new Map([
            ['/about', 'AboutPage'],
            ['/ko/about', 'AboutPage'],
            ['/faq', 'WebPage'],
            ['/ko/faq', 'WebPage'],
            ['/api/', 'CollectionPage'],
            ['/blog/', 'Blog'],
            ['/ko/blog/', 'Blog'],
            ['/community/', 'CollectionPage'],
            ['/guide/', 'CollectionPage'],
            ['/ko/guide/', 'CollectionPage'],
            ['/packages/', 'CollectionPage'],
            ['/products/', 'CollectionPage'],
            ['/ko/products/', 'CollectionPage'],
            ['/products/outbox-console/', 'SoftwareApplication'],
            ['/ko/products/outbox-console/', 'SoftwareApplication'],
            ['/support/', 'ContactPage'],
            ['/ko/support/', 'ContactPage'],
            ['/support/privacy', 'WebPage'],
            ['/ko/support/privacy', 'WebPage'],
            ['/terms', 'WebPage'],
            ['/ko/terms', 'WebPage'],
            ['/privacy', 'WebPage'],
            ['/ko/privacy', 'WebPage'],
            ['/tools/', 'CollectionPage'],
          ])
          const expectedType = route === '/' || route === '/ko/'
            ? 'WebSite'
            : routeTypes.get(route)
              ?? (/^\/(?:ko\/)?blog\/[^/]+$/.test(route)
                ? 'BlogPosting'
                : route.startsWith('/api/')
                  ? 'APIReference'
                  : /^\/packages\/[^/]+\/$/.test(route)
                    ? 'SoftwareSourceCode'
                    : route === '/tools/mcp-guard/'
                      ? 'SoftwareApplication'
                      : 'TechArticle')
          if (structuredData['@context'] !== 'https://schema.org') {
            fail(`${route}: JSON-LD must use the schema.org context`)
          }
          if (structuredData['@type'] !== expectedType) {
            fail(`${route}: JSON-LD type is ${structuredData['@type']}, expected ${expectedType}`)
          }
          if (structuredData.url !== expectedCanonical) {
            fail(`${route}: JSON-LD URL must equal the absolute canonical URL`)
          }
          if (structuredData.inLanguage !== (prefix ? 'ko' : 'en')) {
            fail(`${route}: JSON-LD language must match the page locale`)
          }
          const breadcrumbItems = structuredData.breadcrumb?.itemListElement
          if (route !== '/' && !breadcrumbItems?.length) {
            fail(`${route}: JSON-LD is missing breadcrumb hierarchy`)
          } else if (breadcrumbItems?.length) {
            const finalItem = breadcrumbItems.at(-1)
            if (finalItem.item !== expectedCanonical) {
              fail(`${route}: final breadcrumb URL must equal the absolute canonical URL`)
            }
            for (const [index, item] of breadcrumbItems.entries()) {
              if (item.position !== index + 1) {
                fail(`${route}: breadcrumb positions must be sequential`)
              }
              try {
                const target = new URL(item.item)
                if (target.origin !== siteOrigin || target.search || target.hash) {
                  fail(`${route}: breadcrumb URL must be a clean same-origin URL: ${item.item}`)
                } else {
                  breadcrumbReferences.push({ sourceRoute: route, targetPath: target.pathname })
                }
              } catch {
                fail(`${route}: breadcrumb item has an invalid URL: ${item.item}`)
              }
            }
          }
          if (expectedType === 'SoftwareSourceCode'
            && !/^https:\/\/github\.com\/nestarc\/[a-z0-9-]+$/.test(structuredData.codeRepository ?? '')) {
            fail(`${route}: SoftwareSourceCode JSON-LD is missing the package repository`)
          }
          if (expectedType === 'ContactPage') {
            const heading = route === '/ko/support/' ? '고객 지원' : 'Support'
            const headings = [...html.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/gis)]
            if (headings.length !== 1 || normalizeVisibleText(headings[0][1]) !== heading) {
              fail(`${route}: expected a single server-rendered h1 with text "${heading}"`)
            }
          }
          if (expectedType === 'BlogPosting') {
            for (const field of ['author', 'datePublished', 'dateModified', 'about', 'image', 'mainEntityOfPage']) {
              if (!structuredData[field]) fail(`${route}: BlogPosting JSON-LD is missing ${field}`)
            }
            const trust = extractElementByClass(html, 'div', 'article-trust')
            const compatibility = trust
              ? extractElementByClass(trust, 'details', 'article-trust__compatibility')
              : null
            const hasReviewedTime = trust
              && tagsWithAttribute(trust, 'time', 'datetime', structuredData.dateModified).length === 1
            if (!trust || !normalizeVisibleText(trust).includes(prefix ? '글쓴이 nestarc' : 'By nestarc')
              || !hasReviewedTime
              || !compatibility
              || !normalizeVisibleText(compatibility).startsWith(prefix ? '적용 버전' : 'Compatibility')
              || !normalizeVisibleText(compatibility).includes(structuredData.about)) {
              fail(`${route}: technical article must render author, semantic reviewed date, and compatibility scope`)
            }
          }
          const organization = structuredData.publisher
            ?? structuredData.author
            ?? structuredData.mainEntity
          if (organization?.['@type'] === 'Organization') {
            for (const field of ['@id', 'url', 'description', 'logo', 'sameAs']) {
              if (!organization[field]) fail(`${route}: Organization JSON-LD is missing ${field}`)
            }
          }
        } catch (error) {
          fail(`${route}: JSON-LD is invalid JSON: ${error instanceof Error ? error.message : error}`)
        }
      }

      if (title) {
        const routes = titleToRoutes.get(title) ?? []
        routes.push(route)
        titleToRoutes.set(title, routes)
      }
      if (descriptions[0]) {
        const routes = descriptionToRoutes.get(descriptions[0]) ?? []
        routes.push(route)
        descriptionToRoutes.set(descriptions[0], routes)
      }
    } else {
      const robotsTags = tagsWithAttribute(html, 'meta', 'name', 'robots')
        .flatMap((tag) => extractAttributes(tag, 'content'))
      if (!robotsTags.some((value) => /\bnoindex\b/i.test(value))) {
        fail('/404.html: missing robots noindex directive')
      }
      if (tagsWithAttribute(html, 'link', 'rel', 'canonical').length > 0) {
        fail('/404.html: error page must not emit a canonical URL')
      }
      if (extractStructuredData(html).length > 0) {
        fail('/404.html: error page must not emit JSON-LD')
      }
    }
  }

  for (const { sourceRoute, targetPath } of breadcrumbReferences) {
    if (!routeToPage.has(targetPath)) {
      fail(`${sourceRoute}: breadcrumb points to missing canonical route ${targetPath}`)
    }
  }

  for (const [title, routes] of titleToRoutes) {
    if (routes.length > 1) {
      fail(`duplicate title ${JSON.stringify(title)} on ${routes.join(', ')}`)
    }
  }
  for (const [description, routes] of descriptionToRoutes) {
    if (routes.length > 1) {
      fail(`duplicate description ${JSON.stringify(description)} on ${routes.join(', ')}`)
    }
  }

  const adoptionOrder = [...packageCatalog].sort((left, right) =>
    Number(right.slug === 'actions') - Number(left.slug === 'actions')
      || left.adoptionStage - right.adoptionStage)
  const packageGuideHref = ({ slug }) => [`/packages/${slug}/`]
  const packageApiHrefs = ({ slug, repository }) => [
    `/api/${slug}/`,
    ...(routeToPage.has(`/api/${slug}/modules`)
      ? [`/api/${slug}/modules`]
      : []),
    `/packages/${slug}/`,
    `https://github.com/nestarc/${repository}`,
  ]
  const packageRepositoryHref = ({ repository }) => [
    `https://github.com/nestarc/${repository}`,
  ]
  const toolDocsHref = ({ slug }) => [`/tools/${slug}/`]
  const toolApiHrefs = ({ slug, repository }) => [
    `/tools/${slug}/`,
    `https://github.com/nestarc/${repository}`,
  ]
  const toolRepositoryHref = ({ repository }) => [
    `https://github.com/nestarc/${repository}`,
  ]
  const packagesForSlugs = (slugs) => slugs.map((slug) => {
    const item = packageCatalog.find((pkg) => pkg.slug === slug)
    if (!item) throw new Error(`Unknown package catalog slug in site contract: ${slug}`)
    return item
  })
  const prismaPackages = packagesForSlugs([
    'api-keys',
    'rbac',
    'outbox',
    'inbox',
    'webhook',
    'data-subject',
    'tenancy',
    'soft-delete',
    'audit-log',
    'feature-flag',
    'pagination',
  ])
  // The async workflow pins a compatible package tuple instead of mirroring
  // standalone latest releases, so it is not a catalog-backed version surface.
  const catalogSurfaces = [
    {
      pathname: '/',
      surface: 'home-packages',
      kind: 'package',
      items: packageCatalog,
      statusField: 'supportStatus',
      expectedHrefs: packageGuideHref,
      summaryLocale: 'en',
    },
    {
      pathname: '/ko/',
      surface: 'home-packages',
      kind: 'package',
      items: packageCatalog,
      statusField: 'supportStatus',
      expectedHrefs: ({ slug }) => {
        const translated = `/ko/packages/${slug}/`
        return routeToPage.has(translated) ? [translated] : packageGuideHref({ slug })
      },
      summaryLocale: 'ko',
    },
    {
      pathname: '/packages/',
      surface: 'adoption-table',
      kind: 'package',
      items: adoptionOrder,
      statusField: 'supportStatus',
      expectedHrefs: packageGuideHref,
    },
    {
      pathname: '/packages/',
      surface: 'package-matrix',
      kind: 'package',
      items: packageCatalog,
      statusField: 'supportStatus',
      expectedHrefs: packageGuideHref,
    },
    {
      pathname: '/api/',
      surface: 'api-table',
      kind: 'package',
      items: packageCatalog,
      statusField: 'apiStatus',
      expectedHrefs: packageApiHrefs,
    },
    {
      pathname: '/community/',
      surface: 'repository-table',
      kind: 'package',
      items: packageCatalog,
      statusField: 'supportStatus',
      expectedHrefs: packageRepositoryHref,
    },
    {
      pathname: '/guide/adoption-roadmap',
      surface: 'adoption-table',
      kind: 'package',
      items: adoptionOrder,
      statusField: 'supportStatus',
      expectedHrefs: packageGuideHref,
    },
    {
      pathname: '/guide/adoption-roadmap',
      surface: 'adoption-stage-packages',
      kind: 'package',
      items: adoptionOrder,
      statusField: 'supportStatus',
      expectedHrefs: packageGuideHref,
    },
    {
      pathname: '/guide/adoption-roadmap',
      surface: 'adoption-package-table',
      kind: 'package',
      items: adoptionOrder,
      statusField: 'supportStatus',
    },
    {
      pathname: '/guide/prisma-7',
      surface: 'prisma-compatibility',
      kind: 'package',
      items: prismaPackages,
      statusField: 'supportStatus',
      expectedHrefs: packageGuideHref,
    },
    {
      pathname: '/',
      surface: 'home-tools',
      kind: 'tool',
      items: toolCatalog,
      statusField: 'supportStatus',
      expectedHrefs: ({ slug }) => [`/tools/${slug}/`],
      summaryLocale: 'en',
    },
    {
      pathname: '/ko/',
      surface: 'home-tools',
      kind: 'tool',
      items: toolCatalog,
      statusField: 'supportStatus',
      expectedHrefs: ({ slug }) => [`/tools/${slug}/`],
      summaryLocale: 'ko',
    },
    {
      pathname: '/packages/',
      surface: 'tool-table',
      kind: 'tool',
      items: toolCatalog,
      statusField: 'supportStatus',
      expectedHrefs: toolDocsHref,
    },
    {
      pathname: '/api/',
      surface: 'tool-table',
      kind: 'tool',
      items: toolCatalog,
      statusField: 'supportStatus',
      expectedHrefs: toolApiHrefs,
    },
    {
      pathname: '/tools/',
      surface: 'tool-table',
      kind: 'tool',
      items: toolCatalog,
      statusField: 'supportStatus',
      expectedHrefs: toolDocsHref,
    },
    {
      pathname: '/community/',
      surface: 'repository-tool-table',
      kind: 'tool',
      items: toolCatalog,
      statusField: 'supportStatus',
      expectedHrefs: toolRepositoryHref,
    },
  ]

  for (const slug of [
    'soft-delete',
    'rbac',
    'api-keys',
    'webhook',
    'outbox',
    'inbox',
    'jobs',
    'data-subject',
    'actions',
    'rag',
  ]) {
    catalogSurfaces.push({
      pathname: `/packages/${slug}/`,
      surface: 'package-version',
      kind: 'package',
      items: packagesForSlugs([slug]),
      statusField: 'supportStatus',
      expectedVisibleText: (item) => item.version,
    })
  }

  validateProductNavigation(routeToPage)

  if (!routeToPage.get('/getting-started')?.html.includes('<!--email_off-->@nestarc/tenancy@')) {
    fail('/getting-started: the versioned tenancy install command needs a Cloudflare email protection exception')
  }

  for (const contract of catalogSurfaces) {
    validateCatalogSurface({ routeToPage, ...contract })
  }

  const introPages = ['/about', '/faq', '/getting-started']
  const guidePages = ['/guide/', '/guide/adoption-roadmap']
  const blogPost = '/blog/nestjs-ai-agent-human-approval'
  const roleChangeLab = '/guide/actions-role-change'
  for (const prefix of ['', '/ko']) {
    const lab = prefix + roleChangeLab
    const entries = ['/getting-started', ...guidePages, blogPost, '/packages/actions/']
    if (!prefix) entries.push('/packages/actions/installation', '/packages/actions/approval')
    for (const page of entries) {
      validateRequiredEntryLink({ routeToPage, pathname: prefix + page, target: lab, scope: 'Role change lab' })
    }
    for (const page of ['/guide/', '/packages/actions/']) {
      validateRequiredEntryLink({ routeToPage, pathname: prefix + page, target: lab, scope: 'sidebar' })
    }
    for (const target of ['/getting-started#saas-api', '/packages/', '/packages/actions/']) {
      validateRequiredEntryLink({ routeToPage, pathname: lab, target: prefix + target, scope: 'Role change lab' })
    }
    for (const page of introPages) {
      const tutorial = page === '/getting-started' ? '/packages/tenancy/' : '/getting-started#saas-api'
      for (const target of ['/packages/actions/', '/packages/', tutorial]) {
        validateRequiredEntryLink({
          routeToPage, pathname: prefix + page, target: prefix + target, scope: 'Actions and SaaS',
        })
      }
    }
    for (const page of [...guidePages, '/blog/']) {
      const pathname = prefix + page
      const actions = prefix + '/packages/actions/'
      const read = prefix ? actions + '#first-read' : actions + 'installation#first-read'
      const approval = prefix ? actions + '#approved-writes' : actions + 'approval'
      for (const target of [actions, read, approval, prefix + '/getting-started#saas-api', prefix + '/packages/']) {
        validateRequiredEntryLink({ routeToPage, pathname, target, scope: 'Actions and SaaS guides' })
      }
    }
    validateRequiredEntryLink({
      routeToPage, pathname: prefix + '/guide/', target: prefix + '/guide/adoption-roadmap', scope: 'Adoption roadmap',
    })
    for (const page of ['/blog/', '/packages/actions/']) {
      validateRequiredEntryLink({
        routeToPage, pathname: prefix + page, target: prefix + blogPost, scope: 'Actions walkthrough',
      })
    }
  }

  for (const contract of [
    ...['', '/ko'].flatMap(prefix =>
      ['/products/', '/products/outbox-console/']
        .map(pathname => ({
          pathname: prefix + pathname,
          target: prefix + '/support/?product=outbox-console',
          scope: 'Outbox Console support',
        }))),
    { pathname: '/guide/', target: '/guide/async-delivery-workflow', scope: 'landing' },
    { pathname: '/blog/nestjs-ai-agent-human-approval', target: '/packages/actions/installation', scope: 'Actions first read' },
    { pathname: '/blog/nestjs-ai-agent-human-approval', target: '/packages/actions/approval', scope: 'Actions approval setup' },
    ...['/guide/async-delivery-workflow', '/packages/outbox/installation', '/packages/outbox/retry-backoff', '/blog/http-202-is-not-delivery-nestjs']
      .map(pathname => ({ pathname, target: '/guide/retry-failed-outbox-events', scope: 'Outbox recovery' })),
    { pathname: '/guide/adoption-roadmap', target: '/guide/async-delivery-workflow', scope: 'adoption' },
    { pathname: '/community/', target: '/guide/async-delivery-workflow', scope: 'roadmap' },
    { pathname: '/guide/async-delivery-workflow', target: '/guide/async-delivery-workflow', scope: 'sidebar' },
  ]) {
    validateRequiredEntryLink({ routeToPage, ...contract })
  }

  for (const contract of [
    ...[...introPages, ...guidePages, roleChangeLab, '/blog/', blogPost, '/packages/actions/', '/packages/audit-log/', '/products/', '/products/outbox-console/', '/support/', '/support/privacy', '/terms', '/privacy', '/guide/retry-failed-outbox-events']
      .flatMap(pathname => [
        { pathname, target: '/ko' + pathname, label: 'Korean locale switch' },
        { pathname: '/ko' + pathname, target: pathname, label: 'English locale switch' },
      ]),
    { pathname: '/packages/', target: '/ko/packages/', label: 'Korean packages locale switch' },
    { pathname: '/ko/packages/', target: '/packages/', label: 'English packages locale switch' },
    { pathname: '/packages/feature-flag/', target: '/ko/packages/feature-flag/', label: 'Korean feature-flag locale switch' },
    { pathname: '/ko/packages/feature-flag/', target: '/packages/feature-flag/', label: 'English feature-flag locale switch' },
    { pathname: '/packages/pagination/', target: '/ko/packages/pagination/', label: 'Korean pagination locale switch' },
    { pathname: '/ko/packages/pagination/', target: '/packages/pagination/', label: 'English pagination locale switch' },
    { pathname: '/packages/idempotency/', target: '/ko/packages/idempotency/', label: 'Korean idempotency locale switch' },
    { pathname: '/ko/packages/idempotency/', target: '/packages/idempotency/', label: 'English idempotency locale switch' },
    { pathname: '/packages/outbox/', target: '/ko/packages/outbox/', label: 'Korean outbox locale switch' },
    { pathname: '/ko/packages/outbox/', target: '/packages/outbox/', label: 'English outbox locale switch' },
    { pathname: '/packages/inbox/', target: '/ko/packages/inbox/', label: 'Korean inbox locale switch' },
    { pathname: '/ko/packages/inbox/', target: '/packages/inbox/', label: 'English inbox locale switch' },
    { pathname: '/packages/rag/', target: '/ko/packages/rag/', label: 'Korean RAG locale switch' },
    { pathname: '/ko/packages/rag/', target: '/packages/rag/', label: 'English RAG locale switch' },
    { pathname: '/packages/outbox/', target: '/packages/inbox/', label: 'outbox consumer inbox discovery' },
    { pathname: '/packages/idempotency/', target: '/packages/inbox/', label: 'HTTP replay durable inbox discovery' },
    { pathname: '/packages/webhook/', target: '/packages/inbox/', label: 'webhook receiver inbox discovery' },
    { pathname: '/api/inbox/', target: '/packages/inbox/installation', label: 'inbox API installation guide' },
    { pathname: '/packages/webhook/', target: '/ko/packages/webhook/', label: 'Korean webhook locale switch' },
    { pathname: '/ko/packages/webhook/', target: '/packages/webhook/', label: 'English webhook locale switch' },
    { pathname: '/packages/webhook/', target: '/packages/webhook/agent-guide', label: 'webhook agent guide' },
    { pathname: '/packages/tenancy/', target: '/ko/packages/tenancy/', label: 'Korean tenancy locale switch' },
    { pathname: '/ko/packages/tenancy/', target: '/packages/tenancy/', label: 'English tenancy locale switch' },
    { pathname: '/packages/soft-delete/', target: '/ko/', label: 'fallback Korean locale switch' },
    { pathname: '/packages/soft-delete/', target: '/blog/prisma-soft-delete-done-right', label: 'soft-delete explanatory article' },
    { pathname: '/packages/audit-log/', target: '/blog/nestjs-audit-log-without-refactoring', label: 'audit-log explanatory article' },
    { pathname: '/guide/audit-trail', target: '/blog/nestjs-audit-log-without-refactoring', label: 'audit guide explanatory article' },
    { pathname: '/packages/rbac/', target: '/blog/nestjs-rbac-breaks-multi-tenant-apps', label: 'RBAC explanatory article' },
    { pathname: '/guide/rbac-access-control', target: '/blog/nestjs-rbac-breaks-multi-tenant-apps', label: 'RBAC guide explanatory article' },
    { pathname: '/guide/async-delivery-workflow', target: '/packages/webhook/', label: 'outbound webhook package landing' },
    { pathname: '/packages/', target: '/changelog', label: 'package changelog' },
    { pathname: '/packages/', target: '/blog/build-vs-buy-saas-backend-modules', label: 'package build-vs-buy article' },
    { pathname: '/guide/adoption-roadmap', target: '/blog/build-vs-buy-saas-backend-modules', label: 'adoption build-vs-buy article' },
    { pathname: '/guide/', target: '/guide/rbac-access-control', label: 'RBAC guide discovery' },
    { pathname: '/packages/safe-response/', target: '/blog/nestjs-api-response-format-you-wont-regret', label: 'safe-response explanatory article' },
    { pathname: '/packages/feature-flag/', target: '/blog/nestjs-feature-flags-without-external-services', label: 'feature-flag explanatory article' },
    { pathname: '/packages/tenancy/', target: '/guide/multi-tenant-saas', label: 'tenancy implementation guide' },
    { pathname: '/packages/tenancy/', target: '/blog/rls-vs-application-level-tenancy', label: 'tenancy comparison article' },
    { pathname: '/packages/pagination/offset-vs-cursor', target: '/blog/cursor-vs-offset-pagination-prisma', label: 'pagination comparison article' },
    { pathname: '/guide/pagination-quick-start', target: '/blog/cursor-vs-offset-pagination-prisma', label: 'pagination guide comparison article' },
    { pathname: '/blog/nestjs-multi-tenancy-pitfalls', target: '/guide/multi-tenant-saas', label: 'multi-tenancy implementation guide' },
  ]) {
    validateRequiredPageLink({ routeToPage, ...contract })
  }

  const llms = await readFile(path.join(distDir, 'llms.txt'), 'utf8')
  for (const href of new Set(llms.match(/https:\/\/nestarc\.dev\/[^\s()<>`]+/g))) {
    const { pathname, hash } = new URL(href)
    const target = routeToPage.get(pathname)
    if (!target && !hash) {
      const asset = outputPathForUrl(distDir, pathname)
      if (asset && await fileExists(asset)) continue
    }
    if (!target || (hash && !target.ids.has(safeDecode(hash.slice(1))))) {
      fail(`/llms.txt: missing document or anchor ${href}`)
    }
  }

  for (const [sourceRoute, page] of routeToPage) {
    for (const rawHref of extractAttributes(page.html, 'href')) {
      if (!rawHref || rawHref.startsWith('//')) continue

      let target
      try {
        target = new URL(rawHref, `${siteOrigin}${sourceRoute}`)
      } catch {
        fail(`${sourceRoute}: invalid href ${JSON.stringify(rawHref)}`)
        continue
      }

      if (target.origin !== siteOrigin) continue

      const targetPath = safeDecode(target.pathname)
      if (target.searchParams.has('src') && /^\/(?:ko\/)?(?:products|pricing)\//.test(targetPath)) {
        fail(`${sourceRoute}: ${rawHref} uses a tracking parameter on an internal product link`)
      }
      if (targetPath.endsWith('.html')) {
        fail(`${sourceRoute}: ${rawHref} uses a noncanonical .html internal URL`)
      }
      const candidates = routeCandidates(targetPath)
      let targetPage

      for (const candidate of candidates) {
        const route = candidate.endsWith('/index.html')
          ? routeForHtml(candidate.slice(1))
          : candidate
        if (routeToPage.has(route)) {
          targetPage = routeToPage.get(route)
          break
        }
      }

      if (!targetPage) {
        const assetPath = outputPathForUrl(distDir, targetPath)
        if (!assetPath) {
          fail(`${sourceRoute}: ${rawHref} escapes the build output directory`)
        } else if (!await fileExists(assetPath)) {
          fail(`${sourceRoute}: ${rawHref} points to missing output ${targetPath}`)
        }
        continue
      }

      if (target.hash) {
        const fragment = safeDecode(target.hash.slice(1))
        if (fragment && !targetPage.ids.has(fragment)) {
          fail(`${sourceRoute}: ${rawHref} points to missing anchor #${fragment}`)
        }
      }
    }

    const assetReferences = [
      ...tagsWithAttribute(page.html, 'meta', 'property', 'og:image').flatMap(tag => extractAttributes(tag, 'content')),
      ...extractAttributes(page.html, 'src'),
      ...extractAttributes(page.html, 'poster'),
      ...extractAttributes(page.html, 'srcset').flatMap(extractSrcsetUrls),
    ]
    for (const rawReference of assetReferences) {
      if (!rawReference || rawReference.startsWith('//')) continue

      let target
      try {
        target = new URL(rawReference, `${siteOrigin}${sourceRoute}`)
      } catch {
        fail(`${sourceRoute}: invalid rendered asset URL ${JSON.stringify(rawReference)}`)
        continue
      }
      if (target.origin !== siteOrigin) continue

      const targetPath = safeDecode(target.pathname)
      const assetPath = outputPathForUrl(distDir, targetPath)
      if (!assetPath) {
        fail(`${sourceRoute}: ${rawReference} escapes the build output directory`)
      } else if (!await fileExists(assetPath)) {
        fail(`${sourceRoute}: ${rawReference} points to missing rendered asset ${targetPath}`)
      }
    }
  }

  const sitemapPath = path.join(distDir, 'sitemap.xml')
  if (!await fileExists(sitemapPath)) {
    fail('/sitemap.xml: missing from build output')
  } else {
    const sitemap = await readFile(sitemapPath, 'utf8')
    const sitemapRoutes = new Set()

    for (const match of sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
      const entry = match[1]
      const location = entry.match(/<loc>(.*?)<\/loc>/)?.[1]
      if (!location) {
        fail('/sitemap.xml: URL entry is missing loc')
        continue
      }
      const lastmod = entry.match(/<lastmod>(.*?)<\/lastmod>/)?.[1]
      if (!lastmod || !/^\d{4}-\d{2}-\d{2}$/.test(lastmod)) {
        fail(`/sitemap.xml: ${decodeHtml(location)} is missing a date-only lastmod`)
      }
      let route
      try {
        route = validateSitemapLocation(location)
      } catch (error) {
        fail(`/sitemap.xml: invalid location ${JSON.stringify(decodeHtml(location))}: ${error instanceof Error ? error.message : error}`)
        continue
      }
      sitemapRoutes.add(route)
      if (route.endsWith('.html')) {
        fail(`sitemap includes noncanonical .html URL ${route}`)
      }
      const reason = forbiddenReason(route)
      if (reason) fail(`sitemap includes ${route}: ${reason}`)

      const candidates = routeCandidates(route)
      const published = candidates.some((candidate) => {
        const normalized = candidate.endsWith('/index.html')
          ? routeForHtml(candidate.slice(1))
          : candidate
        return routeToPage.has(normalized)
      })
      if (!published) fail(`sitemap includes missing page ${route}`)

      const page = routeToPage.get(route)
      if (page && lastmod) {
        if (alternateLanguages(entry) !== alternateLanguages(page.html)) {
          fail(`${route}: hreflang translations in the sitemap and page head must agree`)
        }
        const [structuredDataScript] = extractStructuredData(page.html)
        try {
          const structuredData = JSON.parse(structuredDataScript)
          if (structuredData['@type'] === 'BlogPosting' && structuredData.dateModified !== lastmod) {
            fail(`${route}: sitemap lastmod ${lastmod} must match BlogPosting dateModified ${structuredData.dateModified}`)
          }
        } catch (error) {
          fail(`${route}: cannot compare sitemap lastmod with JSON-LD: ${error instanceof Error ? error.message : error}`)
        }
      }
    }

    for (const route of routeToPage.keys()) {
      if (route === '/404.html') continue
      if (!sitemapRoutes.has(route)) {
        fail(`${route}: public HTML page is missing from sitemap`)
      }
    }
  }

  const robotsPath = path.join(distDir, 'robots.txt')
  if (!await fileExists(robotsPath)) {
    fail('/robots.txt: missing from build output')
  } else {
    const robots = await readFile(robotsPath, 'utf8')
    if (robotsDisallowsPath(robots, '/api/') || robotsDisallowsPath(robots, '/api/index.html')) {
      fail('/robots.txt: public API reference conflicts with a Disallow rule')
    }
    if (!robots.includes('Sitemap: https://nestarc.dev/sitemap.xml')) {
      fail('/robots.txt: canonical sitemap declaration is missing')
    }
  }

  if (failures.length > 0) {
    const uniqueFailures = [...new Set(failures)].sort()
    console.error(`Site validation failed with ${uniqueFailures.length} issue(s):`)
    for (const failure of uniqueFailures) {
      console.error(`- ${failure}`)
    }
    process.exitCode = 1
    return
  }

  const publicPages = [...routeToPage.keys()].filter((route) => route !== '/404.html').length
  console.log(`Site validation passed: ${publicPages} public pages, ${htmlFiles.length} HTML files checked.`)
}

const scriptPath = fileURLToPath(import.meta.url)
if (process.argv[1] && path.resolve(process.argv[1]) === scriptPath) {
  await main()
}
