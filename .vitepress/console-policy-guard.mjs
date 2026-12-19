const consolePolicyRoutes = ['', '/ko'].flatMap(prefix =>
  ['terms', 'refund', 'privacy'].map(name => prefix + '/products/outbox-console/legal/v1/' + name + '/'))
const reviewRoutes = consolePolicyRoutes.map(route => route.replace('/legal/v1/', '/legal/v2/'))
export const consolePolicyPath = /^\/(?:ko\/)?products\/outbox-console\/legal(?:[/.]|$)/i

// Resolve original guide links only when rendering an isolated preview.
export function configureConsolePolicyMarkdown(md) {
  md.core.ruler.after('inline', 'console-policy-links', state => {
    const file = state.env.relativePath?.replaceAll('\\', '/')
    if (![...consolePolicyRoutes, ...reviewRoutes].some(route => route.slice(1) + 'index.md' === file)) return
    const prefix = file.startsWith('ko/') ? '/ko' : ''
    for (const token of state.tokens) {
      for (const link of token.children ?? []) {
        if (link.type !== 'link_open') continue
        const href = link.attrGet('href')
        if (href === prefix + '/pricing/') link.attrSet('href', 'https://console.nestarc.dev' + href)
        if (href === prefix + '/products/outbox-console/docs/') link.attrSet('href', 'https://console.nestarc.dev' + prefix + '/docs/')
      }
    }
  })
}

// Review drafts must never replace the archived v1 pages.
export function checkConsolePolicySources(hasPage, preview = false) {
  const missing = consolePolicyRoutes.filter(route => !hasPage(route))
  if (missing.length) throw new Error('Incomplete Outbox Console policies. Missing: ' + missing.join(', '))

  const absent = reviewRoutes.filter(route => !hasPage(route))
  if (absent.length === reviewRoutes.length) return
  if (absent.length) throw new Error('Incomplete Outbox Console v2 review. Missing: ' + absent.join(', '))
  if (!preview) throw new Error('Unpublished Outbox Console policies: v2 is reserved for isolated review.')
}

export function checkConsolePolicyPage(route, review, preview = false) {
  if (!consolePolicyPath.test(route)) return
  if (preview && consolePolicyRoutes.includes(route)) return
  if (preview && reviewRoutes.includes(route) && review === true) return
  throw new Error('Unpublished Outbox Console policy: ' + route +
    '. Only isolated previews are allowed. A v2 preview requires policyReview: true.')
}
