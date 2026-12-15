import { computed } from 'vue'
import { useData } from 'vitepress'
import { koreanPackageSlugs } from '../../package-locales.mjs'

const translatedRoutes: Record<string, Record<string, string>> = {}

for (const route of [
  '/',
  '/getting-started',
  '/packages/',
  ...koreanPackageSlugs.map(slug => `/packages/${slug}/`),
  '/products/',
  '/products/outbox-console/',
  '/products/outbox-console/docs/',
  ...['terms', 'refund', 'privacy'].map(policy => '/products/outbox-console/legal/v1/' + policy + '/'),
  '/pricing/',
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

export function useLangs() {
  const { site, localeIndex, page } = useData()
  const currentLang = computed(() => ({
    label: site.value.locales[localeIndex.value]?.label,
    link: site.value.locales[localeIndex.value]?.link
      || (localeIndex.value === 'root' ? '/' : `/${localeIndex.value}/`),
  }))

  const localeLinks = computed(() => {
    const translated = translatedRoutes[page.value.relativePath]
    return Object.entries(site.value.locales).flatMap(([key, value]) =>
      currentLang.value.label === value.label
        ? []
        : {
            text: value.label,
            link: translated?.[key] || value.link || (key === 'root' ? '/' : `/${key}/`),
          })
  })

  return { localeLinks, currentLang }
}
