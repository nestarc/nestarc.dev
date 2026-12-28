// Replay task-focused queries against the same MiniSearch indexes consumed by
// VitePress. Ranks count search sections, not unique pages or npm packages.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import MiniSearch from 'minisearch'

const { values } = parseArgs({ options: { 'baseline-chunks': { type: 'string' } } })
// Only pass the trusted chunk directory of a previous local VitePress build.
const baseline = values['baseline-chunks']
const assets = baseline ? pathToFileURL(resolve(baseline) + sep) : new URL('../.vitepress/dist/assets/chunks/', import.meta.url)
const files = await readdir(assets)
const queries = {
  root: ['prisma-rls', 'prisma rls', 'prisma postgres rls', 'postgres rls audit tenant',
    'rls audit postgres tenant', 'nestjs prisma rls', 'nestjs multi tenant', 'prisma postgres tenant isolation',
    'nestjs prisma postgresql tenant isolation', 'rls check ci', 'tenancy doctor'],
  ko: ['Prisma RLS', '고객사 데이터 격리', 'PostgreSQL RLS 검사', '테넌트 격리 검증', 'tenancy doctor'],
}
const report = { scope: 'VitePress local search, section ranks, first 16 results', indexes: {} }
for (const [locale, terms] of Object.entries(queries)) {
  const chunks = files.filter(name => name.startsWith('@localSearchIndex' + locale + '.') && name.endsWith('.js'))
  assert.equal(chunks.length, 1, 'Expected one built search index per locale. Run npm run docs:build.')
  const chunk = new URL(chunks[0], assets)
  const { default: data } = await import(chunk)
  const index = MiniSearch.loadJSON(data, {
    fields: ['title', 'titles', 'text'], storeFields: ['title', 'titles'],
    searchOptions: { fuzzy: 0.2, prefix: true, boost: { title: 6, text: 2, titles: 1 } },
  })
  const localePrefix = locale === 'ko' ? '/ko' : ''
  const doctor = localePrefix + '/guide/prisma-rls-check'
  const decision = localePrefix + '/guide/nestjs-prisma-tenant-isolation'
  const results = terms.map(query => {
    const hits = index.search(query).slice(0, 16).map(item => item.id)
    const pages = hits.map(hit => hit.split('#')[0])
    const rank = page => pages.indexOf(page) + 1 || null
    return { query, firstResult: hits[0] ?? null, doctorGuide: rank(doctor), decisionGuide: rank(decision),
      firstTenancyEntry: pages.findIndex(page => page === doctor || page === decision ||
        page.startsWith(localePrefix + '/packages/tenancy/')) + 1 || null }
  })
  if (!baseline) {
    const html = await readFile(new URL('../.vitepress/dist' + doctor + '.html', import.meta.url), 'utf8')
    assert.ok(html.includes('rel="canonical" href="https://nestarc.dev' + doctor + '"') && html.includes('doctor.json'))
    assert.ok(html.includes('hreflang="ko"') && html.includes('hreflang="en"'))
    assert.match(html, /<title>Prisma RLS/)
    assert.doesNotMatch(html, /<meta name="robots" content="[^"]*noindex/i)
    for (const query of locale === 'ko' ? ['Prisma RLS', 'PostgreSQL RLS 검사'] : ['prisma rls', 'prisma postgres rls']) {
      assert.ok(results.find(row => row.query === query).doctorGuide, `Missing ${locale} guide for "${query}"`)
    }
  }
  report.indexes[locale] = { sha256: createHash('sha256').update(data).digest('hex'), results }
}
console.log(JSON.stringify(report, null, 2))
