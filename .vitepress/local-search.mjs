// VitePress uses the heading for both ranking and the result label. Only
// change the search copy, retaining the permalink and indexing the old title.
export function renderForSearch(src, env, md) {
  const html = md.render(src, env)
  if (env.frontmatter?.search === false) return ''

  const file = env.relativePath.replaceAll('\\', '/')
  if (file === 'support/index.md' || file === 'ko/support/index.md') {
    // The live page renders its own h1. Index only static, public copy.
    const [title, text] = file.startsWith('ko/')
      ? ['고객 지원', 'Nestarc 고객 지원. 설치, 설정, 연동, 이메일 문의, GitHub 로그인과 답변 확인.']
      : ['Support', 'Contact Nestarc Support.']
    return `<h1 id="support">${title} <a class="header-anchor" href="#support"></a></h1><p>${text}</p>`
  }
  const pkg = file.match(/^(?:ko\/)?packages\/([\w-]+)\/index\.md$/)
  if (pkg) {
    return html.replace(/(<h1\b[^>]*>)(.*?)(<a class="header-anchor".*?<\/h1>)/,
      `$1@nestarc/${pkg[1]} $3$2`)
  }
  if (file === 'getting-started.md' || file === 'ko/getting-started.md') {
    const label = file.startsWith('ko/') ? '첫 조회' : 'First read'
    return html.replace(/(<h2 id="agent-actions"[^>]*>)(.*?)(<a class="header-anchor".*?<\/h2>)/,
      `$1@nestarc/actions · ${label} $3$2`)
  }
  return html
}

function decodeSearchText(value) {
  return value
    .replace(/<[^>]+>/g, '')
    .replaceAll('&ZeroWidthSpace;', '')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .trim()
}

export function splitGeneratedApiForSearch(file, html) {
  const normalizedFile = file.replaceAll('\\', '/')
  const slug = normalizedFile.match(/\/api\/([\w-]+)\//)?.[1]
  if (!slug) return undefined

  // TypeDoc uses h3 for declarations, including functions and constants.
  // Keep individual methods and parameter lists (h4 and below) out of search.
  const label = (slug === 'actions' ? 'Actions' : slug) + ' API'
  const sections = []
  for (const [, level, anchor, heading] of html.matchAll(/<h([1-3])[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/gi)) {
    const symbol = level === '3'
    const title = decodeSearchText(heading)
    if (!title) continue
    sections.push({
      anchor,
      text: '', // The heading already contributes to the title score.
      titles: symbol ? [label, title] : [title],
    })
  }
  return sections
}

// On edit, keep the same heading ancestry and searchable body boundaries
// as VitePress 1.6. Generated reference pages use the shared title splitter.
export function editedSearchSections(file, html) {
  const api = splitGeneratedApiForSearch(file, html)
  if (api) return api
  const sections = []
  const headings = [...html.matchAll(/<h([1-6])\b[^>]*>(.*?)<a\b[^>]*href="#([^"]+)"[^>]*>.*?<\/a><\/h\1>/gi)]
  let parents = []
  for (const [i, match] of headings.entries()) {
    const [, depth, heading, anchor] = match
    const title = heading.replace(/<[^>]*>/g, '').trim()
    const body = html.slice(match.index + match[0].length, headings[i + 1]?.index)
    if (!title || !body) continue
    const titles = [...parents.slice(0, Number(depth) - 1), title]
    sections.push({ anchor, titles, text: body.replace(/<[^>]*>/g, '') })
    parents = titles
  }
  return sections
}
