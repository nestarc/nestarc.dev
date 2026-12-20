import { computed, onMounted, ref } from 'vue'
import { useData } from 'vitepress'
import { localeSwitchLink } from '../../translated-routes.mjs'

export function useLangs() {
  const { site, localeIndex, page, hash } = useData()
  // URL fragments are absent from the server-rendered menu.
  const mounted = ref(false)
  onMounted(() => { mounted.value = true })
  const currentLang = computed(() => ({
    label: site.value.locales[localeIndex.value]?.label,
    link: site.value.locales[localeIndex.value]?.link
      || (localeIndex.value === 'root' ? '/' : `/${localeIndex.value}/`),
  }))

  const localeLinks = computed(() => {
    return Object.entries(site.value.locales).flatMap(([key, value]) =>
      currentLang.value.label === value.label
        ? []
        : {
            text: value.label,
            link: localeSwitchLink(page.value.relativePath, key, mounted.value ? hash.value : '')
              || value.link || (key === 'root' ? '/' : `/${key}/`),
          })
  })

  return { localeLinks, currentLang }
}
