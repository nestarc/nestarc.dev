---
description: "Diagnose tenant isolation, audit history, duplicate requests, conditional Outbox retries and lost Actions responses in NestJS and PostgreSQL."
---

# Troubleshooting

Step-by-step debugging guides for common issues. Each section starts with the **symptom you observe**, explains the **root cause**, and walks through the **fix**.

## Tenant Isolation

### npm reports `ERESOLVE` when adding Tenancy 0.18.0

Run `npm ls @nestarc/tenancy @nestarc/soft-delete @nestarc/audit-log @nestarc/inbox` to identify the installed versions. Keep strict peer checks enabled.

- **Soft-delete 0.7.6** excludes Tenancy 0.18.0 and Audit Log 0.9.1. [Upgrade soft-delete to 0.7.7 first](/guide/prisma-extension-chaining#interactive-transactions-with-tenancy). The three packages share support for NestJS 10/11 and Prisma 6/7. Soft-delete 0.7.7 excludes NestJS 12, Tenancy 0.17.x and Audit Log 0.9.0.
- **Inbox 0.2.0** still requires Tenancy `^0.16.2` when both are installed. [Check all optional peers](/packages/tenancy/migration#check-optional-integrations) before changing Tenancy. To test Tenancy 0.18.0, [install the local Inbox 0.2.2 candidate](/packages/inbox/operations#tenancy-018) with strict peer checks enabled.

### Prisma rejects `interactiveTransactionSupport` after upgrading

Tenancy 0.17.0 removed automatic detection of interactive transactions. TypeScript rejects either value in an options literal. Passing `true` at runtime fails when you create the extension.

If the option was `false`, remove it. If it was `true`, [migrate the transaction calls on 0.16.7](/packages/tenancy/migration#upgrade-to-0-17-0) before removing the flag. Deleting it alone leaves those transactions without automatic tenant binding. Use `tenancyTransaction()` on the raw client or pass `tenancyTransactionCallback()` to the transaction owner. Run all statements on the supplied `tx` and provide required tenant fields on writes.

### Queries return all rows (RLS not filtering)

**Symptom:** `findMany()` returns data from all tenants instead of the current one.

**Diagnosis:**

1. **Check if RLS is enabled and forced:**

```sql
SELECT relname, relrowsecurity, relforcerowsecurity
FROM pg_class
WHERE relname = 'your_table_name';
```

Both `relrowsecurity` and `relforcerowsecurity` must be `true`. Enable RLS first, then force table owners to obey it:

```sql
ALTER TABLE your_table_name ENABLE ROW LEVEL SECURITY;
ALTER TABLE your_table_name FORCE ROW LEVEL SECURITY;
```

2. **Check your connection role:**

```sql
SELECT current_user, rolsuper, rolbypassrls
FROM pg_roles
WHERE rolname = current_user;
```

Superusers and roles with `BYPASSRLS` bypass RLS entirely. Have a database administrator or provisioning process create a dedicated application role (`CREATE ROLE` requires `CREATEROLE` or superuser privilege), then let the migration owner apply schema/table grants:

```sql
CREATE ROLE app_user LOGIN NOSUPERUSER NOBYPASSRLS PASSWORD 'secret';
GRANT USAGE ON SCHEMA public TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
```

Update your `DATABASE_URL` to use this role.

3. **Check if the policy exists:**

```sql
SELECT * FROM pg_policies WHERE tablename = 'your_table_name';
```

If empty, create the policy:

```sql
CREATE POLICY tenant_isolation ON your_table_name
  USING (tenant_id = current_setting('app.current_tenant', true)::text);

CREATE POLICY tenant_context_guard_your_table_name ON your_table_name
  AS RESTRICTIVE
  USING (NULLIF(current_setting('app.current_tenant', true), '') IS NOT NULL)
  WITH CHECK (NULLIF(current_setting('app.current_tenant', true), '') IS NOT NULL);
```

4. **Run the CLI check:**

```bash
npx @nestarc/tenancy check
```

Run this from the project directory with the Prisma schema and the reviewed `tenancy-setup.sql`. To test the applied policies, connect as the runtime role and run `doctor --active` with the fully qualified table, the expected role, and two distinct tenants that both have rows. It checks visibility in both tenant contexts and cleanup after commit and rollback. [CLI commands and arguments](/packages/tenancy/cli)

---

### Queries return zero rows (but data exists)

**Symptom:** `findMany()` returns `[]` even though the table has data.

**Root cause:** Tenant context is not being set, so `current_setting('app.current_tenant')` returns `NULL`, which matches no rows.

**Diagnosis:**

1. **Verify the tenant header is being sent:**

```bash
curl -v http://localhost:3000/users -H "X-Tenant-Id: your-tenant-id"
```

Check that the `X-Tenant-Id` header appears in the request.

2. **Verify the extractor is configured correctly:**

```typescript
TenancyModule.forRoot({
  tenantExtractor: 'X-Tenant-Id', // must match the header name exactly
})
```

3. **Check that `set_config` and the model query share one transaction:**

Enable Prisma query logging temporarily and confirm `SELECT set_config(..., true)` and the affected model query run in the same transaction/connection. The setting is transaction-local. A separate diagnostic query can legitimately return `NULL`, so this query is only meaningful inside that same transaction:

```sql
SELECT current_setting('app.current_tenant', true);
```

If it returns `NULL` inside the transaction that contains the model query, the tenant context is not reaching the database.

4. **Check the `tenant_id` values in your data:**

```sql
SELECT DISTINCT tenant_id FROM your_table_name;
```

Ensure the value you're sending in `X-Tenant-Id` matches exactly (case-sensitive).

---

## Audit Logging

### Audit records are not being created

**Symptom:** Tracked CUD operations fail, or explicit best-effort operations succeed but no rows appear in the `audit_logs` table.

**Diagnosis:**

1. **Check `trackedModels` configuration:**

```typescript
const client = createAuditedClient(basePrisma, {
  consistency: 'atomic-required',
  trackedModels: ['User', 'Task'], // model names must match Prisma schema exactly
  prismaModule,
});
```

Model names are case-sensitive. `user` does not match `User`.

2. **Check that the audited client and its transaction helper are being used:**

The audit extension only works when queries go through the extended client. With `consistency: 'atomic-required'`, tracked writes must also run inside the helper:

```typescript
await client.withAuditTransaction((tx) =>
  tx.user.update({ where: { id }, data }),
);
```

A raw `PrismaClient` bypasses tracking. A tracked atomic write outside the helper fails before the business query runs.

3. **Check for `@NoAudit()` decorator:**

If the route or controller has `@NoAudit()`, audit tracking is skipped for that handler.

4. **Check the selected consistency mode and reported error:**

In `atomic-required`, pre-read, post-read, or audit insert failures roll back the business mutation and surface to the caller. In explicit `best-effort`, an audit failure is isolated from the business mutation. Configure `onAuditError` and inspect the application logs to distinguish these paths.

5. **Verify the `audit_logs` table exists:**

```sql
SELECT * FROM information_schema.tables WHERE table_name = 'audit_logs';
```

If it does not exist, add the SQL from `getAuditTableSQL()` to a checked-in migration and apply it through your deployment workflow, or run `applyAuditTableSchema()` once with a schema-owner setup client. A bare `prisma migrate dev` cannot create a table that is absent from both the Prisma schema and migration files. See [Audit-log installation](/packages/audit-log/installation).

---

### Audit records have `null` tenant_id

**Symptom:** Audit records are created but `tenant_id` is always `null`.

**Root cause:** `@nestarc/tenancy` is either not installed or the tenant context is not available when the audit extension runs.

**Fix:** Confirm the tenancy middleware ran for the route and that its extractor resolved a validated tenant before the audited call. Module import order alone does not supply audit context. In a fail-closed application, set `tenantRequired: true` independently on both the audit extension and `AuditLogModule`; if you use a custom context implementation, provide the matching audit tenant resolver. See [Audit Trail: Multi-tenancy Integration](/guide/audit-trail#step-9-multi-tenancy-integration).

```typescript
const client = createAuditedClient(basePrisma, {
  consistency: 'atomic-required',
  prismaModule,
  tenantRequired: true,
});

AuditLogModule.forRoot({
  prisma: basePrisma,
  prismaModule,
  actorExtractor,
  tenantRequired: true,
});
```

These two `tenantRequired` options do not have identical failure semantics. In `atomic-required`, a missing tenant throws and rolls back the tracked business mutation. In explicit `best-effort`, it skips/reports the audit row and returns the business result. Module-side manual `log()` and tenant-scoped query methods throw when their required context is missing. Keep tenancy/RLS as the business data boundary.

For RLS and automatic audit tracking together, keep ordinary queries on a tenancy client and use an audit client built from the same base. Bind the authorized tenant on the audit transaction's connection:

```typescript
import { createAuditedClient } from '@nestarc/audit-log';
import { createPrismaTenancyExtension, tenancyTransactionCallback } from '@nestarc/tenancy';
import type { Prisma } from './generated/prisma/client';

const queryClient = basePrisma.$extends(
  createPrismaTenancyExtension(tenancyService, { failClosed: true }),
);
const auditedClient = createAuditedClient(basePrisma, {
  consistency: 'atomic-required',
  trackedModels: ['User'],
  prismaModule,
  tenantRequired: true,
  tenantResolver: () => tenancyService.getCurrentTenantOrThrow(),
});

await auditedClient.withAuditTransaction(tenancyTransactionCallback(
  tenancyService,
  async (tx: Prisma.TransactionClient) => tx.user.update({ where: { id }, data }),
));
```

If the transaction owner wraps `tx`, return the numeric result of Prisma’s `$executeRaw`. In Tenancy 0.17.0, `1` runs the business callback and `0` signals that a different tenant is already bound. Any other result, including `undefined` or the string `"1"`, raises `Invalid tenant binding row count`. Database errors propagate to the transaction owner.

Inside the callback, use `tx` for every model operation. The `queryClient` is for work outside the audit transaction. Verify that the RLS setting configured for tenancy matches the PostgreSQL policies and that the runtime role is subject to those policies.

For an [Actions worker](/packages/tenancy/installation#delegated-worker-transactions), verify the current grant, establish the authorized tenant and compare it with the stored task. Reject missing, bypassed or mismatched context. The Actions example uses `nestarc.tenant_id`. Tenancy defaults to `app.current_tenant`. Check the setting on the same connection as the failing query.

### Audit history or Outbox retention is off by several hours

Compare `SHOW TIME ZONE` on the application connection with the UTC instant you passed. Audit Log 0.9.1 preserves PostgreSQL query and scan ranges and returned timestamps across session time zones. Outbox 0.5.0 fixes admin reads, list filters and `purgeSent()` cutoffs. Check for application-side offset adjustments before scheduling a purge. Inspect the [retention boundary](/packages/outbox/installation#_6-operate-failed-events-with-the-admin-api) against known rows first.

## Delegated requests and delivery

### A client times out after requesting a change

For [Idempotency 1.2.0](/packages/idempotency/), a matching request can replay a retained completed response. An in-flight duplicate returns `409`. Reusing its key with a different fingerprint returns `422`. Verify the authenticated scope before allowing replay. If the caller has a different HTTP key or the cache has expired, use the [durable business key](/packages/idempotency/how-it-works#delegated-seat-reservation) to reconcile the operation.

With [Actions](/packages/actions/approval#recover-a-lost-response), look up the original `actionId` under the verified delegation. An executed receipt confirms the local transaction. A retry result of `queued` still needs a separate delivery check.

### PostgreSQL raises IdempotencyLeaseLostError

The [processing lease check](/packages/idempotency/how-it-works#postgresql-lease-checks) returned `409` because the request record expired, changed or lost its owner. Guarded writes roll back. If your application owns the transaction, propagate the error and roll back the outer transaction. Check lock waits and handler duration against `processingTtl`. Once the helper claims the lease, errors leave the request record in place. Look up the business receipt before retrying.

### Actions returns STALE_PLAN after approval

Check whether the policy version, parsed input or target preview changed. If you enabled [approval binding](/packages/actions/approval#approval-binding), also check whether the reviewer lost and regained permission, the target generation changed or the approval predates the binding policy. An approval without a binding cannot establish which permission the reviewer held at the time.

Revoke the obsolete approval. Confirm intent again, issue a new business key and request a fresh approval. Never backfill a missing binding from current permissions.

### A conditional retry returns null or conflict

Check `npm ls @nestarc/outbox` and the [optional migration](/packages/outbox/installation#failure-tracking). Outbox 0.4.1 and 0.4.2 lack the conditional API. In 0.5.0, `getFailure()` returns `null` for an ineligible event, including a failure predating the migration. Verify the authorized tenant, current state and trigger. If `retryIfUnchanged()` returns `conflict`, roll back and inspect the current attempt. Avoid substituting `retry()` for an approved retry.

When a broker or receiver times out, [check the original event ID and report revision](/guide/retry-failed-outbox-events). A receiver can commit before the acknowledgement is lost. Pause when its records are inconclusive.

---

## Prisma Extensions

### "Cannot read properties of undefined" in extension chain

**Symptom:** Runtime error when chaining multiple `$extends` calls.

**Check the client passed to the service.** For an atomic soft-delete lifecycle, create the audit and soft-delete extensions on the same client in this order:

```typescript
const lifecycleClient = basePrisma
  .$extends(auditExtension)
  .$extends(softDeleteExtension);
```

Inject this exact client into `SoftDeleteModule`. Build the ordinary per-query tenancy client separately and pass `tenancyTransactionCallback()` to the lifecycle client's `withAuditTransaction()` as shown above.

See the [Prisma Extension Chaining](/guide/prisma-extension-chaining) guide for the full pattern.

---

### Soft-deleted records still appearing in queries

**Symptom:** Records with a `deletedAt` timestamp still show up in `findMany()` results.

**Diagnosis:**

1. **Verify the model is in the Prisma extension configuration:**

```typescript
const client = basePrisma.$extends(
  createPrismaSoftDeleteExtension({
    softDeleteModels: ['User', 'Post'], // check your model is listed
    deletedAtField: 'deletedAt',
  }),
);
```

2. **Check the Prisma field name:**

The extension option uses the Prisma model field, not the database column name. With `deletedAt DateTime? @map("deleted_at")`, keep `deletedAtField: 'deletedAt'`:

```typescript
createPrismaSoftDeleteExtension({
  softDeleteModels: ['User'],
  deletedAtField: 'deletedAt',
})
```

3. **Check for `@WithDeleted()` decorator:**

If the route has `@WithDeleted()`, deleted records are intentionally included.

---

## Still Stuck?

- Check the [FAQ](/faq) for quick answers to common questions
- Search [GitHub Discussions](https://github.com/orgs/nestarc/discussions) for similar issues
- Open a [GitHub Issue](https://github.com/nestarc) with reproduction steps
