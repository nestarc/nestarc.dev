const salesOrigins = new Map([
  ['https://nestarc.dev', 'https://console.nestarc.dev'],
  ['https://nestarc-support-staging.pages.dev', 'https://staging-console.nestarc.dev'],
])
const referencePattern = /^ocr_[A-Za-z0-9_-]{43}$/

function reject(status) {
  throw new Response(null, { status })
}

export function salesSettings(env) {
  const origin = salesOrigins.get(env.SUPPORT_ORIGIN)
  const salesEnabled = Boolean(origin && origin === env.SUPPORT_SALES_ORIGIN &&
    typeof env.SUPPORT_SALES_SECRET === 'string' && /^[!-~]{32,}$/.test(env.SUPPORT_SALES_SECRET))
  return { salesEnabled, portalUrl: salesEnabled ? origin + '/portal' : null }
}

async function codeFrom(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || '') ||
      !request.body || Number(request.headers.get('Content-Length')) > 256) reject(400)
  // Bound chunked bodies before parsing JSON too.
  const reader = request.body.getReader()
  const bytes = new Uint8Array(256)
  let length = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (length + value.length > bytes.length) {
      await reader.cancel()
      reject(400)
    }
    bytes.set(value, length)
    length += value.length
  }
  const input = await new Response(bytes.subarray(0, length)).json().catch(() => reject(400))
  if (typeof input?.code !== 'string' || !/^ocs_[A-Za-z0-9_-]{24}$/.test(input.code) ||
      Object.keys(input).length !== 1) reject(400)
  return input.code
}

async function verify(env, payload, fetchSales) {
  if (!salesSettings(env).salesEnabled) reject(503)
  let response
  try {
    // Construct a new server-to-server request. No customer headers or query parameters.
    response = await fetchSales(env.SUPPORT_SALES_ORIGIN + '/support/verify', {
      method: 'POST',
      redirect: 'manual',
      signal: AbortSignal.timeout(5000),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.SUPPORT_SALES_SECRET },
      body: JSON.stringify(payload),
    })
  } catch {
    reject(503)
  }
  if (response.status === 404) reject(400)
  if (response.status !== 200) reject(503)
  const purchase = await response.json().catch(() => reject(503))
  if (typeof purchase?.reference !== 'string' || !referencePattern.test(purchase.reference) ||
      (payload.reference && purchase.reference !== payload.reference) ||
      !['active', 'expired', 'revoked'].includes(purchase.status) ||
      typeof purchase.version !== 'string' || !/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(purchase.version) ||
      !Number.isSafeInteger(purchase.purchasedAt) || !Number.isSafeInteger(purchase.expiresAt) ||
      typeof purchase.transactionId !== 'string' || !/^txn_[a-z\d]{26}$/.test(purchase.transactionId)) reject(503)
  return purchase
}

export async function linkPurchase(request, env, user, id, fetchSales = fetch) {
  if (!user?.id || user.admin) reject(403)
  const db = env.SUPPORT_DB
  // Do not spend a one-time code on an ineligible or already-linked case.
  const ticket = await db.prepare(`
    SELECT c.product, c.status, c.deletion_approved_at, p.case_id AS linked
    FROM support_cases c LEFT JOIN support_purchases p ON p.case_id = c.id
    WHERE c.id = ? AND c.owner_id = ?
  `).bind(id, user.id).first()
  if (!ticket) reject(404)
  if (ticket.product !== 'outbox-console') reject(400)
  if (ticket.status !== 'open' || ticket.deletion_approved_at !== null || ticket.linked) reject(409)
  const code = await codeFrom(request)
  const { reference } = await verify(env, { code }, fetchSales)

  // Recheck ownership and eligibility atomically after the network call. A customer
  // may prove the same purchase on another case, but not across support accounts.
  const inserted = await db.prepare(`
    INSERT INTO support_purchases (case_id, reference)
    SELECT c.id, ? FROM support_cases c
    WHERE c.id = ? AND c.owner_id = ? AND c.product = 'outbox-console'
      AND c.status = 'open' AND c.deletion_approved_at IS NULL
      AND NOT EXISTS (
        SELECT 1 FROM support_purchases p JOIN support_cases linked ON linked.id = p.case_id
        WHERE p.reference = ? AND linked.owner_id <> c.owner_id
      )
    ON CONFLICT (case_id) DO NOTHING RETURNING case_id
  `).bind(reference, id, user.id, reference).first()
  if (!inserted) reject(409)
  return Response.json({ id })
}

export async function readPurchase(env, user, id, fetchSales = fetch) {
  if (!user?.id) return null
  const admin = user.admin === true
  const row = await env.SUPPORT_DB.prepare(`
    SELECT p.reference FROM support_purchases p JOIN support_cases c ON c.id = p.case_id
    WHERE c.id = ? AND c.product = 'outbox-console' AND c.deletion_approved_at IS NULL
      AND (c.owner_id = ? OR ? = 1)
  `).bind(id, user.id, Number(admin)).first()
  if (!row) return null
  try {
    const { status, version, expiresAt, transactionId } = await verify(env, { reference: row.reference }, fetchSales)
    return { status, version, expiresAt, ...(admin && { transactionId }) }
  } catch {
    // Never let a sales outage hide a support thread or report stale eligibility.
    return { status: 'unavailable', version: null, expiresAt: null }
  }
}
