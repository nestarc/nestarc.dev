import type { MarkdownRenderer } from 'vitepress'
import type { Plugin } from 'vite'

// VitePress 1.x provides only a site-wide code copy title and permalink
// label. Change the rendered controls for the page locale, never code text.
export function localizeMarkdownControls(md: MarkdownRenderer) {
  const korean = (env: { relativePath?: string }) => env.relativePath?.replaceAll('\\', '/').startsWith('ko/')
  const fence = md.renderer.rules.fence!
  md.renderer.rules.fence = (tokens, index, options, env, renderer) => {
    const html = fence(tokens, index, options, env, renderer)
    return korean(env) ? html.replace('<button title="Copy Code" class="copy"', '<button title="코드 복사" class="copy"') : html
  }
  md.core.ruler.after('anchor', 'nestarc-permalink-label', state => {
    if (!korean(state.env)) return
    for (const token of state.tokens) {
      for (const child of token.children ?? []) {
        if (child.type !== 'link_open' || child.attrGet('class') !== 'header-anchor') continue
        const title = token.content.replace(/\s*\{#[^}]+\}\s*$/, '').replaceAll('`', '')
        child.attrSet('aria-label', `‘${title}’ 항목 링크`)
      }
    }
  })
}

// These six built-in controls have no locale option in VitePress 1.6.
// Transform only their default theme templates so SSR and SPA navigation
// use the same reactive language, without maintaining a copy of the theme.
const labels = new Map([
  ['VPNavBarMenu', ['Main Navigation', '주 메뉴']],
  ['VPSidebar', ['Sidebar Navigation', '문서 탐색']],
  ['VPDocFooter', ['Pager', '문서 간 이동']],
  ['VPNavBarHamburger', ['mobile navigation', '모바일 메뉴', 'aria-label']],
  ['VPNavBarExtra', ['extra navigation', '추가 메뉴', 'label']],
  ['VPSidebarItem', ['toggle section', '섹션 펼치기 또는 접기', 'aria-label']],
])

export function localizeThemeControls(): Plugin {
  return {
    name: 'nestarc-theme-labels',
    enforce: 'pre',
    transform(source, id) {
      const component = id.match(/\/vitepress\/dist\/client\/theme-default\/components\/(VP\w+)\.vue$/)?.[1]
      const entry = component && labels.get(component)
      if (!entry) return
      const [en, ko, attr] = entry
      const expression = `nestarcLang === 'ko' ? '${ko}' : '${en}'`
      const target = attr ? `${attr}="${en}"` : en
      const localized = attr ? `:${attr}="${expression}"` : `{{ ${expression} }}`
      if (!source.includes(target)) this.error(`Review the VitePress locale control in ${component}`)
      return source.replace(target, localized).replace(/<script [^>]*\bsetup\b[^>]*>/,
        "$&\nimport { useData as useNestarcData } from 'vitepress'\nconst { lang: nestarcLang } = useNestarcData()")
    },
  }
}
