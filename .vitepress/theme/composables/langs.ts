import { computed } from 'vue'
import { useData } from 'vitepress'
import { translatedRoutes } from '../../translated-routes.mjs'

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
