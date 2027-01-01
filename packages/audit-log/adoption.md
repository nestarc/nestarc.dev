---
title: Adopt Audit Logging One Workflow at a Time
description: "Add @nestarc/audit-log 0.9.1 to an existing NestJS app: start with one manual event or Prisma model, then opt into atomic Outbox delivery when needed."
---

# Adopt one workflow at a time

Start with an existing NestJS and Prisma application. Choose a manual business event on PostgreSQL or SQL Server for explicit activity such as “role changed”; choose PostgreSQL automatic tracking when you need field-level diffs. The example below uses PostgreSQL. See [SQL Server](./sql-server) for its setup and supported scope.

Still deciding what to record first? [Start with one business event](/blog/nestjs-audit-log-first-business-event) walks through a role-change use case and what to verify before expanding coverage.

| Start with | Change in your app | Result |
| --- | --- | --- |
| [One business event](#log-one-business-event) | Use `withManualTransaction()` with a bound `log`, or add `audit.log(input, tx)` to an existing transaction | Your event name and metadata |
| [One Prisma model](#track-one-prisma-model) | Configure an audited client and use `withAuditTransaction()` on its write path | Automatic before/after field changes |

Want to try both first? [Run the downloadable example](./quickstart). It verifies actor, tenant, masking, role changes, and rollback.

## Prepare the shared configuration

Install the published version in your existing app:

```sh
npm install --save-exact @nestarc/audit-log@0.9.1
```

Keep your application's Prisma version and client setup. Follow [installation](./installation) to create the audit table and register `AuditLogModule` with your **base** Prisma client. The snippets below assume a `User` model with `id`, `tenantId`, and `role`, an injected `AuditService` named `audit`, and an authorized `userId` and `tenantId`.

`defineAuditConfig()` keeps table names, tenant policy, actor policy, and masking consistent. A manual-only configuration does not need an extension:

```typescript
import { defineAuditConfig } from '@nestarc/audit-log';
import { Prisma } from './generated/prisma/client';

export const auditConfig = defineAuditConfig({
  shared: {
    prismaModule: { Prisma },
    tableName: 'audit_logs',
    sensitiveFields: ['password'],
    actorRequired: true,
    tenantRequired: true,
    tenantResolver: () => tenantScope.getStore()?.tenantId ?? null,
  },
  module: {
    actorExtractionStage: 'interceptor',
    actorExtractor: req => ({ id: req.user?.id ?? null, type: 'user' }),
  },
});
```

Here `tenantScope` is your application-owned, authorized tenant context. Adapt the Prisma import to your generated client. Pass `auditConfig.moduleOptions` to Nest registration and `auditConfig.schemaOptions` to your setup script as shown in [installation](./installation). The factory builds options; it does not create a client, register a module, or apply database schema.

`actorExtractionStage: 'interceptor'` reads the identity after successful authentication Guards. `actorRequired` rejects an empty actor ID; it does not authenticate the request. Establish tenant context and authorize the operation before writing. Audit tenant configuration does not add tenant filters to your business queries.

## Log one business event

Keep the existing base client; no automatic extension is needed. The `withManualTransaction()` helper, introduced in 0.8.0, owns the transaction and binds the event writer to it:

```typescript
await audit.withManualTransaction(base, async ({ tx, log }) => {
  const before = await tx.user.findUniqueOrThrow({
    where: { id: userId, tenantId },
  });
  const after = await tx.user.update({
    where: { id: userId, tenantId },
    data: { role: 'admin' },
  });

  await log({
    action: 'user.role.changed',
    targetType: 'User',
    targetId: userId,
    metadata: {
      role: { before: before.role, after: after.role },
    },
  });

  return after;
});
```

The record has `source: 'manual'`, action `user.role.changed`, and your supplied before/after values in `metadata.role`. Manual logging does not calculate `changes` automatically. Your app's concurrency requirements may also need locking or stronger transaction isolation around the read and update.

The managed helper rejects commit after a caught audit failure and settles already-started log
calls before completion. Await each `log()`, use the supplied `tx` for every business write, and
keep the writer inside its callback. It rejects later writer use and nested managed helpers.

::: warning Existing caller-owned transactions
To keep an ordinary `$transaction()`, use `await audit.log(input, tx)` and propagate its errors.
Catching a JavaScript policy error inside an ordinary Prisma transaction can allow the business
change to commit. The managed helper's failure marker does not apply to arbitrary transactions.
This path requires `delivery` to be omitted. Configured Outbox delivery uses the managed helper's
bound writer and rejects public `log()` calls, including calls with an external transaction.
:::

The downloadable example's `npm run smoke:manual` checks a successful `member → admin` event, actor/tenant attribution, metadata redaction, absence of automatic rows, and rollback of a second role change and its event. See [manual logging](./manual-logging) for other events and worker context.

## Track one Prisma model

When field-level changes are useful, add an `extension` section to the same `defineAuditConfig()` call:

```typescript
extension: {
  consistency: 'atomic-required',
  trackedModels: ['User'],
  databaseMapping: { User: { tableName: 'users' } },
},
```

Use the actual database table name from your Prisma mapping (`@@map("users")` in the example). Create an audited view of the same base client:

```typescript
import { createAuditedClient } from '@nestarc/audit-log';

const audited = createAuditedClient(base, auditConfig.extensionOptions);
```

On the selected write path, replace `$transaction()` with `withAuditTransaction()` and use the callback's `tx`:

```typescript
await audited.withAuditTransaction(tx =>
  tx.user.update({
    where: { id: userId, tenantId },
    data: { role: 'admin' },
  }),
);
```

The role-change record contains `action: 'User.updated'`, `source: 'auto'`, and `changes.role: { before: 'member', after: 'admin' }`. The module continues using the base client for audit storage and queries.

Supported automatic writes and their audit rows commit or roll back together. If a tracked write fails an atomic audit policy, the helper rejects even if the callback catches that failure. Writes through a captured base client do not gain automatic coverage merely because they occur inside the callback.

Choose the manual and automatic role-change examples as separate starting paths. Adding a manual event to an automatically tracked update deliberately creates two records with different meanings.

## Verify the first record

After authorizing access to the user's history, query its tenant and target:

```typescript
const page = await audit.query({
  tenantId,
  targetType: 'User',
  targetId: userId,
  includeTotal: false,
});
```

Check the following before expanding coverage:

1. **Actor and tenant:** the recorded IDs match the authenticated operator and authorized tenant.
2. **Target and change:** the selected user has `member → admin` in `metadata.role` for manual events, or `changes.role` for automatic tracking.
3. **Masking:** sensitive values are `[REDACTED]` in the configured metadata/diff fields.
4. **Rollback:** throw an error after the write inside the transaction, then confirm both the business change and its new audit record are absent.
5. **Caught failures:** in `withManualTransaction()`, catch a rejected bound `log()` call and confirm earlier business writes still roll back. If using a caller-owned transaction, propagate the error.
6. **Access:** reject unauthorized history requests before calling `query()`. A tenant filter is a query scope, not authorization.

The [Quick Start assertions](./quickstart#verify-both-adoption-paths) are a starting point for your own integration tests.

## Cover the next write path deliberately

Inventory API handlers, jobs, scripts, and related-model writes that change the chosen model. For workers, use `AuditContext.runAs()` with a stable actor ID and establish the authorized tenant context separately; `runAs()` only supplies the actor.

| Boundary | What to review |
| --- | --- |
| Nested writes | Use explicit supported operations for tracked children; untracked parents can still contain tracked nested writes. |
| Bulk writes | Atomic `createMany`, `updateMany`, `createManyAndReturn`, and `updateManyAndReturn` are rejected. Use bounded explicit writes in the helper; `deleteMany` has a record cap. |
| Base client, raw SQL, database cascades | These bypass automatic tracking. Inventory them before claiming complete model coverage. |
| Exclusions | Untracked models and `@NoAudit()` paths do not generate automatic records. Explicit manual events remain explicit calls. |
| Best-effort | It is non-atomic and may retain success records or stale transaction-local diffs after rollback. |

Review the [automatic tracking contract](./auto-tracking) for supported operations. For [tenant-scoped deletes and restores](./auto-tracking#atomic-soft-delete-lifecycle), use soft-delete 0.7.7 with tenancy 0.18.0 and audit-log 0.9.1 on NestJS 10/11 and Prisma 6/7.

Once the first workflow is verified, add [history queries](./query-api), [Atomic Outbox Delivery](./atomic-outbox), [exports](./streaming-export), or [retention](./retention) as needed on PostgreSQL. SQL Server supports the history-query path; automatic tracking, Outbox delivery, scan/export, and retention remain unsupported.
