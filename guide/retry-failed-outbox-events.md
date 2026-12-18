---
title: "How to retry a failed outbox event in NestJS"
description: "Check receiver receipts after a timeout, retry a failed event manually or with Actions and Outbox 0.5.0, then confirm the report revision."
---

# How to retry a failed outbox event in NestJS

The reporting service timed out while handling `report.updated`. The worker exhausted its retries and the PostgreSQL outbox row now says `FAILED`. Did the report change? The receiver may have committed the update just before the connection dropped.

Use the original event ID, an authorized tenant and the receiver’s processing records. The [Outbox 0.5.0 admin API](/packages/outbox/) supports both an operator’s manual retry and a [retry approved for a specific failure](#approved-retry). If you use the [Jobs 0.4.2 bridge](/packages/jobs/outbox-bridge), keep its pinned Outbox 0.4.1 and follow the manual path.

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

Choose one path after confirming a rollback, checking the revision and restoring service. An event retains its ID across attempts, so an approval tied to a particular failure also needs a failure token.

### Manual retry by an operator

Have the host verify retry permission and record the operator and reason. Use the same tenant scope and original event ID. This call retries whichever failure is current when the update runs.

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

### Retry with human approval {#approved-retry}

For a delegated retry, use [Actions](/packages/actions/) with Outbox 0.5.0 and [enable failure tracking](/packages/outbox/installation#failure-tracking). An existing `FAILED` row has no token when you apply the migration. Keep it in the manual process.

1. The host calls `scope.getFailure(tx, eventId)` in a short transaction. Stop on `null`. Save the tenant, event ID, `failureToken`, report ID and revision on the server. Give the agent an opaque failure ID to propose for review.
2. An authenticated reviewer checks the report revision and rollback evidence. Close database transactions while waiting for a decision.
3. A trusted worker rechecks the grant, approval and receiver evidence. Pass the approved values to `scope.retryIfUnchanged(tx, eventId, failureToken)` in the same transaction that records execution. On `conflict`, roll back and review the current failure. Never fall back to `retry(eventId)`.
4. Report the event as queued once `applied` commits. If the response is lost, [look up the action receipt](/packages/actions/approval#recover-a-lost-response) with `actions.get(actor, actionId)` under the original delegation before deciding whether more work is needed.

The [conditional retry example](/packages/outbox/retry-backoff#conditional-tenant-retry) shows both transactions. The [Actions recovery test](https://github.com/nestarc/actions/blob/v0.1.0-alpha.0/test/consumers/recovery.cjs) follows this report through two approvals, a second failure and a lost acknowledgement. Its receiver records evidence in the same PostgreSQL database. For a separate receiving service, reconcile its durable records before authorizing a retry.

## 4. Verify the business result

`SENT` means the configured publisher or local handlers completed. For a broker, follow the event ID through the consumer and verify the expected report revision. If the receiver committed but the acknowledgement was lost, the sender can still show `FAILED`. Reconcile that receipt with the report owner. If a new attempt failed, its new token invalidates the earlier approval.

Teams using a self-hosted UI can [review the Outbox Console workflow](/products/outbox-console/) for tenant selection, retry reasons and request history. If the console leaves a request unresolved, look up its original request ID under **확인 필요** using the same account and tenant.
