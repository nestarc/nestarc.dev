const sources = new Set(['home', 'github', 'guide', 'docs', 'direct', 'products', 'search', 'npm'])

// README links are shared by npm and GitHub. Classify known hosts locally only.
export function visitSource(search, fallback = 'direct', referrer = '') {
  const values = new URLSearchParams(search).getAll('src')
  const host = URL.canParse(referrer) ? new URL(referrer).hostname : ''
  if ((!values.length || (values.length === 1 && values[0] === 'github')) &&
    ['npmjs.com', 'www.npmjs.com'].includes(host)) return 'npm'
  if (!values.length) {
    if (['www.google.com', 'www.google.co.kr', 'www.bing.com', 'search.naver.com', 'duckduckgo.com'].includes(host)) return 'search'
    return fallback
  }
  return values.length === 1 && sources.has(values[0]) ? values[0] : 'direct'
}

export function displayOffer(offer, locale, origin) {
  if (offer?.available !== true || !Number.isSafeInteger(offer.amount) || offer.amount <= 0 ||
      typeof offer.currency !== 'string' || !/^[a-z]{3}$/i.test(offer.currency)) return null
  const { amount, currency, terms, refund, privacy } = offer
  try {
    const server = offer.sandbox === true && origin && new URL(origin)
    const localSandbox = server && server.origin === origin && server.protocol === 'http:' &&
      ['127.0.0.1', 'localhost', '[::1]'].includes(server.hostname)
    for (const [policy, link] of Object.entries({ terms, refund, privacy })) {
      if (localSandbox && link === origin + '/sandbox/' + policy) continue
      if (typeof link !== 'string' || new URL(link).protocol !== 'https:') return null
    }
    const format = new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'code' })
    const scale = 10 ** format.resolvedOptions().maximumFractionDigits
    return { price: format.format(amount / scale), terms, refund, privacy, sandbox: offer.sandbox === true }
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
