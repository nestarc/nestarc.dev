---
title: "How to retry a failed outbox event in NestJS"
description: "Check a receiver after a timeout, retry one FAILED event with the tenant-scoped @nestarc/outbox API, and verify the result in PostgreSQL and the receiving service."
---

# How to retry a failed outbox event in NestJS

The reporting service timed out while handling `report.updated`. The worker exhausted its retries and the PostgreSQL outbox row now says `FAILED`. Did the report change? The receiver may have committed the update just before the connection dropped.

This guide uses the admin API included in [@nestarc/outbox 0.4.1](/packages/outbox/). You need an authorized tenant, the original event ID and access to the receiver’s processing records.

## 1. Inspect the event within one tenant

Have your NestJS host authenticate the operator and authorize access to the tenant. Use the tenant ID from that decision and validate the event ID as a UUID. Retrieve the record on the server and keep the payload, headers and raw errors out of incident tickets.

```typescript
import { OutboxTenantAdminService } from '@nestarc/outbox';

const scope = app.get(OutboxTenantAdminService).forTenant(authorizedTenantId);
const event = await scope.getById(eventId);

if (event?.status !== 'FAILED' || event.eventType !== 'report.updated') {
  throw new Error('Stop and review the selected event.');
}
```

A missing result can mean the ID belongs to a different tenant. Stop there. If the row is `PENDING` or `PROCESSING`, follow the [worker and retry schedule](/packages/outbox/retry-backoff) before taking further action.

## 2. Check the receiver before retrying

Find the receipt for this tenant and event ID. A receipt proves completion only if the receiver committed it with the report update. See the [transactional inbox pattern](/packages/inbox/) for one way to do this.

| What you find | Next action |
| --- | --- |
| The receiver committed the report update | Record the evidence and reconcile the failed delivery with the service owner. Avoid replaying the update. |
| The previous attempt rolled back | Fix the timeout and confirm the receiver deduplicates repeated deliveries of the original ID. |
| Evidence is missing or contradictory | Pause. Ask the receiver owner to check the report version and processing records. |

For a report with multiple revisions, also check whether a later revision already arrived. The receiver must reject stale updates even when their event IDs are unique.

## 3. Retry the original event once

After confirming a rollback, checking the revision and restoring service, have the host verify retry permission. Record the operator and reason, then use the same tenant scope and original event ID.

```typescript
const result = await scope.retry(eventId);
const current = await scope.getById(eventId);
```

| `result.outcome` | How to proceed |
| --- | --- |
| `applied` | The row returned to `PENDING` and became due immediately. The worker may already have advanced it by the time you read `current`. |
| `not_found` | Check the selected tenant and ID with the operator. |
| `conflict` or `lost_claim` | Review the new state and any concurrent action before deciding what to do next. |

The retry preserves `retryCount` and clears `lastError`. If the request times out, check the event and receiver records before submitting anything else.

## 4. Verify the business result

`SENT` means the configured publisher or local handlers completed. For a broker, follow the event ID through the consumer and verify the expected report revision. If the row returns to `FAILED`, investigate the latest error before attempting another retry.

Teams using a self-hosted UI can [review the Outbox Console workflow](/products/outbox-console/?src=guide) for tenant selection, retry reasons and request history. If the console leaves a request unresolved, look up its original request ID under **확인 필요** using the same account and tenant.
