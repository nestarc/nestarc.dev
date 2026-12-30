// Deleted Pages assets can still be served by the CDN. Resolve retired URLs
// before requesting static assets, including bookmarks and old code chunks.
const retired = [
  /^\/(?:ko\/)?products\/outbox-console(?:\/.*|\.html)?$/,
  /^\/(?:ko\/)?pricing\/?$/,
  /^\/outbox-(?:layers|console-preview-(?:en|ko))\.png$/,
  /^\/assets\/(?:ko_)?products_outbox-console_.*\.js$/,
]

export function onRequest({ request, next }) {
  const { pathname } = new URL(request.url)
  if (!retired.some(pattern => pattern.test(pathname))) return next()
  return new Response(null, {
    status: 410,
    headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  })
}
