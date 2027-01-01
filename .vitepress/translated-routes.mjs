import { koreanPackageSlugs } from './package-locales.mjs'

export const translatedRoutes = {}

for (const route of [
  '/',
  '/about',
  '/faq',
  '/getting-started',
  '/blog/',
  '/blog/nestjs-ai-agent-human-approval',
  '/guide/',
  '/guide/actions-role-change',
  '/guide/adoption-roadmap',
  '/guide/nestjs-prisma-tenant-isolation',
  '/guide/prisma-rls-check',
  '/packages/',
  '/packages/soft-delete/agent-guide',
  ...koreanPackageSlugs.map(slug => `/packages/${slug}/`),
  '/products/',
  '/support/',
  '/support/privacy',
  '/terms',
  '/privacy',
  '/guide/retry-failed-outbox-events',
]) {
  const file = route.slice(1) + (route.endsWith('/') ? 'index.md' : '.md')
  const locales = { root: route, ko: '/ko' + route }
  translatedRoutes[file] = translatedRoutes['ko/' + file] = locales
}

// Only carry fragments with a matching section in both languages. Keep these
// menu destinations separate from the page pairs used for hreflang.
const sharedSections = {
  '/': ['#approval-title'],
  '/about': ['#maintainers-and-authorship', '#editorial-and-technical-review', '#corrections-and-verification'],
  '/products/': ['#mcp-guard'],
  '/support/': ['#support'],
  '/packages/soft-delete/agent-guide': ['#try-it', '#compare', '#install', '#verify', '#rollback'],
  '/getting-started': ['#agent-actions', '#saas-api'],
  '/packages/actions/': ['#approval-example'],
  '/guide/': ['#agent-actions', '#saas-guides'],
  '/guide/actions-role-change': [
    '#try-it', '#first-read', '#run-the-test', '#review', '#recover', '#failures', '#next-steps',
  ],
  '/guide/adoption-roadmap': ['#agent-actions', '#recommended-adoption-path'],
  '/guide/nestjs-prisma-tenant-isolation': ['#compare', '#compatibility', '#ownership', '#verify', '#rollback'],
  '/guide/prisma-rls-check': ['#install', '#inventory', '#run', '#prisma', '#limits'],
  '/guide/retry-failed-outbox-events': ['#approved-retry'],
  '/blog/': ['#agent-actions', '#saas-articles'],
  '/blog/nestjs-ai-agent-human-approval': ['#run-the-test'],
  '/faq': ['#choosing-actions', '#nestarc-actions', '#general', '#which-nestjs-versions-are-supported'],
}

const approvalDetails = ['#approval-binding', '#recover-a-lost-response']

// Korean package overviews include upgrade sections from separate English guides.
const packageUpgrades = {
  '#tenancy-018': ['inbox', 'operations'],
  '#upgrade-to-0-18-0': ['tenancy', 'migration'],
  '#upgrade-to-0-17-0': ['tenancy', 'migration'],
  '#upgrading-to-0-4-0': ['pagination', 'installation'],
  '#upgrade-to-1-2-0': ['idempotency', 'migration'],
}

export function localeSwitchLink(relativePath, locale, hash = '') {
  if (Object.hasOwn(packageUpgrades, hash)) {
    const [slug, guide] = packageUpgrades[hash]
    const en = `packages/${slug}/${guide}`
    const ko = `ko/packages/${slug}/`
    if (locale === 'ko' && relativePath === en + '.md') return '/' + ko + hash
    if (locale === 'root' && relativePath === ko + 'index.md') return '/' + en + hash
  }
  // The Korean overview combines the English installation and approval guides.
  if (locale === 'ko' && relativePath === 'packages/actions/installation.md') {
    return '/ko/packages/actions/#first-read'
  }
  if (locale === 'ko' && relativePath === 'packages/actions/approval.md') {
    if (hash === '#verify-the-workflow') return '/ko/blog/nestjs-ai-agent-human-approval#run-the-test'
    if (hash === '#retry-one-failed-delivery') return '/ko/guide/retry-failed-outbox-events#approved-retry'
    return '/ko/packages/actions/' + (approvalDetails.includes(hash) ? hash : '#approved-writes')
  }
  if (locale === 'ko' && /^api\/actions\/(?:index|modules|postgres)\.md$/.test(relativePath)) {
    return '/ko/packages/actions/#api-reference'
  }
  if (locale === 'root' && relativePath === 'ko/packages/actions/index.md') {
    if (hash === '#first-read') return '/packages/actions/installation#first-read'
    if (hash === '#approved-writes') return '/packages/actions/approval'
    if (hash === '#api-reference') return '/api/actions/modules'
    if (approvalDetails.includes(hash)) return '/packages/actions/approval' + hash
  }

  const pair = translatedRoutes[relativePath]
  if (!pair?.[locale]) return
  return pair[locale] + (sharedSections[pair.root]?.includes(hash) ? hash : '')
}
