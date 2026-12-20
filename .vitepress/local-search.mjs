// VitePress uses the heading for both ranking and the result label. Only
// change the search copy, retaining the permalink and indexing the old title.
export function renderForSearch(src, env, md) {
  const html = md.render(src, env)
  if (env.frontmatter?.search === false) return ''

  const file = env.relativePath.replaceAll('\\', '/')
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
  if (!normalizedFile.includes('/api/')) return undefined

  // Actions exports are h3s. Keep individual methods and parameter lists out of search.
  const actions = normalizedFile.includes('/api/actions/')
  const sections = []
  for (const [, level, anchor, heading] of html.matchAll(/<h([1-3])[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/gi)) {
    const symbol = level === '3'
    if (symbol && !actions) continue
    const title = decodeSearchText(heading)
    if (!title) continue
    sections.push({
      anchor,
      text: '', // The heading already contributes to the title score.
      titles: symbol ? ['Actions API', title] : [title],
    })
  }
  return sections
}
