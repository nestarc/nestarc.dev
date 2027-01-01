// Check the built public pages and the exact indexes loaded in the browser.
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import MiniSearch from 'minisearch'
import { localeSwitchLink, translatedRoutes } from '../.vitepress/translated-routes.mjs'

const dist = new URL('../.vitepress/dist/', import.meta.url)
const assets = new URL('assets/chunks/', dist)
const files = await readdir(assets)
const sitemap = await readFile(new URL('sitemap.xml', dist), 'utf8')
const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname)
assert.ok(routes.length, 'Missing sitemap pages')
const headings = new Map()
const report = {}
for (const locale of ['root', 'ko']) {
  const korean = locale === 'ko'
  const chunks = files.filter(file => file.startsWith('@localSearchIndex' + locale + '.') && file.endsWith('.js'))
  assert.equal(chunks.length, 1)
  const chunk = new URL(chunks[0], assets)
  const { default: data } = await import(chunk)
  const index = MiniSearch.loadJSON(data, {
    fields: ['title', 'titles', 'text'], storeFields: ['title', 'titles'],
    searchOptions: { fuzzy: 0.2, prefix: true, boost: { title: 6, text: 2, titles: 1 } },
  })
  const indexed = new Set(Object.values(JSON.parse(data).documentIds).map(id => id.split('#')[0]))
  const pages = routes.filter(route => route.startsWith('/ko/') === korean)
  const names = new Set()
  let apiSections = 0
  let namedSections = 0
  for (const route of pages) {
    assert.ok(indexed.has(route), `Missing page in ${locale} search index: ${route}`)
    const html = await readFile(new URL(route.slice(1) + (route.endsWith('/') ? 'index.html' : '.html'), dist), 'utf8')
    const ids = new Set()
    for (const [, level, id] of html.matchAll(/<h([1-6])\b[^>]*\bid="([^"]+)"/g)) {
      ids.add('#' + id)
      if (level !== '3' || !route.startsWith('/api/')) continue
      const target = route + '#' + id
      const fields = index.getStoredFields(target)
      assert.ok(fields?.title, `Missing public API section ${target}`)
      apiSections++
      if (!/^[A-Z][A-Za-z0-9]{3,}$/.test(fields.title)) continue
      namedSections++
      names.add(fields.title)
      assert.ok(index.search(fields.title).slice(0, 16).some(item => item.id === target),
        `Exact API query "${fields.title}" does not surface ${target}`)
    }
    headings.set(route, ids)
    if (korean) {
      assert.match(html, /id="main-nav-aria-label"[^>]*>\s*주 메뉴\s*<\/span>/, route)
      assert.match(html, /본문으로 건너뛰기/, route)
      assert.doesNotMatch(html, /aria-label="(?:Permalink to |mobile navigation|extra navigation)|title="Copy Code"/, route)
    }
  }
  for (const query of korean ? ['고객 지원'] : ['support', 'contact support']) {
    assert.equal(index.search(query)[0]?.id, (korean ? '/ko' : '') + '/support/#support', query)
  }
  if (!korean) assert.ok(apiSections && namedSections)
  report[locale] = { pages: pages.length, sections: index.documentCount, gzipBytes: gzipSync(await readFile(chunk)).length,
    apiSections, namedSections, distinctNames: names.size }
}

let shared = 0
for (const [file, { root, ko }] of Object.entries(translatedRoutes)) {
  if (file.startsWith('ko/')) continue
  for (const hash of headings.get(root)) {
    if (!headings.get(ko).has(hash)) continue
    assert.equal(localeSwitchLink(file, 'ko', hash), ko + hash, root + hash)
    assert.equal(localeSwitchLink('ko/' + file, 'root', hash), root + hash, ko + hash)
    shared++
  }
}
console.log(JSON.stringify({ ...report, sharedHeadings: shared }, null, 2))
