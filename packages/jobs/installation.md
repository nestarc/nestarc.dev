---
title: "Set Up NestJS Jobs and BullMQ Workers"
description: "Install @nestarc/jobs 0.4.2, select the in-memory or BullMQ backend, register a NestJS handler, and verify that your worker completes its first job."
---

# Install NestJS Jobs and Run Your First Worker {#installation}

Use the in-memory backend to run a handler in one Nest process with tenant-weighted scheduling. Choose BullMQ when jobs need to survive process restarts or run on separate workers connected to Redis. Both setups below register the same `deliverWebhook` handler. The examples use [Jobs 0.4.2](https://github.com/nestarc/jobs/blob/v0.4.2/CHANGELOG.md).

## 1. Install

```bash
npm install --save-exact --strict-peer-deps @nestarc/jobs@0.4.2
```

If you use the BullMQ backend, review the [BullMQ dependency notes](#bullmq-dependencies) first.

```bash
npm install --save-exact --strict-peer-deps bullmq@5.81.6
```

If you use the first-party outbox publisher, follow the [Outbox bridge setup](./outbox-bridge) for the matching Schedule and Prisma peers.

```bash
npm install --save-exact --strict-peer-deps @nestarc/outbox@0.4.1
```

Jobs 0.4.2 declares Outbox `^0.2.1 || ^0.3.0 || ^0.4.0`. The bridge examples use Outbox 0.4.1 for its public drain API. Keep periodic polling enabled and follow [coordinated shutdown](./outbox-bridge#coordinated-shutdown) when both modules share a process.

Peer expectations:

- Node.js `^22.0.0 || ^24.0.0`
- NestJS `^10` or `^11`
- BullMQ `^5.76.2` when using `forBullMQ()`
- `@nestarc/outbox ^0.2.1 || ^0.3.0 || ^0.4.0` when using `createOutboxJobsPublisher()`
- `reflect-metadata`
- `rxjs`

### BullMQ dependencies {#bullmq-dependencies}

For BullMQ 5.81.6, merge this entry into your root `package.json` before installing with npm. It selects the [patched semver release](https://github.com/advisories/GHSA-rfgr-cjwv-66j6). Check the resolved versions with `npm ls bullmq semver cron-parser`.

```json
{
  "overrides": {
    "bullmq@5.81.6": { "semver": "7.8.6" }
  }
}
```

The [cron-parser advisory](https://github.com/advisories/GHSA-r9w7-75q6-r884) remains open for this version of BullMQ. Keep repeat patterns in trusted application configuration. Avoid accepting cron expressions from request payloads. Forcing cron-parser 5 breaks the scheduler because BullMQ 5 uses the older `parseExpression` API. Review the Jobs peer range and repeat scheduling when upgrading BullMQ.

## 2. Declare a handler

Any singleton Nest provider method decorated with `@JobHandler(jobType)` is discovered during application bootstrap, after providers are constructed and their `onModuleInit()` hooks have completed.

```ts
import { Injectable } from '@nestjs/common';
import { JobHandler } from '@nestarc/jobs';

@Injectable()
export class WebhookHandler {
  @JobHandler('deliverWebhook')
  async handle(
    payload: { url: string },
    ctx: { tenantId?: string },
  ): Promise<void> {
    // do work
  }
}
```

Request-scoped and transient handlers, including singleton handlers with a request-scoped dependency tree, fail explicitly during bootstrap. Use `HandlerRegistry.register()` when handler resolution must be managed dynamically. If no handler is registered for an enqueued job type, the library throws `jobs_handler_not_found`.

## 3a. Register the in-memory backend

```ts
import { Module } from '@nestjs/common';
import { JobsModule } from '@nestarc/jobs';
import { WebhookHandler } from './webhook.handler';

@Module({
  imports: [
    JobsModule.forInMemory({
      jobTypes: ['deliverWebhook'],
      fairness: { defaultWeight: 1, minSharePct: 0.1 },
      concurrency: { tenantCap: 10 },
    }),
  ],
  providers: [WebhookHandler],
})
export class AppModule {}
```

Workers start automatically after application-bootstrap handler discovery completes. Work queued before `app.init()` remains queued until handlers are registered. This backend is single-process — use it for a single-replica service, local dev, and tests.

## 3b. Register the BullMQ backend

```ts
import { readFileSync } from 'node:fs';
import { Module } from '@nestjs/common';
import { BullMQBackend, JobsModule } from '@nestarc/jobs';
import { WebhookHandler } from './webhook.handler';

const redisHost = process.env.REDIS_HOST!;
const backend = new BullMQBackend({
  namespace: 'acme',
  connection: {
    host: redisHost,
    port: Number(process.env.REDIS_PORT ?? 6380),
    username: process.env.REDIS_USERNAME,
    password: process.env.REDIS_PASSWORD,
    tls: {
      ca: readFileSync(process.env.REDIS_CA_FILE!),
      servername: redisHost,
      rejectUnauthorized: true,
    },
  },
  workerConcurrency: 10,
});

@Module({
  imports: [
    JobsModule.forBullMQ({ backend, jobTypes: ['deliverWebhook'] }),
  ],
  providers: [WebhookHandler],
})
export class AppModule {}
```

This is the production connection shape. Use a workload-specific Redis ACL user and trusted CA; omit `tls` only for an explicitly local/test instance that does not cross a host or container trust boundary. `JobsModule.forBullMQ()` automatically drains active work and closes the worker, queue, and Redis connections during Nest teardown. For a Jobs-only process, call `app.enableShutdownHooks()` during bootstrap when `SIGTERM` must trigger that lifecycle. A process with an Outbox poller instead needs the application-owned [stop-before-close sequence](./outbox-bridge#coordinated-shutdown).

Both backends require Nest application bootstrap to finish before consumers start. In tests or standalone contexts, call `await app.init()`; `TestingModule.compile()` alone constructs providers but intentionally does not begin job consumption.

`JobsModule.forBullMQ()` registers every declared job type while building the module, so consumption and `getJob()` lookup survive restart for those queues. BullMQ supports `scheduledFor`, package backoff policies, persisted context/metadata, and Redis-backed idempotency/dedupe. Fairness controls, handler timeout, durable transition history, manual drain, and service-level DLQ helpers remain unavailable.

## 4. Enqueue a job

```ts
import { Injectable } from '@nestjs/common';
import { JobsService } from '@nestarc/jobs';

@Injectable()
export class OrdersService {
  constructor(private readonly jobs: JobsService) {}

  async createOrder(dto: CreateOrderDto, tenantId: string) {
    const order = await this.saveOrder(dto);
    await this.jobs.enqueue(
      'deliverWebhook',
      { url: order.webhookUrl },
      { context: { tenantId } },
    );
    return order;
  }
}
```

`EnqueueOptions`:

| Field | Type | Notes |
| --- | --- | --- |
| `jobId` | `string` | Explicit public job ID; empty values are rejected |
| `context` | `JobContext` | Captured at enqueue, restored before the handler runs |
| `delay` / `delayMs` | `number` | Delay in milliseconds |
| `scheduledFor` | `Date` | Absolute target time on both backends; takes precedence over relative delay |
| `attempts` | `number` | Total attempts; defaults to `1`, so retries are opt-in |
| `backoff` | `BackoffPolicy` | Fixed/exponential delay with optional jitter; supported on both backends |
| `timeoutMs` | `number` | In-memory only; cooperative handler timeout through `ctx.signal` |
| `idempotencyKey` | `string` | Stable, job-type-scoped identity; Redis-backed on BullMQ |
| `dedupe` | `DedupeOptions` | Job-type-scoped global or tenant policy; Redis-backed on BullMQ |
| `metadata` | `Record<string, unknown>` | Stored with the job and included in lifecycle events on both backends |

`scheduledFor` takes precedence over `delayMs`, which takes precedence over `delay`; past targets run immediately. `enqueue()` keeps returning the job ID for compatibility. Use `enqueueDetailed()` on either backend when you need to distinguish a newly created job from a deduped result. Tenant-scoped dedupe requires `context.tenantId`.

To verify the first run, keep the ID returned by `enqueue()` and look it up with `jobs.getJob(jobId)` after the handler finishes. A successful handler yields `status: 'succeeded'`. If the job stays queued, check that the consuming Nest application finished bootstrap and that its module declares `deliverWebhook`. With BullMQ, also check that a worker is running against the same Redis instance and namespace.

Identity keys are scoped to a job type. Dedupe defaults to global scope (across tenants of that type) and `until_completed` mode. `while_active` releases only when the job reaches a terminal state; `until_completed` starts its optional TTL at that terminal transition. Conflicting supplied identities fail with `jobs_identity_conflict`.

## 5. Inspect lifecycle and exhausted jobs

```ts
const jobId = await jobs.enqueue('deliverWebhook', payload, {
  context: { tenantId },
  scheduledFor,
  attempts: 5,
  backoff: {
    type: 'exponential',
    delayMs: 1_000,
    maxDelayMs: 60_000,
  },
  idempotencyKey: deliveryId,
  dedupe: {
    key: `delivery:${deliveryId}`,
    scope: 'tenant',
    mode: 'until_completed',
  },
  metadata: { deliveryId },
});

const record = await jobs.getJob(jobId);
```

The same schedule, retry/backoff, idempotency, dedupe, context, and metadata options work on BullMQ. Registered job-type queues are opened during module creation, so `getJob()` can find persisted records after restart without waiting for a new enqueue. Undeclared queues are not discovered by scanning Redis.

Register `events.onEvent` in the module options to observe normalized lifecycle events, including persisted metadata. Only the in-memory backend supports `timeoutMs`, transition history, and DLQ administration:

```ts
const history = await jobs.getJobHistory(jobId);
const failed = await jobs.listDeadLetters({ type: 'deliverWebhook' });
```

On BullMQ, `getJobHistory()`, `timeoutMs`, and DLQ helpers fail with `jobs_capability_unsupported`. An exhausted BullMQ job reports `status: 'failed'`, not the in-memory-only `dead_letter` state.

## 6. Plug in context (optional)

If you already have an ALS-based tenancy or request context, wire it through `contextExtractor` / `contextRunner` so handlers see the same context as the enqueue site:

For `@nestarc/tenancy`, use its exported `TenancyContext` API and require a trusted tenant on both sides:

```ts
import { JobsModule } from '@nestarc/jobs';
import { TenancyContext } from '@nestarc/tenancy';

const tenancyContext = new TenancyContext();

JobsModule.forInMemory({
  jobTypes: ['deliverWebhook'],
  contextExtractor: () => {
    const tenantId = TenancyContext.getCurrentTenantId();
    if (!tenantId) throw new Error('Tenant context is required');
    return { tenantId };
  },
  contextRunner: async (ctx, fn) => {
    if (!ctx.tenantId) throw new Error('Tenant context is required');
    return tenancyContext.run(ctx.tenantId, fn);
  },
});
```

This restores the tenant in AsyncLocalStorage. Configure the tenancy-aware Prisma client and PostgreSQL RLS separately; see [Context Propagation](./context-propagation).

Payload and context roots must be plain objects. Root arrays, primitives, functions, built-ins such as `Date`/`Map`, and class instances are rejected before enqueue. Nested arrays and JSON values are supported; valid nested Dates become ISO strings in 0.4. Payload keys `__nestarcCtx` and `__nestarcJob` are reserved.

## 7. Upgrade an existing 0.2 BullMQ deployment

Do not run 0.2 and 0.3 producers or workers against the same queues. Stop every 0.2 process, deploy 0.3 everywhere, and resume only after the coordinated cutover. Version 0.3 can read work already queued by 0.2, but that backward-read support does not make mixed-version rolling operation safe.

BullMQ namespace values may no longer contain `.`. Drain or explicitly migrate queues that use a dotted namespace, then choose a dot-free namespace before starting 0.3. Dots in declared job types remain supported.

## 0.4 configuration checklist

Choose BullMQ `role: 'producer' | 'worker' | 'both'` (`both` by default). Producers require no handlers; consuming roles fail bootstrap if intended handlers are missing unless explicit `dynamicRegistration: true` is configured. A worker-only service rejects enqueue.

For in-memory execution, configure `concurrency.poolSize`, `tenantCap`, and `typeCap`; the pool now defaults to 10 rather than serial execution. `shutdown.timeoutMs` defaults to 30 seconds and incomplete drain is an error. Payload/context/metadata now follow portable JSON semantics, including nested Date-to-ISO conversion. See [the 0.4 migration](./backends#upgrading-to-0-4) before upgrading custom backends or shutdown code.
