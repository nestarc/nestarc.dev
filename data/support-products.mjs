import { packageCatalog, toolCatalog } from './package-catalog.mjs'

// One allowlist for the form, product links, OAuth return and Pages API.
export const supportProducts = new Map([
  ...packageCatalog.map(({ slug }) => [slug, '@nestarc/' + slug]),
  ...toolCatalog.map(({ slug }) => [slug, slug]),
])

export function supportProduct(value) {
  return supportProducts.has(value) ? value : ''
}
