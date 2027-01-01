---
description: "Explore a checked-in NestJS SaaS API snapshot that composes tenancy, safe-response, audit-log, feature-flag, soft-delete, pagination, and idempotency."
---

<script setup>
import PackageVersion from '../.vitepress/theme/components/PackageVersion.vue'
</script>

# Example: SaaS API with Seven Packages

This guide walks through an inspected [example-saas-api](https://github.com/nestarc/example-saas-api) repository snapshot — a small NestJS project that shows where seven nestarc packages could compose in one application.

The source contains tenant context and Prisma extension wiring, global response wrapping, User CUD audit hooks, a feature-flag decorator, soft-delete interception, a paginated list, and idempotency decorators on writes. It is a composition snapshot, not a working or production-ready starter.

## Package map

The versions below come from the package catalog. “In this snapshot” describes only the code that is actually checked into the example repository; it is not a claim that the example exercises every current package feature.

| Package | Current version | Current package scope | In this snapshot |
| --- | --- | --- | --- |
| [`@nestarc/tenancy`](/packages/tenancy/) | <PackageVersion slug="tenancy" /> | PostgreSQL RLS, Prisma 7 query isolation, and tenant-aware cache keys | Reads `X-Tenant-Id` and applies the tenancy Prisma extension |
| [`@nestarc/safe-response`](/packages/safe-response/) | <PackageVersion slug="safe-response" /> | Response wrapping with Swagger integration, field selection, error catalogs, and i18n | Registers the global response wrapper |
| [`@nestarc/audit-log`](/packages/audit-log/) | <PackageVersion slug="audit-log" /> | PostgreSQL automatic tracking, PostgreSQL/SQL Server manual transactions, validation, diagnostics, and history queries | Applies the earlier audit extension to `User` writes |
| [`@nestarc/feature-flag`](/packages/feature-flag/) | <PackageVersion slug="feature-flag" /> | DB-backed flags, cache adapters, rollouts, tenant overrides, and an Admin API | Gates the analytics route with `@FeatureFlag()` |
| [`@nestarc/soft-delete`](/packages/soft-delete/) | <PackageVersion slug="soft-delete" /> | Prisma soft-delete, relation filters, cascade, bulk restore, purge, and lifecycle events | Rewrites `User` deletes and filters deleted records |
| [`@nestarc/pagination`](/packages/pagination/) | <PackageVersion slug="pagination" /> | Cursor, keyset and offset pagination with [extended Prisma clients](/packages/pagination/installation#upgrading-to-0-4-0) and custom counts | Parses and applies list pagination/filter options |
| [`@nestarc/idempotency`](/packages/idempotency/) | <PackageVersion slug="idempotency" /> | HTTP response replay and optional [PostgreSQL lease checks](/packages/idempotency/storage#guard-postgresql-writes) | Uses `MemoryStorage` and protects write routes with the interceptor |

::: warning Snapshot versus current releases
The repository's verified [`main` snapshot at `6af390e`](https://github.com/nestarc/example-saas-api/tree/6af390e657072384d5c2a32465915102a64f62d1) pins Prisma `6.19.3`, the legacy `prisma-client-js` generator, and earlier nestarc package releases. The snippets below explain that snapshot. For a new application, check peer compatibility before combining the catalog versions above and follow the [SaaS Quickstart](/getting-started#saas-api), [Prisma 7 Setup](/guide/prisma-7), and each package's installation page instead of upgrading the snapshot piecemeal.
:::

## Prerequisites

| Use case | Requirement | Support boundary |
| --- | --- | --- |
| Inspect the checked-in snapshot | Git | Fixed commit only; no supported run path |
| Start a current application | Node.js 22.23.4+ within 22.x or 24.22.1+ within 24.x, NestJS 10/11 and Prisma 7 | Use generated-client output and a driver adapter. Tenancy 0.18.0 and Audit Log 0.9.1 set the shared Node range. |

The current application path also needs PostgreSQL. No global Prisma installation is required.

## Inspect the checked-in snapshot

```bash
git clone https://github.com/nestarc/example-saas-api.git
cd example-saas-api
git checkout 6af390e657072384d5c2a32465915102a64f62d1
```

::: danger Known snapshot blockers
The checked-in snapshot is not end-to-end runnable as documented in its own source:

- its create handler omits required `tenantId`, while the tenancy extension leaves `autoInjectTenantId` at its default `false`;
- its `package.json` and lockfile disagree, so `npm ci` exits before installation, and a fallback `npm install` still leaves TypeScript build errors;
- its sample tenant slugs do not pass tenancy's default UUID validator;
- audit-log and feature-flag are registered with `null as any` Prisma placeholders that are never replaced;
- it applies audit-table DDL during application startup and does not include RLS policy SQL or `PREMIUM_ANALYTICS` seed data.

Use the repository to inspect integration locations, not as a verified quick start. The current-package section below is a migration checklist, not a complete application; the linked package installation guides are the executable contracts.
:::

## Current application migration checklist

The audit lifecycle portion of the migration targets **tenancy 0.18.0, audit-log 0.9.1, and soft-delete 0.7.7**. The [release integration test](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.7/test/consumer-audit-lifecycle/verify.mjs) verifies PostgreSQL isolation and atomicity for these three packages. The seven-package application still needs its own integration tests. If you use soft-delete 0.7.6, [upgrade it first](/guide/prisma-extension-chaining#interactive-transactions-with-tenancy). For the audit module and schema setup, follow the [installation guide](/packages/audit-log/installation).

In an existing NestJS 11 application, apply the [Prisma 7.10.1 npm overrides](/guide/prisma-7#install-the-postgresql-adapter) and install the packages below. For NestJS 10, review the [framework upgrade notes](/guide/multi-tenant-saas#step-1-install-dependencies) first.

```bash
npm install --save-exact --strict-peer-deps @nestarc/tenancy@0.18.0 @nestarc/safe-response@0.16.0 @nestarc/audit-log@0.9.1 \
  @nestarc/feature-flag@0.6.0 @nestarc/soft-delete@0.7.7 @nestarc/pagination@0.4.0 \
  @nestarc/idempotency@1.2.0 @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 pg@8.23.1 dotenv@17.4.1 \
  @nestjs/swagger@11.4.8 class-transformer@0.5.1 class-validator@0.15.1
npm install --save-dev --save-exact --strict-peer-deps prisma@7.10.1
```

Then configure Prisma 7's `prisma-client` generator, explicit output directory, `prisma.config.ts`, and PostgreSQL driver adapter as shown in [Prisma 7 Setup](/guide/prisma-7). Storage and optional peers are package-specific: in particular, use shared Redis or Postgres storage for production idempotency rather than `MemoryStorage`. Follow the installation guides for [tenancy](/packages/tenancy/installation), [safe-response](/packages/safe-response/installation), [audit-log](/packages/audit-log/installation), [feature-flag](/packages/feature-flag/installation), [soft-delete](/packages/soft-delete/installation), [pagination](/packages/pagination/installation), and [idempotency](/packages/idempotency/installation).

Build separate clients over the shared Prisma pool. Use the tenancy extension for ordinary tenant-scoped queries and the audit-log → soft-delete client for lifecycle writes:

```typescript
import { createAuditExtension, type AuditTransactionMethods } from '@nestarc/audit-log';
import { createPrismaSoftDeleteExtension } from '@nestarc/soft-delete';
import { createPrismaTenancyExtension, tenancyTransactionCallback } from '@nestarc/tenancy';
import { Prisma } from './generated/prisma/client';

const lifecycleModels = ['User'];
const lifecycleBatchCap = 1000;
const queryClient = basePrisma.$extends(createPrismaTenancyExtension(tenancyService, {
  autoInjectTenantId: true,
  tenantIdField: 'tenantId',
}));
const lifecycleClient = basePrisma
  .$extends(createAuditExtension({
    consistency: 'atomic-required',
    trackedModels: lifecycleModels,
    maxBatchRecords: lifecycleBatchCap,
    tenantRequired: true,
    tenantResolver: () => tenancyService.getCurrentTenantOrThrow(),
    databaseMapping: { User: { tableName: 'users' } },
    prismaModule: { Prisma },
  }))
  .$extends(createPrismaSoftDeleteExtension({
    softDeleteModels: lifecycleModels,
    auditLifecycle: 'atomic-required',
    auditMaxBatchRecords: lifecycleBatchCap,
    dmmf: prismaDmmf,
  }));

// The second extension preserves withAuditTransaction at runtime.
const lifecycle = lifecycleClient as unknown as Pick<
  AuditTransactionMethods<Prisma.TransactionClient>, 'withAuditTransaction'
>;
await lifecycle.withAuditTransaction(tenancyTransactionCallback(
  tenancyService,
  async (tx: Prisma.TransactionClient) => tx.user.delete({ where: { id: userId } }),
));
```

Use the supplied `tx` for model operations and set tenant fields explicitly on inserts inside the audit transaction. Use `queryClient` outside this transaction for ordinary tenant-scoped queries. If those reads should also hide deleted rows, include the application's active-row filter on the read path. Keep the same model set, deployed table/key mapping, batch cap, and DMMF across the lifecycle extensions and `SoftDeleteModule`. Include cascade children in audit tracking. Wrap restore and purge service calls the same way and inject the exact `lifecycleClient` into `SoftDeleteModule`.

## Snapshot project structure

```
src/
├── main.ts              # Bootstrap
├── app.module.ts        # 6 Nest modules registered
├── prisma.service.ts    # PrismaClient with 3 chained extensions
└── users/
    ├── users.module.ts
    └── users.controller.ts  # 5 endpoints using the package integrations
```

## Snapshot Step 1: Prisma Extensions

The snapshot uses Prisma 6's legacy `@prisma/client` output and chains the three extensions in this order:

```typescript
// prisma.service.ts
this.extended = this
  .$extends(createPrismaTenancyExtension(this.tenancyService))  // 1st: RLS
  .$extends(createPrismaSoftDeleteExtension({                    // 2nd: soft-delete
    softDeleteModels: ['User'],
    deletedAtField: 'deletedAt',
  }))
  .$extends(createAuditExtension({                               // 3rd: audit
    trackedModels: ['User'],
  }));
```

The snapshot types its extended client as `any`, which hides the required `tenantId` create field. In a current type-safe implementation, derive that field from tenant context and enable runtime overwrite as defense in depth:

```typescript
const prisma = basePrisma.$extends(
  createPrismaTenancyExtension(this.tenancyService, {
    autoInjectTenantId: true,
    tenantIdField: 'tenantId',
  }),
);

const tenantId = this.tenancyService.getCurrentTenantOrThrow();
await prisma.user.create({ data: { name, email, tenantId } });
```

**Why this order matters:**
1. **Tenancy first** — Prisma runs query callbacks in registration order, so it establishes transaction-local `app.current_tenant` before delegating.
2. **Soft-delete second** — rewrites `delete()` to a tenant-scoped update through its captured lower client.
3. **Audit-log last** — in the pinned snapshot, it tracks writes that reach it but does not see soft-deletes rewritten by the earlier extension.

For a current Prisma 7 application, create the base client from the explicit generated output with a PostgreSQL driver adapter. Audit-log also needs the generated `{ Prisma }` namespace, and soft-delete needs explicit DMMF for cascade, relation filters, and custom-primary-key audited bulk operations. Use the current [Prisma Extension Chaining](/guide/prisma-extension-chaining) example instead of copying the snapshot's bootstrap. In the migration recipe, audit-log precedes soft-delete on the dedicated lifecycle client, and the tenancy callback scopes its transaction.

## Current registration map (abridged)

The following is an abridged current registration map. It assumes `basePrisma` and `prismaModule = { Prisma }` come from the Prisma 7 setup described above; use async registration when those values are provided by an injectable `PrismaService`.

`EXTENDED_PRISMA` must be a real provider alias for the exact fully composed client, not a token
shown only in the module options:

```typescript
export const EXTENDED_PRISMA = Symbol('EXTENDED_PRISMA');

@Global()
@Module({
  providers: [
    PrismaService,
    {
      provide: EXTENDED_PRISMA,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => prisma.lifecycleClient,
    },
  ],
  exports: [PrismaService, EXTENDED_PRISMA],
})
export class PrismaModule {}
```

Expose the dedicated audit-log → soft-delete client above as `PrismaService.lifecycleClient`. Import `PrismaModule` before registering `SoftDeleteModule`.

```typescript
// app.module.ts
@Module({
  imports: [
    // Exposes the fully composed client as EXTENDED_PRISMA
    PrismaModule,

    // Extracts tenant from X-Tenant-Id header
    TenancyModule.forRoot({
      tenantExtractor: 'X-Tenant-Id',
    }),

    // Wraps all responses in { success, data, error }
    SafeResponseModule.register(),

    // Tracks who changed what, with before/after diffs
    AuditLogModule.forRoot({
      prisma: basePrisma,
      prismaModule,
      actorExtractor: (req) => ({
        id: req.user?.id ?? null,
        type: req.user ? 'user' : 'system',
        ip: req.ip,
      }),
    }),

    // Uses the same lifecycle contract as the fully composed client
    SoftDeleteModule.forRoot({
      softDeleteModels: lifecycleModels,
      auditLifecycle: 'atomic-required',
      auditMaxBatchRecords: lifecycleBatchCap,
      dmmf: prismaDmmf,
      prismaServiceToken: EXTENDED_PRISMA,
    }),

    // DB-backed feature flags
    FeatureFlagModule.forRoot({
      environment: process.env.NODE_ENV ?? 'development',
      prisma: basePrisma,
      cacheTtlMs: 30_000,
    }),

    // Pagination module
    PaginationModule.forRoot(),

    // Idempotency — prevents duplicate processing on retries
    IdempotencyModule.forRoot({
      storage: new MemoryStorage(), // local development only
      ttl: 86400,
    }),
  ],
})
export class AppModule {}
```

For Idempotency 1.2.0, import production adapters from `@nestarc/idempotency/redis` or `@nestarc/idempotency/postgres`, scope replay to authenticated identities, and register the idempotency interceptor before response transformers such as safe-response and `ClassSerializerInterceptor`. The snapshot's controller-local interceptor is not a complete registration recipe for that ordering. Existing 0.4 deployments also require the [coordinated storage cutover](/packages/idempotency/migration).

For delegated writes, keep one business key across HTTP retries. The [seat reservation example](/packages/idempotency/how-it-works#delegated-seat-reservation) shows how a unique database constraint protects the operation even after the HTTP cache expires. An [Actions receipt](/packages/actions/approval#recover-a-lost-response) lets an authorized caller check the result after a lost response.

Each package has its own registration or extension point. If you remove one, also remove its Prisma extension, route decorators/interceptors, schema objects, and peer dependencies where applicable.

This map assumes trusted authentication middleware registered before audit middleware has already verified the credential and populated `req.user`; a later Nest guard is too late for audit's middleware-phase extractor. Never derive audit identity from a caller-controlled user header, and verify stored actor attribution in an integration test.

## Snapshot Step 3: The Controller

A single controller shows the seven intended package integration points. These snippets preserve the inspected snapshot, including the known build/runtime defects called out above; do not copy them into a current application.

### Snapshot create handler (known broken)

```typescript
@Post()
@Idempotent()
@UseInterceptors(IdempotencyInterceptor)
async create(@Body() body: { name: string; email: string }) {
  return this.prisma.extended.user.create({
    data: { name: body.name, email: body.email },
  });
}
```

The snapshot intends this pipeline, but step 2 stops the request before the remaining effects can be relied on:
1. **idempotency** — if the `Idempotency-Key` header was seen before, replays the cached response (handler skipped)
2. **tenancy** — the snapshot establishes tenant context, but this create still fails because its required `tenantId` is absent and auto-injection is disabled
3. **audit-log** — would record the create after the required Prisma and audit storage wiring is repaired
4. **safe-response** — would wrap a successful result in `{ success: true, data: { ... } }`

### List (pagination + soft-delete + tenancy)

```typescript
@Get()
async findAll(@Paginate() query: PaginateQuery) {
  return paginate(query, this.prisma.extended.user, {
    sortableColumns: ['name', 'email', 'createdAt'],
    filterableColumns: { role: ['$eq', '$in'], name: ['$ilike'] },
    searchableColumns: ['name', 'email'],
  });
}
```

What happens:
1. **pagination** — parses `?page=1&limit=10&sortBy=name:ASC` from the query string
2. **soft-delete** — automatically adds `WHERE deleted_at IS NULL` to exclude deleted records
3. **tenancy** — after you install the RLS policy, PostgreSQL returns only the current tenant's records

### Delete (soft-delete + audit-log)

```typescript
@Delete(':id')
async remove(@Param('id') id: string) {
  return this.prisma.extended.user.delete({ where: { id } });
}
```

What happens:
1. **soft-delete** — converts `DELETE` to `UPDATE SET deleted_at = now()`
2. **audit-log** — the pinned ordering does not see this rewritten delete, so the snapshot does not provide authoritative soft-delete evidence

The current migration checklist above uses `tenancyTransactionCallback()` with the audit-owned transaction. It records the soft delete and audit row together on PostgreSQL.

### Feature-flagged endpoint

```typescript
@Get('analytics')
@FeatureFlag('PREMIUM_ANALYTICS')
async analytics() {
  const count = await this.prisma.extended.user.count();
  return { totalUsers: count };
}
```

Returns `403 Forbidden` unless the `PREMIUM_ANALYTICS` feature flag is enabled for the current tenant.

## Illustrative request shapes after repairing the implementation

These shapes are not a runnable path for the pinned snapshot. They assume a separate implementation has replaced the placeholders, supplied typed `tenantId` data, enabled runtime tenant overwrite, installed RLS policies, and seeded the feature flag.

```bash
# Create a user (idempotent — safe to retry)
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -H "X-Tenant-Id: 550e8400-e29b-41d4-a716-446655440000" \
  -H "X-User-Id: admin-1" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{"name": "Alice", "email": "alice@example.com"}'

# List users (paginated)
curl "http://localhost:3000/api/users?page=1&limit=10" \
  -H "X-Tenant-Id: 550e8400-e29b-41d4-a716-446655440000"

# Soft-delete
USER_ID='replace-with-a-user-id'
curl -X DELETE "http://localhost:3000/api/users/${USER_ID}" \
  -H "X-Tenant-Id: 550e8400-e29b-41d4-a716-446655440000" \
  -H "X-User-Id: admin-1" \
  -H "Idempotency-Key: $(uuidgen)"

# Feature-flagged (will return 403)
curl http://localhost:3000/api/users/analytics \
  -H "X-Tenant-Id: 550e8400-e29b-41d4-a716-446655440000"
```

## What's Not in This Example

This is intentionally minimal. A production app would also need:

- **Authentication middleware** (JWT, session, etc.)
- **Validation** (`class-validator` + `class-transformer`)
- **RLS setup SQL** ([see tenancy docs](/packages/tenancy/installation))
- **Feature flag seeding** (create flags via the FeatureFlagService)
- **Shared idempotency storage** (Redis or Postgres instead of `MemoryStorage`)
- **Current Prisma 7 bootstrap** (generated output, Prisma Config, and a driver adapter)
- **Package-specific migrations and production configuration** from the current installation guides
- **Swagger documentation** (`@nestjs/swagger` integration)

See the [Adoption Roadmap](/guide/adoption-roadmap) for the recommended adoption path in your own project.
