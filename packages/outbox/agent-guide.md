---
description: "Use Outbox 0.5.0 with NestJS. Apply the right migration, bind an approval to one failure, and verify delivery with the receiver."
---

# Agent usage guide

This guide covers published **@nestarc/outbox 0.5.0**. Start with `npm ls @nestarc/outbox @nestjs/core @nestjs/schedule @prisma/client` in the consuming application. Compare the installed package against the [0.5.0 README](https://github.com/nestarc/outbox/blob/v0.5.0/README.md), [usage reference](https://github.com/nestarc/outbox/blob/v0.5.0/USAGE.md), and [tagged source](https://github.com/nestarc/outbox/tree/v0.5.0).

## Build a working integration

1. Use PostgreSQL and the supported Node/Nest/Prisma combination from [installation](./installation). PostgreSQL 16 is the automated baseline; an older minimum has not been verified. Prisma 7's PostgreSQL adapter needs `pg` even when notifications are disabled.
2. Apply the package's complete fresh-install SQL before starting a new app. The 0.3.0 base schema still works. Enable the separate failure-token migration only for conditional retries. For a 0.1/0.2 upgrade, drain all old pollers before applying `upgrade-to-current.sql`. Keep 0.2 workers offline once newer workers start.
3. Register an injectable Prisma provider. Use `forRootAsync()` with exporting dependency modules when the transport or tenant provider has injected dependencies. Put `transport` and `tenantProvider` at the top level of the async registration.
4. Write business data and call `OutboxEmitter.emit(tx, event, options)` inside the same Prisma transaction. A call using an independent client does not provide the same atomicity.
5. Register local decorated handlers as singleton Nest providers without request-scoped dependencies, or select `delivery.mode: 'publisher'` with an `OutboxPublisher`. Preserve the event ID, payload, and metadata through the broker; consumers must deduplicate side effects.
6. Keep periodic polling enabled. Outbox 0.5.0 rejects `polling.enabled: false`. An API-only process can register `OutboxEmitter` directly without `OutboxModule`. The [Jobs bridge](/packages/jobs/outbox-bridge) pins Jobs 0.4.2 with Outbox 0.4.1 because its peer range excludes Outbox 0.5.0. For that bridge, use one application-owned signal handler that awaits `OutboxPoller.stop({ timeoutMs: 30_000 })` before `app.close()`. On `OUTBOX_SHUTDOWN_INCOMPLETE`, keep Jobs and Prisma open and retry the stop after work settles; timeout does not cancel callbacks. Do not also enable Nest automatic signal-close for that process.
7. Verify a committed event reaches `SENT`, a rolled-back transaction leaves neither business data nor an event, and a failed callback retries before reaching `FAILED`. For downstream work, check the receiver’s own receipt after `SENT`.

Import runtime values and types from `@nestarc/outbox`. The supported SQL exports under `@nestarc/outbox/src/sql/` are `create-outbox-table.sql`, `upgrade-to-current.sql`, `enable-failure-tokens.sql` and `disable-failure-tokens.sql`. See [installation and rollback](./installation#failure-tracking) and the [published API reference](/api/outbox/).

## Delegate a retry with Actions

1. Authenticate the user and agent in the host. Derive the tenant and check the current grant. Use [Actions](/packages/actions/) to expose a proposal and a status lookup. Reserve approval for the human reviewer.
2. Call `OutboxTenantAdminService.forTenant(tenantId).getFailure(tx, eventId)`. If the method is unavailable or returns `null`, keep delegated retries disabled for that event. Store the event ID, tenant and failure token on the server. Show a redacted summary to the reviewer.
3. Before execution, recheck permissions, the receiver's durable evidence and the target revision. Unknown outcomes need investigation. If the receiver committed, report that receipt and stop.
4. Pass the approved values to `retryIfUnchanged(tx, eventId, failureToken)` in the transaction that records the approval's consumption. Roll back on errors. On `conflict`, require a new review and never substitute `retry(id)`.
5. Report “queued” only after commit. The same event ID may be delivered again. Check the receiver's receipt for downstream completion even after the publisher marks the event `SENT`.

See the [transaction example](./retry-backoff#conditional-tenant-retry) for how to separate the review and execution requests.

## Migration and operating boundaries

| Area | Consumer guidance |
| --- | --- |
| Admin timestamps (0.5.0) | Use absolute `Date` values for list and purge boundaries. Recheck any compensation for session offsets. `purgeSent()` uses a strict `processed_at < before` cutoff. |
| Coordinated shutdown (0.4.1) | `OutboxPoller`, `OutboxStopOptions`, `OutboxShutdownError`, and `OUTBOX_SHUTDOWN_INCOMPLETE` are public root exports. Stop is permanent and concurrent/repeated calls are safe. The automatic hook now rejects incomplete drain instead of logging remaining work and returning after its default 30-second deadline. |
| Required polling | `polling.enabled: false` fails module initialization with `OutboxConfigurationError` / `OUTBOX_INVALID_CONFIGURATION`, even with working LISTEN/NOTIFY. Notifications reduce latency; polling discovers backlog, due retries, and expired claims. |
| Admin cursor pagination | `listPage()` now returns v2 cursors preserving PostgreSQL microseconds. Discard saved v1 cursors and restart from the first page; unsupported cursors raise `OUTBOX_INVALID_CURSOR`. Pass `nextCursor` unchanged and keep filters stable; public `Date` fields cannot reconstruct it. |
| Configuration checks | Setup validates tenant policy/provider shapes, observability callbacks, and notification options. This does not establish external connectivity or guarantee callback behavior. |
| Database schema | The base schema remains 0.3.0. The optional trigger leaves existing `FAILED` rows untracked. A later failure after an authorized manual retry receives its own token. |
| Ordering and uniqueness | Delivery is at-least-once and has no global, aggregate, partition, or batch FIFO guarantee. `partitionKey` controls routing; `idempotencyKey` is metadata and does not create an outbox uniqueness constraint. |
| Tenant administration | Authenticate and authorize the tenant before calling `OutboxTenantAdminService.forTenant()`. `OutboxOperatorService` is privileged and global. |

The 0.3.0 cursor precision and notification-only startup behavior no longer describe the current release. Applications remaining on that version should use the [historical 0.3.0 README](https://github.com/nestarc/outbox/blob/v0.3.0/README.md).

## Reference and verification paths

- [Installation, SQL, shutdown, and complete provider registration](./installation)
- [Local handlers and callback behavior](./handling-events)
- [Broker publishers with preserved event identities](./transports)
- [Delivery lifecycle and guarantees](./how-it-works)
- [Complete quick-start application and run instructions](https://github.com/nestarc/outbox/blob/v0.5.0/examples/quick-start/README.md)
- [Version-pinned consumer fixtures](https://github.com/nestarc/outbox/tree/v0.5.0/test/packed-examples)
- [Fixture runner and database requirements](https://github.com/nestarc/outbox/blob/v0.5.0/test/packed-examples/README.md)
- [Packaged documentation map](https://github.com/nestarc/outbox/blob/v0.5.0/llms.txt)

The quick start ships complete imports, providers, models, and a consumer receipt that commits atomically with a database side effect. It uses a disposable PostgreSQL database and verifies `SENT` plus duplicate replay without sending email or contacting a broker. The packed fixture harness exercises installed-package examples with and without optional `pg`. Follow its database setup instructions; recording broker/email doubles do not verify real acknowledgements or external side-effect deduplication.
