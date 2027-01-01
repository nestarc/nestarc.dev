---
title: "Retries, Replay, and Tenant Operations"
description: "Operate Inbox 0.2.2 workers with durable retries, version-checked DEAD requeue, explicit replay, tenant-bound administration, PostgreSQL RLS, and payload retention."
---

# Operate Inbox Workers and Recovery

Inbox 0.2.2 stores processing state in PostgreSQL. Operators inspect retained receipts, recover DEAD work after correcting a failure, and explicitly replay completed messages when the business operation permits another execution.

## Configure workers and retries

The worker is opt-in. Register handlers and set `worker.enabled: true` as shown in [installation](./installation). Defaults favor short database transactions; all durations below are milliseconds.

| Option | Default | Purpose |
| --- | --- | --- |
| `worker.enabled` | `false` | Start polling on application initialization. |
| `worker.consumers` | Registered handler names | Restrict claims and recovery to owned consumers. |
| `worker.concurrency` | `4` | Maximum claimed active records; upper bound 100. |
| `worker.pollIntervalMs` | `1000` | Delay between polling opportunities. |
| `worker.leaseMs` | `30000` | Database claim lifetime. |
| `worker.heartbeatIntervalMs` | `5000` | Renewal interval; must be less than half the lease duration. |
| `worker.transactionTimeoutMs` | `10000` | Handler transaction deadline. |
| `worker.transactionMaxWaitMs` | `5000` | Wait to acquire a Prisma transaction connection. |
| `worker.lockTimeoutMs` | `1000` | Database lock-wait bound. |
| `worker.shutdownTimeoutMs` | `15000` | Bounded drain on shutdown. |
| `worker.maxAttempts` | `8` | Claims per retry cycle, including the first attempt and crashes. |
| `worker.retryBaseMs` / `worker.retryMaxMs` | `1000` / `300000` | Exponential delay cap before full jitter. |
| `maxPayloadBytes` | `262144` | Accepted JSON payload limit in UTF-8 bytes. |
| `maxPendingMessages` | Unset | Optional approximate backlog admission limit. |

Each claim consumes an attempt before the handler runs. Ordinary failures schedule a persisted retry with capped exponential backoff and full jitter. `InboxPermanentError`, invalid handler payloads, unsupported schemas, and exhausted attempts become **DEAD**. Error details are redacted before persistence and observation.

Renewal succeeds only for an owned, unexpired lease. If a newer worker has taken over, the old completion cannot commit its business writes. If a completion commit response is lost, Inbox reads the receipt before choosing a failure transition; an unavailable reconciliation read leaves recovery to the lease rather than overwriting a potentially completed record.

Provision pool connections for admission, heartbeats, and control queries in addition to handler transactions. Inbox reuses the application's Prisma pool. Increasing concurrency can increase pool pressure, so measure with the application's actual workload.

For explicit bounded execution, `InboxService.initialize()` checks the schema, `runOnce()` processes a batch, and `close()` stops the worker. The Nest module handles initialization and shutdown automatically. Close the Nest application before disconnecting Prisma, enable shutdown hooks for operating-system signals, and allow the process manager enough time for application cleanup.

## Inspect and requeue DEAD messages

Inject `InboxAdminService` into an authorized operator service, then bind the scope from authenticated context. In this example `admin` is that injected instance; `operatorId` and `authenticatedTenantId` come from the application's authorization layer:

```typescript
const tenant = admin.forTenant(authenticatedTenantId);
const page = await tenant.list({ status: 'DEAD', limit: 50 });
const item = await tenant.get(recordId);

if (item?.status === 'DEAD') {
  await tenant.requeue({
    id: item.id,
    expectedVersion: item.rowVersion,
    reason: 'Handler corrected and deployed',
    actor: operatorId,
  });
}

const stats = await tenant.stats();
```

`list()` returns `records` and `nextCursor`; pass the cursor with the same filters to continue. Listing order does not imply processing order. Statistics count retained records and include oldest pending work, so large histories have query costs.

Requeue requires a DEAD record and its observed version. Stale or concurrent mutations fail with `InboxStateConflictError`. It preserves identity, payload, claim token, lifetime attempts, and requeue history, while resetting the current retry-cycle budget. It cannot reset a COMPLETED record.

`forGlobal()` selects intentional global records; it does not select every tenant. `InboxPrivilegedAdminService` exposes cross-tenant operator capabilities only when `privilegedAdmin: true` is configured. With `forRootAsync`, that opt-in is a top-level registration option beside `imports`, `inject`, and `useFactory`, not part of the factory result. Keep that surface in an authorized control-plane application.

## Replay a completed message explicitly

Replay creates a **new PENDING receipt** and preserves the original completion and identity. It deliberately permits another business execution. Deploy a matching target handler whose business semantics allow reprocessing, such as a projection rebuild:

```typescript
const tenant = admin.forTenant(authenticatedTenantId);
const original = await tenant.get(originalId);

if (original?.status === 'COMPLETED') {
  const replay = await tenant.replay({
    id: original.id,
    expectedVersion: original.rowVersion,
    requestId: persistedOperatorRequestUuid,
    targetConsumer: 'orders.projection.rebuild.v1',
    actor: operatorId,
    reason: 'Rebuild the projection with the corrected handler',
  });
  // replay.kind: accepted or duplicate; replay.record: the replay receipt.
}
```

Generate and persist one UUID for each intended operator request, then reuse it after timeouts. It is unique within the source tenant/global scope. Reusing that UUID with changed arguments throws `InboxReplayConflictError`; retrying the same request returns its existing replay receipt even after payload cleanup.

A new replay request requires the retained COMPLETED payload and observed source version. Payload mutation is unsupported, and replay does not create the destination handler. Business uniqueness and external effects still need their own idempotency contracts. `record.replay` and `context.replay` expose the original inbox ID, source version, request ID, actor, reason, and request time; payload cleanup preserves that lineage.

## Tenant context and PostgreSQL RLS

Inbox works without [Tenancy](/packages/tenancy/). Inbox 0.2.2 supports Tenancy 0.16.x from 0.16.2 and [Tenancy 0.18.x](#tenancy-018).

For either integration, authorize the tenant before `accept()` and derive the scope from trusted routing. Use the application's **raw Prisma client** for Inbox. The adapter sets the tenant with transaction-local `set_config` on the existing handler transaction. Make all business writes through `context.tx`. Commit or rollback clears the setting.

Provision RLS policies on application tables using the same setting key. Use a non-owner, non-superuser role with `NOBYPASSRLS`. Workers own Inbox control tables. Global messages are permanently rejected by default. Explicit `global: 'shared'` permits shared-table work with an empty tenant setting and still enforces RLS.

Custom `handlerContext(context, next)` wrappers must invoke and await `next()` exactly once. Skipping or repeating it, swallowing a handler failure, or starting canceled work cannot produce successful completion.

### Keep Tenancy 0.16.x

In `InboxModule.forRootAsync`, import your configured Tenancy module and inject `TenancyService`. On 0.16.x, create the context with `new TenancyContext()` to share the service's async-local storage. See the [0.2.0 wiring](https://github.com/nestarc/inbox/blob/v0.2.0/docs/usage.md#tenant-context-in-the-handler-transaction) and the [0.2.2 example with both registration paths](https://github.com/nestarc/inbox/blob/v0.2.2/examples/README.md#tenancy-and-http-idempotency-composition).

If Tenancy 0.16.2 reports TS2307 for `@opentelemetry/api` with `skipLibCheck: false`, add `@opentelemetry/api@1.9.0` to the test app's development dependencies. Tenancy 0.18.0 checks its declarations without that package.

### Use Tenancy 0.18.0 with Inbox 0.2.2 {#tenancy-018}

The optional peer range is `^0.16.2 || ^0.18.0`. It excludes 0.17.x. Use Node `^22.23.4 || ^24.22.1`, NestJS `^11.2.8` and Prisma `^7.10.1`. If upgrading from 0.16.x, [migrate interactive transactions](/packages/tenancy/migration#migrate-interactive-transactions-on-0-16-7) before switching Tenancy. Inbox keeps SQL schema v2.

From your application directory, install both packages with strict peer checks enabled.

```bash
npm install --strict-peer-deps --save-exact @nestarc/inbox@0.2.2 @nestarc/tenancy@0.18.0
npm ls @nestarc/inbox @nestarc/tenancy
```

In the [orders example](./installation#_3-register-a-handler-and-ingress-service), keep `prisma` and `orderCreated`. Replace the existing `InboxModule.forRoot(...)` entry with `inboxModule` below. Reuse the `tenancyModule` you configured with `TenancyModule.forRoot(...)` or `forRootAsync(...)`.

```typescript
import { createInboxTenancyContext } from '@nestarc/inbox';
import { TenancyContext, TenancyService } from '@nestarc/tenancy';

const inboxModule = InboxModule.forRootAsync({
  imports: [tenancyModule],
  inject: [TenancyContext, TenancyService],
  useFactory: (context: TenancyContext, tenancy: TenancyService) => ({
    prisma,
    handlers: [orderCreated],
    handlerContext: createInboxTenancyContext({ context, tenancy }),
    worker: { enabled: true },
  }),
});
```

To check the same Inbox tarball with Tenancy 0.16.2 and 0.18.0, start Docker and run `npm ci` followed by `npm run test:tenancy` in the [Inbox v0.2.2 checkout](https://github.com/nestarc/inbox/tree/v0.2.2). Repeat the checks against your application policies in a test database. A handler for tenant A must see only A's rows. A write to B must fail and roll back earlier writes in that transaction. Reuse the connection after both commit and rollback and check that no tenant remains set. [한국어 안내](/ko/packages/inbox/#tenancy-018)

## Retain deduplication while cleaning payloads

Inbox 0.2.2 clears a completed payload only when `completed_at < before`, regardless of the PostgreSQL session time zone. A message completed exactly at the cutoff keeps its payload. Inbox also returns consistent `Date` values for receipts, replay requests and `stats().oldestPendingAt`.

**Upgrading from 0.2.0?** With Prisma’s PostgreSQL adapter 7.10.1, use UTC sessions for cleanup until you upgrade. If you adjusted the cutoff to compensate for a time zone offset, remove the adjustment before resuming cleanup on 0.2.2. The upgrade cannot restore cleared payloads.

Completed-payload cleanup is an explicit operator action:

```typescript
await admin.forTenant(authenticatedTenantId).purgeCompletedPayload({
  before: new Date('2026-01-01T00:00:00Z'),
  limit: 100,
});
```

Choose the cutoff from your retention policy. Cleanup removes eligible COMPLETED payloads and preserves identity, fingerprint, and replay lineage. It leaves PENDING, PROCESSING, RETRYABLE, and DEAD payloads intact. Retained receipts continue deduplicating old redeliveries, but a new replay requires a retained source payload.

The [0.2.0 retention measurements](https://github.com/nestarc/inbox/blob/v0.2.0/docs/benchmarks/2026-10-28-sustained-local.md#retention-guidance) confirmed retained fingerprints and duplicate handling after payload cleanup. Logical payload bytes fell to zero, but physical relation allocation did not shrink after ordinary vacuum. Use bounded cleanup batches and measure table, index, and WAL growth; retained receipts and indexes still require capacity.

Manually deleting receipts ends that deduplication history. Restoring an older database backup also restores an older history, so recovery planning must account for possible redelivery of previously processed identities.

## Monitor the processing outcome

The optional `observer(event)` receives bounded, redacted accepted, duplicate, completed, retry, dead, lease-lost, and infrastructure-error observations. Observers are best-effort and are not a durable audit trail.

Monitor backlog age, DEAD count, database pool pressure, and processing delay. Avoid tenant IDs or message IDs as high-cardinality metric labels. A consumer without an active owner can accumulate pending work even while ingress succeeds.

`maxPendingMessages` is approximate under concurrency and is not a strict quota. Duplicate acceptance remains valid at the limit. Admission rejection or database exhaustion must remain failed acceptance, never a success acknowledgment.

## Operational validation {#operational-validation}

The [0.2.2 release workflow](https://github.com/nestarc/inbox/actions/runs/53090850904) tested the same package on Node 22 and 24 with PostgreSQL 16 and 18, both without Tenancy and with Tenancy 0.16.2 and 0.18.0. The operational recovery job ran on Node 24 with PostgreSQL 16.

Version 0.2.0 introduced repeatable fault checks in the [release validation](https://github.com/nestarc/inbox/blob/v0.2.0/docs/validation.md). These checks exercise specific failure and recovery boundaries:

| Scenario | Verified scope |
| --- | --- |
| TCP disconnect and blackhole | Handler transaction rollback and recovery through the same Prisma client; the blackhole fixture explicitly configures driver query and connection timeouts. |
| Pool pressure | Failed admission and claims while connections are occupied, then redelivery and processing after the pool becomes available. |
| SIGTERM | Real process drain, bounded interruption of a stalled handler, and subsequent worker recovery. |
| PostgreSQL standby promotion | Receipt preservation and abandoned-claim recovery after confirming the standby has replayed the tested WAL position. |
| Tablespace exhaustion | SQLSTATE `53100` in a bounded business tablespace, transaction rollback, and retry after space is freed. |
| RabbitMQ restart | Unacknowledged redelivery, persistent retry/TTL routing, transport retry exhaustion and DLQ, and persisted Inbox handler retries. |

The [database scenarios](https://github.com/nestarc/inbox/blob/v0.2.0/docs/db-operations.md) do not establish zero data loss for arbitrary asynchronous failover. The application reconnects to a promoted endpoint after confirmed WAL replay; infrastructure still owns endpoint routing, replication durability, and fencing. The disk-full fixture exhausts a 16 MiB business tablespace while leaving Inbox state storage available. WAL or system-volume exhaustion needs separate validation.

The [broker scenarios](https://github.com/nestarc/inbox/blob/v0.2.0/docs/broker-recovery.md) use a single RabbitMQ node with classic queues, persistent messages, publisher confirms, and manual ACKs. Transport DLQ contains messages rejected before Inbox acceptance; Inbox DEAD contains accepted messages whose processing failed. Cluster partitions, quorum queues, production reconnect policy, Kafka rebalances, and AWS SQS remain deployment-specific checks.

The [concurrent-ingress measurements](https://github.com/nestarc/inbox/blob/v0.2.0/docs/benchmarks/2026-10-28-sustained-local.md) also record shared-pool pressure, hot/cold tenant completion latency, retries, and retention. Each run lasts about 214 seconds on a local Docker VM. Its offered rate is not a maximum-throughput result, and shared-queue latency does not establish a fairness bound. Long-duration soak tests and real-service adoption are outside this evidence.

Use the [application testing helpers](./testing) for your own receipt and business-effect assertions. To reproduce the upstream fault suites, use the versioned Inbox repository with its repository and example dependencies installed and Docker running:

```bash
npm run test:operations
npm run test:operations:database
npm run test:broker-recovery
```

These commands create disposable database and broker fixtures; run them in the Inbox repository. Validate the application's production driver timeouts, workload, infrastructure, and recovery procedures separately.

See the [processing contract](./processing), [API reference](/api/inbox/), and [0.2.0 usage guide](https://github.com/nestarc/inbox/blob/v0.2.0/docs/usage.md) for the full signatures and recovery rules.
