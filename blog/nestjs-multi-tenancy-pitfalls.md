---
title: 5 Common Multi-Tenancy Pitfalls in NestJS (and How to Avoid Them)
date: 2026-04-06
description: Avoid data leaks, broken RLS policies, and race conditions when building multi-tenant NestJS APIs with PostgreSQL and Prisma.
author: nestarc
reviewed: 2026-12-26
versionScope: "@nestarc/tenancy 0.17.0, NestJS 10/11/12.0.1+, Prisma 6/7, and PostgreSQL"
---

# 5 Common Multi-Tenancy Pitfalls in NestJS (and How to Avoid Them)

Building a multi-tenant SaaS backend sounds straightforward until data leaks between tenants, RLS policies silently fail, or tests pass locally but break in production. Here are five mistakes we see repeatedly — and concrete fixes for each.

For the complete implementation sequence, use the [multi-tenant SaaS guide](/guide/multi-tenant-saas) alongside this failure-mode checklist.

## 1. Forgetting `FORCE ROW LEVEL SECURITY`

Enabling RLS on a table does **not** apply policies to the table owner. If your Prisma connection uses the same role that owns the tables, queries bypass RLS entirely.

```sql
-- This alone is NOT enough
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

-- You MUST also force RLS on the owner
ALTER TABLE tasks FORCE ROW LEVEL SECURITY;
```

**Why it's dangerous:** Everything works in development where you test with a non-owner role, then breaks silently in production where migrations ran as the owner.

**Fix:** Always pair `ENABLE` with `FORCE`. Better yet, use `@nestarc/tenancy`'s CLI to scaffold RLS policies — it generates both statements automatically:

```bash
npx @nestarc/tenancy init
```

Run the wizard in a terminal. Review and commit the generated `tenancy-setup.sql` alongside the Prisma schema, then run `npx @nestarc/tenancy check` in CI to detect drift. Both `init` and `init --dry-run` require interactive input from 0.16.6 onward.

## 2. Setting Tenant Context Outside a Transaction

PostgreSQL `set_config` with `is_local = true` scopes the setting to the current transaction. If you set the tenant and then run queries outside a transaction, the setting is lost.

```typescript
// Wrong: set_config is lost after the transaction ends
await prisma.$executeRaw`SELECT set_config('app.current_tenant', ${tenantId}, true)`;
await prisma.task.findMany(); // RLS sees NULL tenant — returns nothing or everything
```

`@nestarc/tenancy` solves this by using its Prisma extension to keep `set_config` and the query in one transaction. Registering the Nest module supplies context; you must also construct and use the extended client:

```typescript
TenancyModule.forRoot({
  tenantExtractor: 'X-Tenant-Id',
})

const tenancyPrisma = basePrisma.$extends(
  createPrismaTenancyExtension(tenancyService),
);

// Use tenancyPrisma (or a wrapper's .client) for tenant-scoped queries.
await tenancyPrisma.task.findMany();
```

[Tenancy 0.17.0 removes automatic interactive transaction detection](/packages/tenancy/migration#upgrade-to-0-17-0). To group several operations, use `tenancyTransaction(basePrisma, tenancyService, work)` on the raw client. When another component opens the transaction, pass it `tenancyTransactionCallback(tenancyService, work)`. In both cases, run every query on the supplied `tx` and set required tenant fields on writes.

The [audit and soft-delete example](/guide/prisma-extension-chaining) passes the callback to `withAuditTransaction()` so a failed audit insert also rolls back the deletion. That example uses Tenancy 0.18.0, audit-log 0.9.1 and soft-delete 0.7.7 on NestJS 10/11 and Prisma 6/7. Soft-delete 0.7.7 excludes Tenancy 0.17.x, including the version used in this article.

## 3. Not Validating the Tenant ID

The default validator accepts UUID tenant IDs and rejects invalid formats. If your tenant IDs are not UUIDs, or you also need an existence check, configure a custom validator:

```typescript
// Safe default for UUID tenant IDs
TenancyModule.forRoot({
  tenantExtractor: 'X-Tenant-Id',
})

// Custom format plus existence check
TenancyModule.forRoot({
  tenantExtractor: 'X-Tenant-Id',
  validateTenantId: async (id) => {
    if (!/^[a-z0-9-]{3,36}$/.test(id)) return false;
    const tenant = await tenantRepo.findById(id);
    return !!tenant;
  },
})
```

Keep the UUID default unless your identifier scheme requires something else. An existence check can additionally reject unknown but well-formed IDs. Before allowing tenant-scoped work, check that the authenticated caller belongs to the selected tenant. When using a JWT, register middleware that verifies the same token before Nest initializes tenant extraction. [Authentication and tenant selection](/packages/tenancy/extractors#authentication-before-tenant-extraction)

## 4. Leaking Tenant Context in Background Jobs

HTTP middleware sets the tenant context per request. But background jobs (cron, queues, event handlers) run outside the request lifecycle — there is no `X-Tenant-Id` header.

```typescript
// This will fail — no request context
@Cron('0 * * * *')
async cleanupExpiredTasks() {
  // TenantMiddleware never ran, so tenant context is undefined
  await this.taskService.deleteExpired();
}
```

Tenancy 0.17.0 exports `TenancyContext` from both `TenancyModule.forRoot()` and `forRootAsync()`. Inject it into the worker and authorize each tenant before calling `run()`. In this example, the directory returns only tenants the job may process.

```typescript
@Cron('0 * * * *')
async cleanupExpiredTasks() {
  const tenants = await this.tenantRepo.findAll();
  for (const tenant of tenants) {
    await this.tenancyContext.run(tenant.id, async () => {
      await this.taskService.deleteExpired();
    });
  }
}
```

## 5. Testing Without Tenant Isolation Assertions

Writing CRUD tests that only check "the response is 200" misses the most critical property: **tenant A cannot see tenant B's data**.

```typescript
// Incomplete test — doesn't prove isolation
it('should list tasks', async () => {
  const res = await request(app.getHttpServer())
    .get('/tasks')
    .set('X-Tenant-Id', 'tenant-a');
  expect(res.status).toBe(200);
});

// Better: prove isolation
it('should not leak data between tenants', async () => {
  // Create a task as tenant-a
  await request(app.getHttpServer())
    .post('/tasks')
    .set('X-Tenant-Id', 'tenant-a')
    .send({ title: 'Secret task' });

  // Query as tenant-b — must not see tenant-a's task
  const res = await request(app.getHttpServer())
    .get('/tasks')
    .set('X-Tenant-Id', 'tenant-b');

  expect(res.body.data).toHaveLength(0);
});
```

`@nestarc/tenancy/testing` provides `withTenant()` to run unit-test code inside a scoped tenant context.

## Next Steps

- [SaaS Quickstart](/getting-started#saas-api) — set up your first multi-tenant API in 5 minutes
- [Tenant Extractors](/packages/tenancy/extractors) — header, subdomain, JWT, and custom strategies
- [Testing Utilities](/packages/tenancy/testing) — mock tenant context in unit tests
- [PostgreSQL Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) — owner bypass, `FORCE ROW LEVEL SECURITY`, and policy behavior

For NestJS 12, use [NodeNext](/packages/tenancy/migration#upgrade-to-0-16-7) and check that each worker binds its own tenant before querying. Tenancy **0.17.0** requires Node.js `^22.23.4 || ^24.22.1` and rejects empty or ASCII-digit-only resource-key separators. Review the [0.16.2 upgrade](/packages/tenancy/migration#upgrade-to-0-16-2), including application-owned HTTP parser updates. Applications upgrading from 0.15 or earlier must also apply the [0.16 RLS and lifecycle changes](/packages/tenancy/migration#upgrade-to-0-16).
