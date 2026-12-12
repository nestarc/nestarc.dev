import { salesSettings } from './purchase.js'

// Only authenticated staff can probe bindings. Never return a key, query or upstream response.
export async function checkHealth(env) {
  const checks = { database: false, files: false, sales: null, retention: null }
  await Promise.all([
    (async () => {
      try {
        const row = await env.SUPPORT_DB.prepare(
          'SELECT completed_at FROM support_retention_runs WHERE slot = 1 AND dry_run = 0',
        ).first()
        checks.database = true
        const start = Number(env.SUPPORT_RETENTION_START_MS)
        if (row || (start > 0 && Date.now() - start > 36 * 3600000)) {
          checks.retention = !!row && Date.now() - row.completed_at <= 36 * 3600000
        }
      } catch { /* D1 unavailable */ }
    })(),
    (async () => {
      try {
        await env.SUPPORT_FILES.head('checks/readiness')
        checks.files = true
      } catch { /* R2 unavailable */ }
    })(),
    (async () => {
      if (!env.SUPPORT_SALES_ORIGIN && !env.SUPPORT_SALES_SECRET) return
      checks.sales = false
      if (!salesSettings(env).salesEnabled) return
      try {
        const result = await fetch(env.SUPPORT_SALES_ORIGIN + '/support/verify', {
          method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(5000),
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.SUPPORT_SALES_SECRET },
          body: JSON.stringify({ check: true }),
        })
        checks.sales = result.status === 204
      } catch { /* Sales unavailable */ }
    })(),
  ])
  return Response.json({ healthy: !Object.values(checks).includes(false), checks })
}
