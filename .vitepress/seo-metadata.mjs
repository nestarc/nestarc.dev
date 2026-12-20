import { packageCatalog, toolCatalog } from '../data/package-catalog.mjs'
import { apiPageFor } from './api-page.mjs'
import { translatedRoutes } from './translated-routes.mjs'

const siteOrigin = 'https://nestarc.dev'
const organizationId = `${siteOrigin}/#organization`
const organizationLogo = `${siteOrigin}/organization-logo.svg`

export const siteDescriptions = {
  en: 'Nestarc builds @nestarc/actions for safe execution of AI agent actions in NestJS and independent open-source packages for multi-tenant SaaS backends.',
  ko: 'Nestarc는 NestJS에서 AI 에이전트 작업을 안전하게 실행하는 @nestarc/actions와 멀티테넌트 SaaS에 독립적으로 도입할 수 있는 오픈소스 패키지를 만듭니다.',
}

const shareImages = {
  en: {
    url: `${siteOrigin}/og-default.png`,
    alt: 'Nestarc — Safe execution for AI agent actions in NestJS with @nestarc/actions and open-source SaaS packages.',
  },
  ko: {
    url: `${siteOrigin}/og-default-ko.png`,
    alt: 'Nestarc — NestJS에서 AI 에이전트 작업을 안전하게 실행하는 @nestarc/actions와 오픈소스 SaaS 패키지',
  },
}

const collectionPageTypes = new Map([
  ['api/index.md', 'CollectionPage'],
  ['blog/index.md', 'Blog'],
  ['ko/blog/index.md', 'Blog'],
  ['community/index.md', 'CollectionPage'],
  ['guide/index.md', 'CollectionPage'],
  ['ko/guide/index.md', 'CollectionPage'],
  ['packages/index.md', 'CollectionPage'],
  ['products/index.md', 'CollectionPage'],
  ['ko/products/index.md', 'CollectionPage'],
  ['tools/index.md', 'CollectionPage'],
])

const packageLandingTitles = {
  actions: 'Human Approval for AI Agent Actions in NestJS',
  'api-keys': 'Secure NestJS API Keys with @nestarc/api-keys',
  'audit-log': 'NestJS Audit Logging with Prisma and @nestarc/audit-log',
  'data-subject': 'NestJS GDPR and CCPA Workflows with @nestarc/data-subject',
  'feature-flag': 'NestJS Feature Flags and Rollouts with @nestarc/feature-flag',
  idempotency: 'NestJS Idempotency with Redis and PostgreSQL',
  inbox: 'NestJS Transactional Inbox with Prisma and PostgreSQL',
  jobs: 'Tenant-Aware Background Jobs for NestJS',
  outbox: 'NestJS Transactional Outbox with Prisma',
  pagination: 'NestJS Prisma Pagination with @nestarc/pagination',
  rag: 'Multi-Tenant RAG for NestJS with PostgreSQL and pgvector',
  rbac: 'Tenant-Aware NestJS RBAC with @nestarc/rbac',
  'safe-response': 'Standardized NestJS API Responses with @nestarc/safe-response',
  'soft-delete': 'Prisma Soft Delete for NestJS with @nestarc/soft-delete',
  tenancy: 'NestJS Multi-Tenancy with PostgreSQL RLS and Prisma',
  webhook: 'NestJS Outbound Webhooks with @nestarc/webhook',
}

function humanizePathSegment(value) {
  return value
    .replace(/\.md$/i, '')
    .split('/')
    .filter(Boolean)
    .map((segment) => segment
      .split('-')
      .map((word) => word ? `${word[0].toUpperCase()}${word.slice(1)}` : word)
      .join(' '))
    .join(' / ')
}

export function canonicalPathForPage(relativePath) {
  const cleanPath = relativePath
    .replaceAll('\\', '/')
    .replace(/\.md$/i, '')

  if (cleanPath === 'index') return '/'
  if (cleanPath.endsWith('/index')) {
    return `/${cleanPath.slice(0, -'index'.length)}`
  }
  return `/${cleanPath}`
}

export function metadataForPage(pageData) {
  const relativePath = pageData.relativePath.replaceAll('\\', '/')
  const canonicalPath = canonicalPathForPage(relativePath)
  const packageMatch = relativePath.match(/^packages\/([^/]+)\/(.+)\.md$/)
  const apiPage = apiPageFor(relativePath)

  let title = pageData.title
  let description = pageData.description

  if (relativePath === 'index.md') {
    title = 'Safe Execution for AI Agent Actions in NestJS'
  } else if (relativePath === 'ko/index.md') {
    title = 'NestJS에서 AI 에이전트 작업을 안전하게 실행하기'
  } else if (relativePath === 'api/index.md') {
    title = 'NestJS API Reference for Agent Actions and SaaS Packages'
    description = 'Explore the TypeScript API for @nestarc/actions, including approval and PostgreSQL storage, and find references for each NestJS SaaS package.'
  } else if (packageMatch) {
    const [, slug, page] = packageMatch
    if (page === 'index') {
      title = packageLandingTitles[slug]
        ?? `NestJS ${humanizePathSegment(slug)} with @nestarc/${slug}`
    } else {
      title = `${pageData.title} - @nestarc/${slug}`
    }
  } else if (apiPage) {
    title = apiPage.title
    description = apiPage.description
  }

  return {
    title,
    description: description || siteDescriptions[relativePath.startsWith('ko/') ? 'ko' : 'en'],
    canonicalPath,
    canonicalUrl: new URL(canonicalPath, siteOrigin).href,
  }
}

export function organization(lang = 'en') {
  return {
    '@type': 'Organization',
    '@id': organizationId,
    name: 'nestarc',
    url: `${siteOrigin}/`,
    description: siteDescriptions[lang],
    logo: {
      '@type': 'ImageObject',
      url: organizationLogo,
      width: 512,
      height: 512,
    },
    sameAs: [
      'https://github.com/nestarc',
      'https://www.npmjs.com/org/nestarc',
    ],
  }
}

function isoDate(value) {
  if (!value) return undefined
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString().slice(0, 10)
}

export function editorialLastUpdatedForPage(pageData) {
  const relativePath = pageData.relativePath.replaceAll('\\', '/')
  if (!isBlogArticle(relativePath)) return undefined

  const date = new Date(pageData.frontmatter.reviewed)
  return Number.isNaN(date.getTime()) ? undefined : date.getTime()
}

function isBlogArticle(relativePath) {
  return /^(?:ko\/)?blog\/(?!index\.md$)[^/]+\.md$/.test(relativePath)
}

export function structuredDataForPage(pageData) {
  const relativePath = pageData.relativePath.replaceAll('\\', '/')
  const canonicalPath = canonicalPathForPage(relativePath)
  const url = new URL(canonicalPath, siteOrigin).href
  const lang = relativePath.startsWith('ko/') ? 'ko' : 'en'
  const nestarc = organization(lang)
  const common = {
    '@context': 'https://schema.org',
    name: pageData.title,
    description: pageData.description,
    inLanguage: lang,
    url,
    breadcrumb: breadcrumbForPage(relativePath, pageData.title),
  }

  if (relativePath === 'index.md' || relativePath === 'ko/index.md') {
    return {
      ...common,
      '@type': 'WebSite',
      name: 'nestarc',
      alternateName: 'nestarc.dev',
      publisher: nestarc,
    }
  }

  const collectionType = collectionPageTypes.get(relativePath)
  if (collectionType) {
    return {
      ...common,
      '@type': collectionType,
      publisher: nestarc,
    }
  }

  if (isBlogArticle(relativePath)) {
    return {
      ...common,
      '@type': 'BlogPosting',
      headline: pageData.title,
      datePublished: isoDate(pageData.frontmatter.date),
      dateModified: isoDate(pageData.frontmatter.reviewed),
      author: nestarc,
      publisher: nestarc,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': url,
      },
      image: shareImages[lang].url,
      ...(pageData.frontmatter.versionScope
        ? { about: pageData.frontmatter.versionScope }
        : {}),
    }
  }

  if (relativePath.startsWith('api/')) {
    return {
      ...common,
      '@type': 'APIReference',
      author: nestarc,
      programmingModel: 'TypeScript',
      targetPlatform: 'Node.js',
    }
  }

  if (/^packages\/[^/]+\/index\.md$/.test(relativePath)) {
    const packageSlug = relativePath.split('/')[1]
    const repository = packageCatalog.find((item) => item.slug === packageSlug)?.repository
    return {
      ...common,
      '@type': 'SoftwareSourceCode',
      author: nestarc,
      ...(repository ? { codeRepository: `https://github.com/nestarc/${repository}` } : {}),
      programmingLanguage: 'TypeScript',
      runtimePlatform: 'Node.js',
    }
  }

  if (relativePath.replace(/^ko\//, '') === 'products/outbox-console/index.md') {
    return {
      ...common,
      '@type': 'SoftwareApplication',
      author: nestarc,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Cross-platform',
      softwareRequirements: 'NestJS 11, Express, PostgreSQL, @nestarc/outbox 0.4.1',
      screenshot: siteOrigin + (relativePath.startsWith('ko/') ? '/outbox-console-preview-ko.png' : '/outbox-console-preview-en.png'),
    }
  }

  if (relativePath === 'tools/mcp-guard/index.md') {
    const repository = toolCatalog.find((item) => item.slug === 'mcp-guard')?.repository
    return {
      ...common,
      '@type': 'SoftwareApplication',
      author: nestarc,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Cross-platform',
      softwareRequirements: 'Node.js 20 or later',
      ...(repository ? { codeRepository: `https://github.com/nestarc/${repository}` } : {}),
    }
  }

  const localPath = relativePath.replace(/^ko\//, '')
  if (localPath === 'about.md') {
    return {
      ...common,
      '@type': 'AboutPage',
      mainEntity: nestarc,
    }
  }

  if (['faq.md', 'terms.md', 'privacy.md', 'support/index.md', 'support/privacy.md'].includes(localPath)) {
    return {
      ...common,
      '@type': localPath === 'support/index.md' ? 'ContactPage' : 'WebPage',
      publisher: nestarc,
    }
  }

  return {
    ...common,
    '@type': 'TechArticle',
    author: nestarc,
  }
}

function breadcrumbName(path, title) {
  const names = new Map([
    ['/api/', 'API Reference'],
    ['/blog/', 'Blog'],
    ['/ko/blog/', '블로그'],
    ['/community/', 'Community'],
    ['/guide/', 'Guides'],
    ['/ko/guide/', '가이드'],
    ['/ko/', '한국어'],
    ['/ko/packages/', '패키지'],
    ['/packages/', 'Packages'],
    ['/support/', 'Support'],
    ['/ko/support/', '고객 지원'],
    ['/products/', 'Products'],
    ['/ko/products/', '제품'],
    ['/products/outbox-console/', 'Outbox Console'],
    ['/ko/products/outbox-console/', 'Outbox Console'],
    ['/tools/', 'Developer Tools'],
  ])
  if (names.has(path)) return names.get(path)
  if (/^\/(?:api|packages)\/[^/]+\/$/.test(path)) {
    return `@nestarc/${path.split('/').filter(Boolean)[1]}`
  }
  return title ?? humanizePathSegment(path)
}

function breadcrumbParentPaths(canonicalPath) {
  const segments = canonicalPath.split('/').filter(Boolean)
  const parents = []

  if (segments[0] === 'ko') {
    parents.push('/ko/')
    if (segments[1] === 'blog') parents.push('/ko/blog/')
    if (segments[1] === 'guide') parents.push('/ko/guide/')
    if (segments[1] === 'packages') parents.push('/ko/packages/')
  } else if (['api', 'blog', 'guide', 'packages', 'tools'].includes(segments[0])) {
    parents.push(`/${segments[0]}/`)
    if (['api', 'packages'].includes(segments[0]) && segments.length > 1) {
      parents.push(`/${segments[0]}/${segments[1]}/`)
    }
  }

  if (canonicalPath === '/support/privacy') parents.push('/support/')
  if (canonicalPath === '/ko/support/privacy') parents.push('/ko/support/')
  const productRoot = segments[0] === 'ko' ? '/ko/products/' : '/products/'
  if (canonicalPath.startsWith(productRoot)) {
    parents.push(productRoot)
    if (canonicalPath.startsWith(productRoot + 'outbox-console/')) parents.push(productRoot + 'outbox-console/')
  }

  return [...new Set(parents)].filter((path) => path !== canonicalPath)
}

function breadcrumbForPage(relativePath, title) {
  const canonicalPath = canonicalPathForPage(relativePath)
  if (canonicalPath === '/') return undefined

  const itemListElement = [{
    '@type': 'ListItem',
    position: 1,
    name: 'nestarc',
    item: `${siteOrigin}/`,
  }]

  const paths = [...breadcrumbParentPaths(canonicalPath), canonicalPath]
  for (const [index, path] of paths.entries()) {
    itemListElement.push({
      '@type': 'ListItem',
      position: index + 2,
      name: breadcrumbName(path, path === canonicalPath ? title : undefined),
      item: new URL(path, siteOrigin).href,
    })
  }

  return {
    '@type': 'BreadcrumbList',
    itemListElement,
  }
}

export function headForPage(pageData) {
  const relativePath = pageData.relativePath.replaceAll('\\', '/')
  if (pageData.isNotFound || !pageData.filePath || relativePath === '404.md') {
    return [
      ['meta', { name: 'robots', content: 'noindex, nofollow' }],
      ['meta', { name: 'googlebot', content: 'noindex, nofollow' }],
    ]
  }

  const canonicalPath = canonicalPathForPage(relativePath)
  const canonicalUrl = new URL(canonicalPath, siteOrigin).href
  const structuredData = structuredDataForPage(pageData)
  const isArticle = structuredData['@type'] === 'BlogPosting'
  const lang = structuredData.inLanguage
  const image = shareImages[lang]
  const pair = translatedRoutes[relativePath]
  const alternates = pair ? Object.entries({ en: pair.root, ko: pair.ko, 'x-default': pair.root }) : []

  return [
    ['link', { rel: 'canonical', href: canonicalUrl }],
    ...alternates.map(([hreflang, path]) => ['link', { rel: 'alternate', hreflang, href: siteOrigin + path }]),
    ['meta', { property: 'og:type', content: isArticle ? 'article' : 'website' }],
    ['meta', { property: 'og:locale', content: lang === 'ko' ? 'ko_KR' : 'en_US' }],
    ['meta', { property: 'og:site_name', content: 'nestarc' }],
    ['meta', { property: 'og:title', content: pageData.title }],
    ['meta', { property: 'og:description', content: pageData.description }],
    ['meta', { property: 'og:url', content: canonicalUrl }],
    ['meta', { property: 'og:image', content: image.url }],
    ['meta', { property: 'og:image:alt', content: image.alt }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:title', content: pageData.title }],
    ['meta', { name: 'twitter:description', content: pageData.description }],
    ['meta', { name: 'twitter:image', content: image.url }],
    ['meta', { name: 'twitter:image:alt', content: image.alt }],
    ['script', { type: 'application/ld+json' }, JSON.stringify(structuredData)],
  ]
}
