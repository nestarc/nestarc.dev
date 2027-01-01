import { createRequire } from 'node:module'
import { relative } from 'node:path'
import type { IconifyJSON } from '@iconify-json/simple-icons'
import { normalizePath, type Plugin } from 'vite'
import { createMarkdownRenderer, type SiteConfig } from 'vitepress'
import MiniSearch from 'minisearch'
import { editedSearchSections, renderForSearch } from './local-search.mjs'

const searchId = '/@localSearchIndex'

// VitePress 1.6 receives absolute HMR paths but joins them to srcDir a
// second time. Use the original index as an allowlist. Replace only pages
// present at startup, including removal of renamed or deleted headings.
function updateIndex(source: string, edits: Map<string, string>) {
  const json = JSON.parse(source.slice('export default '.length))
  const ids: string[] = Object.values(JSON.parse(json).documentIds)
  const index = MiniSearch.loadJSON(json, {
    fields: ['title', 'titles', 'text'], storeFields: ['title', 'titles'],
    autoVacuum: false,
  })
  for (const [file, html] of edits) {
    const route = '/' + file.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
    const previous = ids.filter(id => id.split('#')[0] === route)
    if (!previous.length) continue
    index.discardAll(previous)
    for (const { anchor, titles, text } of editedSearchSections('/' + file, html)) {
      index.add({ id: route + '#' + anchor, title: titles.at(-1), titles: titles.slice(0, -1), text })
    }
  }
  return 'export default ' + JSON.stringify(JSON.stringify(index))
}

// Production gets vp-icons.css from VitePress. Its development fallback uses
// a remote icon service, including on support pages. Use the same local set.
export function devAssets(): Plugin {
  const edits = new Map<string, string>()
  return {
    name: 'nestarc-local-dev-assets',
    apply: 'serve',
    enforce: 'pre',
    resolveId(id) {
      // VitePress 1.6 resolves the bare import. Vite 6 also resolves the
      // absolute hot.accept path when a Markdown file changes.
      if (id === searchId) return id
    },
    async handleHotUpdate({ file, read, server, modules }) {
      if (!file.endsWith('.md')) return
      const { root, vitepress } = server.config as typeof server.config & { vitepress: SiteConfig }
      const relativePath = normalizePath(relative(root, file))
      if (!vitepress.pages.includes(relativePath)) return
      const index = server.moduleGraph.getModuleById(searchId)
      const chunk = server.moduleGraph.getModuleById(searchId + (relativePath.startsWith('ko/') ? 'ko' : 'root'))
      const md = await createMarkdownRenderer(root, vitepress.markdown)
      edits.set(relativePath, renderForSearch(await read(), { path: file, relativePath, cleanUrls: true }, md))
      if (index && chunk) return [...modules, chunk, index]
    },
    transform(source, id) {
      if (edits.size && (id === searchId + 'root' || id === searchId + 'ko')) return updateIndex(source, edits)
      if (!id.endsWith('/.vitepress/theme/style.css')) return
      const set: IconifyJSON = createRequire(import.meta.url)('@iconify-json/simple-icons/icons.json')
      const masks = ['github', 'npm'].map(name => {
        const icon = set.icons[name]
        const box = `0 0 ${icon.width ?? set.width} ${icon.height ?? set.height}`
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${icon.body}</svg>`
        return `.vpi-social-${name}{--icon:url("data:image/svg+xml,${encodeURIComponent(svg)}")}`
      })
      return source + '\n' + masks.join('\n')
    },
  }
}
