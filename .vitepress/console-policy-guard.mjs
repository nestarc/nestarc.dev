import { consolePolicyRoutes } from './seo-metadata.mjs'

// Keep drafts separate from the published routes used by pricing, navigation and SEO.
const reviewRoutes = consolePolicyRoutes.map(route => route.replace('/legal/v1/', '/legal/v2/'))
export const reviewPolicyPath = /^\/(?:ko\/)?products\/outbox-console\/legal\/v2(?:[/.]|$)/i

export function checkConsolePolicySources(hasPage, preview = false) {
  const missing = consolePolicyRoutes.filter(route => !hasPage(route))
  if (missing.length) throw new Error('Incomplete Outbox Console policies. Missing: ' + missing.join(', '))

  const absent = reviewRoutes.filter(route => !hasPage(route))
  if (absent.length === reviewRoutes.length) return
  if (absent.length) throw new Error('Incomplete Outbox Console v2 review. Missing: ' + absent.join(', '))
  if (!preview) throw new Error('Unpublished Outbox Console policies: v2 is reserved for isolated review.')
}

export function checkConsolePolicyPage(route, review, preview = false) {
  if (reviewPolicyPath.test(route)) {
    if (!preview || !reviewRoutes.includes(route) || review !== true) {
      throw new Error('Unpublished Outbox Console policy: ' + route + '. A v2 preview requires policyReview: true.')
    }
  } else if (consolePolicyRoutes.includes(route) && review === true && !preview) {
    throw new Error('Unpublished Outbox Console policy: ' + route +
      '. Only an isolated preview may set NESTARC_POLICY_PREVIEW=1.')
  }
}
