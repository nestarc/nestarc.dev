const sources = new Set(['home', 'github', 'guide', 'docs', 'direct', 'products', 'search', 'npm'])

export function consoleLink(origin, path, source, lang) {
  if (!path || (!path.startsWith('/') && !URL.canParse(path)) || !URL.canParse(path, origin)) return null
  const url = new URL(path, origin)
  if (url.origin !== origin || !['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null
  url.searchParams.set('src', source)
  url.searchParams.set('lang', lang)
  return url.href
}

// README links are shared by npm and GitHub. Classify known hosts locally only.
export function visitSource(search, fallback = 'direct', referrer = '') {
  const values = new URLSearchParams(search).getAll('src')
  const host = URL.canParse(referrer) ? new URL(referrer).hostname : ''
  if ((!values.length || (values.length === 1 && values[0] === 'github')) &&
    ['npmjs.com', 'www.npmjs.com'].includes(host)) return 'npm'
  if (!values.length) {
    if (['www.google.com', 'www.google.co.kr', 'www.bing.com', 'search.naver.com', 'duckduckgo.com'].includes(host)) return 'search'
    return sources.has(fallback) ? fallback : 'direct'
  }
  return values.length === 1 && sources.has(values[0]) ? values[0] : 'direct'
}

// Only carry a category between Console pages. Never persist a URL or a visitor ID.
export function consoleVisitSource(target, referrer, previous = 'direct') {
  const local = path => path.replace(/^\/ko\//, '/')
  const page = local(target.pathname)
  if (page === '/products/') return visitSource(target.search, 'products', referrer)
  if (page === '/products/outbox-console/docs/') return visitSource(target.search, 'docs', referrer)
  if (page !== '/products/outbox-console/' && page !== '/pricing/') return 'direct'

  let source = 'direct'
  if (URL.canParse(referrer)) {
    const from = new URL(referrer)
    if (from.origin === target.origin) {
      const path = local(from.pathname)
      if (path === '/') source = 'home'
      else if (path === '/products/') source = previous === 'direct' ? 'products' : previous
      else if (path.startsWith('/guide/')) source = 'guide'
      else if (path.startsWith('/packages/') || path === '/products/outbox-console/docs/') source = 'docs'
      else if (path === '/products/outbox-console/' || path === '/pricing/') source = previous
    }
  }
  return visitSource(target.search, source, referrer)
}

export function trackConsoleSource(router, browser) {
  const { history, location, navigation } = browser
  const categories = new Map()
  let source = 'direct'
  // The loaded page hasn't replaced router.route yet, so it still identifies the referrer.
  router.onAfterPageLoad = to => {
    const from = router.route.component
      ? new URL(router.route.path, location.origin).href
      : browser.document.referrer
    // VitePress replaces history.state with the scroll position when leaving.
    // Keep the category in memory for back/forward and on the entry for reload.
    const key = navigation?.currentEntry?.key
    const restored = categories.get(key) ?? history.state?.consoleSource
    source = restored
      ? visitSource('', restored)
      : consoleVisitSource(new URL(to, location.origin), from, source)
    if (source === 'direct') return
    if (key) categories.set(key, source)
    if (history.state?.consoleSource !== source) {
      history.replaceState({ ...history.state, consoleSource: source }, '')
    }
  }
  return () => source
}

function validLiveOffer({ amount, currency, sandbox, terms, refund, privacy }) {
  if (amount !== 9900 || currency !== 'usd' || sandbox !== false || typeof terms !== 'string') return false
  const version = /\/(v[1-9]\d*)\/terms\/$/.exec(terms)?.[1]
  if (!version) return false
  const root = 'https://nestarc.dev/products/outbox-console/legal/' + version + '/'
  return terms === root + 'terms/' && refund === root + 'refund/' && privacy === root + 'privacy/'
}

export function displayOffer(offer, locale, origin) {
  if (offer?.available !== true || !Number.isSafeInteger(offer.amount) || offer.amount <= 0 ||
      typeof offer.currency !== 'string' || !/^[a-z]{3}$/i.test(offer.currency)) return null
  const { amount, currency, terms, refund, privacy } = offer
  try {
    const server = origin && new URL(origin)
    const live = server?.origin === 'https://console.nestarc.dev'
    if (live && !validLiveOffer(offer)) return null
    const localSandbox = offer.sandbox === true && server && server.origin === origin && server.protocol === 'http:' &&
      ['127.0.0.1', 'localhost', '[::1]'].includes(server.hostname)
    const policies = { terms, refund, privacy }
    for (const [policy, link] of Object.entries(policies)) {
      if (localSandbox && link === origin + '/sandbox/' + policy) continue
      if (typeof link !== 'string' || new URL(link).protocol !== 'https:') return null
      if (live && locale === 'ko-KR') policies[policy] = link.replace('/products/', '/ko/products/')
    }
    const format = new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'code' })
    const scale = 10 ** format.resolvedOptions().maximumFractionDigits
    return { price: format.format(amount / scale), ...policies, sandbox: offer.sandbox === true }
  } catch {
    return null
  }
}

const anonymous = { credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error' }

async function trackView(origin, page, source) {
  const event = page === 'pricing' ? 'pricing_view' : 'product_view'
  await fetch(origin + '/events', {
    ...anonymous,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event, source }),
    keepalive: true,
  })
}

export async function visitOffer(origin, page, source, locale, signal) {
  // The price request and the rest of the page never wait for analytics.
  void trackView(origin, page, source).catch(() => {})
  try {
    const response = await fetch(origin + '/offer', { ...anonymous, cache: 'no-store', signal })
    return response.ok ? displayOffer(await response.json(), locale, origin) : null
  } catch {
    return null
  }
}
