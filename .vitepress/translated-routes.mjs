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
  '/guide/adoption-roadmap',
  '/packages/',
  ...koreanPackageSlugs.map(slug => `/packages/${slug}/`),
  '/products/',
  '/products/outbox-console/',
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
