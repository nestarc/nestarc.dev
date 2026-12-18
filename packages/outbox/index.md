---
description: "Save a NestJS order and its event in one Prisma transaction. In Outbox 0.5.0, bind an approved retry to one failed delivery and check the receiver."
---

<script setup>
import PackageVersion from '../../.vitepress/theme/components/PackageVersion.vue'
</script>

# @nestarc/outbox

`@nestarc/outbox` implements the transactional outbox pattern for NestJS, Prisma, and PostgreSQL. An order and its event commit together, so a crash after commit leaves the event available for delivery.

After [installing the module and applying the SQL migration](./installation), inject `OutboxEmitter` as `this.outbox`. In the [orders service example](./emitting-events#emit-inside-a-transaction), pass the same Prisma transaction client to both writes.

```typescript
return this.prisma.$transaction(async (tx) => {
  const order = await tx.order.create({ data: dto });
  await this.outbox.emit(tx, new OrderCreatedEvent(order.id, dto.total));
  return order;
});
```

If the transaction rolls back, neither row persists. After commit, a worker polls for events and delivers them to [local handlers](./handling-events) or [a broker](./transports). Delivery is at least once. Deduplicate by event ID and [check the receiver before retrying a failed event](/guide/retry-failed-outbox-events).

::: tip Documented release
Documented package version: <PackageVersion slug="outbox" />

These guides cover **0.5.0**. Check your installation with `npm ls @nestarc/outbox` and compare it with the [0.5.0 README](https://github.com/nestarc/outbox/blob/v0.5.0/README.md) and [release source](https://github.com/nestarc/outbox/tree/v0.5.0).

The 0.4.x schema and manual retries keep working. To approve a retry for a specific failure, [enable failure tracking](./installation#failure-tracking). Version 0.5.0 also fixes how admin reads, date filters and retention cutoffs handle PostgreSQL session time zones.
:::

For durable background execution, use the [jobs bridge](/packages/jobs/outbox-bridge). The [async delivery walkthrough](/guide/async-delivery-workflow) follows an order through Outbox, BullMQ, and a signed webhook.

Keep the reviewed **Jobs 0.4.2 + Outbox 0.4.1** combination on NestJS 10/11 and follow the [stop-before-close sequence](/packages/jobs/outbox-bridge#coordinated-shutdown). Jobs 0.4.2 declares Outbox `^0.2.1 || ^0.3.0 || ^0.4.0`, which excludes 0.5.0. The pinned version lacks the conditional retry API.

For audit events, [atomic audit delivery](/packages/audit-log/atomic-outbox) stages
`nestarc.audit.recorded.v1` in the same transaction as business and audit rows. The original example pairs Audit Log 0.9.0 with Outbox 0.4.1. The [Actions integration](/packages/actions/) also exercises Audit Log 0.9.1 with Outbox 0.5.0. Receivers deduplicate by tenant and audit ID.

## Features

- **Atomic Prisma emission** — `emit()` and `emitMany()` write outbox rows inside the same `$transaction` as business data, eliminating the application-side dual write.
- **Local or publisher delivery** — keep `@OnOutboxEvent()` handlers in the default `local` mode, or use `delivery.mode: 'publisher'` with an `OutboxPublisher` for Kafka-, RabbitMQ-, or SQS-style delivery without fake local handlers.
- **Stable event metadata** — persist tenant, aggregate, partition, idempotency, correlation, causation, headers, and occurrence-time fields with each event.
- **Handler context** — local handlers can receive `OutboxHandlerContext`, including the event id, type, tenant id, retry count, headers, and full record.
- **Admin and DLQ operations** — inspect backlog and health, list or look up records, retry failed events, mark failures, and purge old `SENT` rows through privileged `OutboxOperatorService` or fixed scopes from `OutboxTenantAdminService`.
- **PostgreSQL wakeups with required polling** — optional `LISTEN/NOTIFY` reduces delivery latency while periodic polling remains the durable recovery path; notification-only configuration is rejected.
- **Multi-instance polling** — `FOR UPDATE SKIP LOCKED` lets replicas claim different rows; renewable leases and claim tokens fence stale database completions. External side effects still require idempotency.
- **[Retry and recovery](./retry-backoff)** — fixed or exponential backoff, per-record retry limits, `FAILED` retention, and automatic recovery of stale `PROCESSING` rows.
- **Tenant propagation and isolated hooks** — resolve tenant ids at emit time, restore tenant context for local handlers, and observe lifecycle events without hook failures changing delivery state.
- **Graceful shutdown** — call `OutboxPoller.stop({ timeoutMs })` before closing Jobs or other transport dependencies. It fences new work, awaits active delivery and DB completion, and rejects an incomplete drain. See [shutdown setup](./installation#enable-graceful-shutdown).
- **Schema-free integration** — use bundled raw SQL instead of adding an outbox model to `schema.prisma`; fresh-install and unified 0.1/0.2 upgrade migrations are included.

## Investigate a failed event

Use the built-in admin API to [check a timed-out delivery and retry one event](/guide/retry-failed-outbox-events). If your support team needs a self-hosted UI, [Outbox Console](/products/outbox-console/) lets authorized operators inspect failures by tenant and review who requested a retry and why.

### Approve one failed attempt

An event can fail twice under the same ID. If a person approved the first failure, that decision must expire when the next attempt fails. The [conditional tenant retry](./retry-backoff#conditional-tenant-retry) API gives each tracked failure its own `failureToken`. The host can use [Actions](/packages/actions/) to review a proposal and commit the approval receipt and requeue together.

After commit, `applied` means the event is back in `PENDING`. A later `SENT` records a successful local dispatch or publisher acknowledgement. For downstream work, check the receiver's durable receipt by tenant and event ID before reporting success.

## Delivery modes

`local` is the backward-compatible default. It invokes registered `@OnOutboxEvent()` handlers; an event with no matching handler is marked `FAILED` so a registration mistake cannot silently lose work.

`publisher` sends the complete `OutboxRecord` to an `OutboxPublisher` and does not require local handlers. This is the mode for external brokers:

```typescript
OutboxModule.forRoot({
  prisma: PrismaService,
  delivery: { mode: 'publisher' },
  transport: KafkaPublisher,
})
```

Both modes are at-least-once. A publisher can deliver a duplicate if the process stops after the broker acknowledges the message but before the outbox row is marked `SENT`; consumers should deduplicate with the record id or an application `idempotencyKey`.

For a NestJS + Prisma + PostgreSQL consumer, [@nestarc/inbox](/packages/inbox/) stores that stable incoming identity and commits handler writes with receipt completion. Acknowledge the transport after durable acceptance, and use `context.tx` for every handler database write. See [Inbox processing](/packages/inbox/processing) for the retained-identity guarantee and external side-effect boundaries.

For capacity planning, the [benchmark guide](./benchmark) separates emission cost from
poll-to-handler latency and batch throughput. Its published results predate 0.3.0, so repeat
measurements with your installed release and handlers before choosing polling and batch settings.

## Requirements

The current published package declares these runtime ranges:

- Node.js `>=22.0.0` (maintained Node 22/24 lanes)
- NestJS `@nestjs/common` and `@nestjs/core` `^10.0.0 || ^11.0.0 || ^12.0.0`
- `@nestjs/schedule` `^4.0.0 || ^5.0.0 || ^12.0.0` (pair NestJS 12 with Schedule 12)
- `@prisma/client` `^5.0.0 || ^6.0.0 || ^7.0.0`
- PostgreSQL only; PostgreSQL 16 is the automated test baseline, and an older minimum has not been verified
- `pg` `^8.0.0` for the built-in `LISTEN/NOTIFY` client; the Prisma 7 PostgreSQL adapter also needs `pg`, even when wakeups are disabled
- `reflect-metadata` `^0.1.13 || ^0.2.0`

## Start here

- [Installation and database migration](./installation)
- [Agent usage guide and 0.5.0 migration checks](./agent-guide)
- [Emitting events](./emitting-events)
- [Handling local events](./handling-events)
- [Transport adapters](./transports)
- [Generated API reference](/api/outbox/)
- [Runnable quick-start application](https://github.com/nestarc/outbox/tree/v0.5.0/examples/quick-start)
