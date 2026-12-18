---
title: "Configure Outbox Retries and Backoff in NestJS"
description: "Configure retry delays, recover expired claims, and use Outbox 0.5.0 to approve one tenant's failed delivery without requeueing a later failure."
---

# Retry & Backoff

When a handler throws, the worker schedules another attempt until the event reaches its retry limit. If the event is already `FAILED`, [check the receiver before requesting a manual retry](/guide/retry-failed-outbox-events).

## Retry Flow

```
Handler throws
    │
    ├─ retry_count++
    │
    ├─ retryCount < maxRetries?
    │     ├─ yes → status=PENDING, wait for backoff delay
    │     └─ no  → status=FAILED, store last_error
    │
    └─ Next polling cycle picks up the event
       (only if backoff delay has elapsed)
```

## Backoff Strategies

### Exponential (default)

The delay doubles on every attempt:

```
delay = min(maxDelay, initialDelay * 2^(retry_count - 1))
```

With defaults (`initialDelay: 1000ms`, `maxRetries: 5`):

| Attempt | Delay |
|---------|-------|
| 1 | 1s |
| 2 | 2s |
| 3 | 4s |
| 4 | 8s |
| 5 | FAILED (attempt limit reached) |

### Fixed

The delay is constant:

```
delay = initialDelay (every attempt)
```

With `initialDelay: 1000ms`:

| Attempt | Delay |
|---------|-------|
| 1 | 1s |
| 2 | 1s |
| 3 | 1s |
| ... | 1s |

## Configuration

```typescript
OutboxModule.forRoot({
  prisma: PrismaService,
  retry: {
    maxRetries: 5,         // default: 5
    backoff: 'exponential', // 'fixed' | 'exponential' (default: 'exponential')
    initialDelay: 1000,    // default: 1000ms
    maxDelay: 86_400_000,  // default: 24 hours
  },
})
```

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `maxRetries` | `number` | `5` | Max delivery attempts before `FAILED` |
| `backoff` | `'fixed' \| 'exponential'` | `'exponential'` | Backoff strategy |
| `initialDelay` | `number` | `1000` | Base delay in ms |
| `maxDelay` | `number` | `86400000` | Maximum exponential delay in ms |

::: tip
The `maxRetries` value is stored **per-record** in the `max_retries` column at emit time. Configuration changes during rolling deployments do not affect in-flight events.
:::

## Persisted retry scheduling

Since 0.3, the next retry time is stored in `next_attempt_at` using PostgreSQL's clock when a failure is committed. Every poller claims from that same due time; differing local backoff settings do not recompute already scheduled retries. `OutboxRecord.nextAttemptAt` exposes the schedule.

`retry.maxDelay` defaults to 86,400,000 ms and caps exponential delay. The maximum permitted bound is 2,147,483,647 ms. `maxRetries` remains a per-record delivery-attempt limit.

Since 0.4.0, module initialization rejects `polling.enabled: false`. A notification at emit time cannot discover a retry that becomes due later. Periodic polling remains required.

## Lease recovery

Active callbacks renew their PostgreSQL claim lease. Recovery runs every tenth poll cycle and requeues expired claims without incrementing `retry_count`. Completion requires the original claim token and an unexpired lease; stale completions cannot overwrite newer claims.

```typescript
OutboxModule.forRoot({
  prisma: PrismaService,
  lease: {
    duration: 300_000,
    heartbeatInterval: 60_000,
    heartbeatFailureTolerance: 1,
  },
});
```

`stuckThreshold` is a deprecated alias for `lease.duration`. A hung callback with healthy heartbeats is not automatically timed out; application deadlines and unhealthy-process termination remain necessary.

## Manual Reprocessing

After checking receiver evidence, an authorized operator can retry the current failure by ID using an operator service or a fixed tenant scope. A later failure keeps the event ID. Use [conditional tenant retry](#conditional-tenant-retry) when an approval must apply to just one attempt.

```typescript
const result = await tenantAdmin.retry(eventId);
switch (result.outcome) {
  case 'applied': break;
  case 'not_found': /* missing or outside this tenant */ break;
  case 'conflict': /* state does not allow retry */ break;
  case 'lost_claim': /* concurrent transition won */ break;
}
```

Only `FAILED` rows move to `PENDING`. Retry preserves the lifetime counter, clears error/completion fields, and makes the row due now. `markFailed()` accepts only `PENDING`; admin operations never cancel an active `PROCESSING` callback. See [Admin setup](./installation#_6-operate-failed-events-with-the-admin-api).

For a tenant-scoped UI with a history of retry requests, see [Outbox Console](/products/outbox-console/).

## Conditional tenant retry {#conditional-tenant-retry}

Suppose a report delivery fails, a reviewer approves a retry and another worker retries it first. The second attempt also fails. The event ID still matches, but the first approval is now stale. With [failure tracking enabled](./installation#failure-tracking), Outbox 0.5.0 gives each failure its own `failureToken`.

Only `OutboxTenantAdminService.forTenant(trustedTenantId)` exposes these methods. The host authenticates the caller and derives the tenant. The `OutboxRetryTransaction` argument accepts an active Prisma interactive transaction or a PostgreSQL client bound to the caller's transaction. Never pass a pool or root client.

| Tenant method | Result |
| --- | --- |
| `getFailure(tx, eventId)` | An `OutboxFailure` with `id`, `tenantId`, `eventType`, `payload` and `failureToken`, or `null` when the row is unavailable or ineligible |
| `retryIfUnchanged(tx, eventId, failureToken)` | An `OutboxConditionalRetryResult` with `outcome` equal to `applied` or `conflict` |

### Review a failure

Here `admin` is an injected `OutboxTenantAdminService`. The application supplies `reviews` and its policy and receipt methods. Save the tenant, event ID and token on the server in a short transaction. Return a review ID and a redacted summary. Keep the raw payload and token out of model inputs. Close the transaction before waiting for a human decision.

```typescript
const scope = admin.forTenant(trustedTenantId);
const reviewId = await prisma.$transaction(async (tx) => {
  const failed = await scope.getFailure(tx, eventId);
  if (!failed) throw new Error('No eligible failure');
  return reviews.save(tx, {
    tenantId: failed.tenantId,
    eventId: failed.id,
    failureToken: failed.failureToken,
  });
});
```

### Execute the approved retry

In a later request, derive the tenant again. Lock the saved approval and recheck the caller's permission, the target revision and the receiver's recorded evidence. If the receiver already committed, record that outcome. If the result is unknown, investigate before requeueing.

```typescript
const scope = admin.forTenant(trustedTenantId);
await prisma.$transaction(async (tx) => {
  const approved = await reviews.lockAndAuthorize(tx, trustedTenantId, reviewId);
  await reviews.requireRetryEvidence(tx, approved);
  const result = await scope.retryIfUnchanged(tx, approved.eventId, approved.failureToken);
  if (result.outcome === 'conflict') throw new Error('Review the current failure');
  await reviews.consumeAndRecordReceipt(tx, approved);
});
```

One `UPDATE` compares tenant, ID, `FAILED` status and token. At PostgreSQL `READ COMMITTED`, only one concurrent caller can apply the same failure. A stale token, another tenant, an untracked row, missing migration or disabled trigger yields `conflict`. Malformed UUIDs and database errors throw. Roll back on error or conflict. **Never fall back to `retry()` or `retryMany()`** after a failed check.

When using [Actions](/packages/actions/), pass the handler's `ActionTransaction` through the adapter so the approval receipt and requeue share one commit. The host verifies receiver evidence and current authority. After commit, `applied` means the same event ID is due in `PENDING` with its retry count preserved. A later `SENT` records local or publisher success. Confirm downstream completion with the receiver's durable receipt and deduplicate by tenant and event ID.

## Monitoring

Query failed events to detect systemic issues:

```sql
-- Count failed events by type
SELECT event_type, COUNT(*) AS failed_count, MAX(created_at) AS latest
FROM outbox_events
WHERE status = 'FAILED'
GROUP BY event_type
ORDER BY failed_count DESC;

-- Recent failures with error messages
SELECT id, event_type, retry_count, last_error, created_at
FROM outbox_events
WHERE status = 'FAILED'
ORDER BY created_at DESC
LIMIT 20;
```
