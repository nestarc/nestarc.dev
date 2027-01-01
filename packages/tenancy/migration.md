---
description: "Upgrade @nestarc/tenancy to 0.18.0. Replace automatic Prisma transaction detection, check optional package compatibility and verify tenant isolation under PostgreSQL RLS."
---

# Migration Guide

**Upgrading from 0.16.7?** [Review Prisma transactions](#upgrade-to-0-17-0) before installing 0.18.0. If your application uses only ordinary model queries and omits `interactiveTransactionSupport`, the extension needs no changes.

From 0.16.6, follow the [0.16.7 upgrade](#upgrade-to-0-16-7) for NestJS 12 support. If you run 0.16.5, start with the [0.16.6 upgrade](#upgrade-to-0-16-6). For earlier releases back to 0.11.x, follow the intervening changes, including the [0.16.2 runtime and resource-key requirements](#upgrade-to-0-16-2) and [0.16.4 audit transaction setup](#upgrade-to-0-16-4).

The 0.12–0.15 release notes do not declare a tenancy-owned database migration. The 0.14 Prisma 7 work changes client generation and runtime construction, while 0.15 adds verification and integration boundaries without changing tenant columns or PostgreSQL RLS policies. Keep application schema migrations separate and run the tenancy drift check and live doctor before and after deployment.

## Upgrade to 0.18.0

The range `^0.17.0` excludes 0.18.0. [Install the exact version](./installation) and review the lockfile. The Node.js and peer requirements are unchanged from 0.17.0. No runtime or database migration is required for that upgrade.

- Existing transactions can keep using [doctor as a development dependency](/guide/prisma-rls-check). Keep a reviewed manifest or switch to `--from-prisma` after comparing every table. Pass shared model names explicitly.
- For explicitly shared tables, `check` now accepts a SELECT-only grant. Specify `readOnlySharedModels` alongside `sharedModels` in [render](./cli#evaluate-and-render-offline) to catch later additions of write grants. Recheck effective privileges separately. Upgrading the package does not revoke grants.
- On rollback, restore the prior manifest, lockfile and CLI commands together. Keep the restricted database privileges. The older CLI lacks `plan`, `render` and `--from-prisma` and can report a false positive for a SELECT-only shared grant.

## Compatibility by release

| Release | Node.js | Prisma peer range | NestJS peer range | Required application change |
|---|---|---|---|---|
| 0.12.x | `>=18` | `^5.0.0 \|\| ^6.0.0` | 10 or 11 | Replace removed flat cross-check options. |
| 0.13.x | `>=18` | `^5.0.0 \|\| ^6.0.0` | 10 or 11 | None for existing core users; cache APIs use a new subpath and optional peers. |
| 0.14.x | `>=20.19.0` | `^6.0.0 \|\| ^7.0.0` | 10 or 11 | Upgrade Node; move off Prisma 5. Prisma 7 users also adopt Prisma Config, an explicit generated client, and a driver adapter. |
| 0.15.x | `>=20.19.0` | `^6.0.0 \|\| ^7.0.0` | 10 or 11 | Migrate new interactive-transaction code to `tenancyTransaction()`; review non-HTTP missing-context policy before enabling fail-closed behavior. |
| 0.16.0–0.16.1 | `^22.13.0 \|\| ^24.0.0` | `^6.0.0 \|\| ^7.0.0` | 10 or 11 | Reapply restrictive RLS guards, migrate event payloads and validate RPC tenant claims when upgrading from 0.15. |
| 0.16.2 | `^22.23.4 \|\| ^24.22.1` | `^6.0.0 \|\| ^7.0.0` | 10 or 11 | Patch the deployed runtime and application HTTP parsers; migrate empty or ASCII-digit-only resource-key separators before upgrading. No schema/RLS migration from 0.16.1. |
| 0.16.3 | `^22.23.4 \|\| ^24.22.1` | `^6.0.0 \|\| ^7.0.0` | 10 or 11 | Return asynchronous work from diagnostic hooks and event listeners so tenancy can log rejected promises. |
| 0.16.4 | `^22.23.4 \|\| ^24.22.1` | `^6.0.0 \|\| ^7.0.0` | 10 or 11 | For audit-owned transactions, pass `tenancyTransactionCallback()` to the transaction owner. |
| 0.16.5 | `^22.23.4 \|\| ^24.22.1` | `^6.0.0 \|\| ^7.0.0` | 10 or 11 | Package update only from 0.16.4. |
| 0.16.6 | `^22.23.4 \|\| ^24.22.1` | `^6.0.0 \|\| ^7.0.0` | 10 or 11 | Replace unattended CLI generation with `check`. Forward the numeric tenant-binding row count from Prisma transaction wrappers. |
| 0.16.7 | `^22.23.4 \|\| ^24.22.1` | `^6.0.0 \|\| ^7.0.0` | 10, 11 or `^12.0.1` | On NestJS 12 use TypeScript NodeNext and compatible optional integrations. |
| 0.17.0 | `^22.23.4 \|\| ^24.22.1` | `^6.0.0 \|\| ^7.0.0` | 10, 11 or `^12.0.1` | Remove `interactiveTransactionSupport` after migrating interactive transactions to explicit helpers. |
| 0.18.0 | `^22.23.4 \|\| ^24.22.1` | `^6.0.0 \|\| ^7.0.0` | 10, 11 or `^12.0.1` | Review read-only grants and check the scoped table inventory. |

The earlier rows record historical engine declarations. Patch the actual runtime and HTTP parser graph even if the application temporarily retains an older tenancy artifact. The 0.18.0 engine range covers Node 22 and 24.

Tenancy 0.18.0 supports Prisma 6. If you are also moving to Prisma 7, use separate deployments for the two upgrades.

1. Upgrade the runtime to Node `^22.23.4 || ^24.22.1` for the 0.18.0 target, and update the application's HTTP parser graph.
2. Upgrade `@nestarc/tenancy` through 0.16.7 while staying on Prisma 6, reviewing the 0.16 RLS upgrade and any 0.16.2 resource-key migration separately.
3. Migrate interactive transactions on 0.16.7 and verify tenant isolation. Upgrade to 0.18.0 and repeat the checks.
4. Migrate Prisma 6 to Prisma 7 as a separate deployment.

This separates tenancy behavior from generated-client and driver-adapter changes and gives each transition its own rollback point.

## Before upgrading

### Record the current state

Capture the versions used by local development, CI, and production images:

```bash
node --version
node -p process.execPath
npm ls @nestarc/tenancy @prisma/client prisma @nestjs/common @nestjs/core
npm ls body-parser --all
npx prisma --version
```

Preserve the current lockfile, built deployment artifact or container image, Prisma schema, generated client configuration, and tenancy module configuration. Rollback should restore these as one tested unit rather than resolving an older package against a newer lockfile.

### Find affected configuration

Search for the removed 0.12 options, optional 0.13 cache imports, and Prisma client construction that changes when adopting Prisma 7:

```bash
rg "crossCheckExtractor|onCrossCheckFailed" src test
rg "@nestarc/tenancy/cache|TenantCacheInterceptor|SharedTenantCache" src test
rg "interactiveTransactionSupport|tenancyTransaction|BullTenantPropagator|KafkaTenantPropagator|GrpcTenantPropagator" src test
rg "prisma-client-js|from '@prisma/client'|new PrismaClient" src prisma
```

No match is expected for features your application does not use.

### Establish a security baseline

Before changing dependencies:

- Run the application build, unit tests, and PostgreSQL-backed tenant-isolation tests.
- Verify tenant A cannot read or mutate tenant B rows.
- Verify a request with a missing, invalid, or mismatched tenant identity follows your intended status and logging policy.
- Exercise each interactive transaction path. Use `tenancyTransaction()` when tenancy opens the transaction and `tenancyTransactionCallback()` when your application or another component opens it.
- Check RLS policy drift:

```bash
npx @nestarc/tenancy check
```

If you use a non-default PostgreSQL setting key, pass the same key configured in your module, Prisma extension, transaction helper, and policies:

```bash
npx @nestarc/tenancy check --db-setting-key=custom.tenant_key
```

## Upgrade to 0.12

```bash
npm install @nestarc/tenancy@0.12.0
```

### Breaking: grouped cross-check configuration

0.12 removes the deprecated `crossCheckExtractor` and `onCrossCheckFailed` module options. Move both values under `crossCheck`:

```typescript
import { JwtClaimTenantExtractor, TenancyModule } from '@nestarc/tenancy';

// Before 0.12
TenancyModule.forRoot({
  tenantExtractor: 'X-Tenant-Id',
  crossCheckExtractor: new JwtClaimTenantExtractor({ claimKey: 'org_id' }),
  onCrossCheckFailed: 'reject',
});

// 0.12+
TenancyModule.forRoot({
  tenantExtractor: 'X-Tenant-Id',
  crossCheck: {
    extractor: new JwtClaimTenantExtractor({ claimKey: 'org_id' }),
    onFailed: 'reject',
    required: false,
  },
});
```

`onCrossCheckFailed` maps to `crossCheck.onFailed`; it is not the `onTenantNotFound` lifecycle hook. The `onTenantResolved` and `onTenantNotFound` signatures do not require a 0.12 change.

Cross-check behavior after migration:

- Matching primary and secondary tenant ids continue normally.
- A mismatch uses `onFailed: 'reject'` by default, or logs and continues with `'log'`.
- A missing secondary value is skipped when `required` is omitted or `false`.
- A missing secondary value is rejected when `required: true`.
- A mismatch emits `tenant.cross_check_failed`.

See [Lifecycle Hooks and cross-checking](./lifecycle-hooks) for the current callbacks and failure semantics.

### Other 0.12 changes

- The package now declares its existing Node.js 18 minimum through `engines.node`.
- `prompts` became a regular dependency, so `npx @nestarc/tenancy init` works in a normal package installation.
- The root and `@nestarc/tenancy/testing` public entrypoints did not move.

These items need no application code change unless an install policy treats engine metadata as an error.

### Verify 0.12

Test all four cross-check combinations: match, mismatch, missing secondary with `required: false`, and missing secondary with `required: true`. Also confirm that `onTenantNotFound` still sends a response before returning `'skip'`; returning `'skip'` alone prevents `next()` and leaves the request open.

## Upgrade to 0.13

```bash
npm install @nestarc/tenancy@0.13.0
```

0.13 has no declared breaking API change for existing tenancy users. It fixes NestJS 10 middleware wildcard registration while retaining the NestJS 11 named wildcard path.

### Optional tenant-aware response caching

PostgreSQL RLS does not isolate application response caches. If the application caches tenant-scoped routes, install the optional peers supported by 0.13 and import cache APIs from their dedicated subpath:

```bash
npm install @nestjs/cache-manager cache-manager
```

```typescript
import { CacheModule, CacheTTL } from '@nestjs/cache-manager';
import { Controller, Get, Module, UseInterceptors } from '@nestjs/common';
import { TenancyModule } from '@nestarc/tenancy';
import { TenantCacheInterceptor } from '@nestarc/tenancy/cache';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @UseInterceptors(TenantCacheInterceptor)
  @CacheTTL(60_000) // 60 seconds; Nest/cache-manager TTLs are milliseconds
  @Get()
  findAll() {
    return this.productsService.findAll();
  }
}

@Module({
  imports: [
    CacheModule.register(),
    TenancyModule.forRoot({ tenantExtractor: 'X-Tenant-Id' }),
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class AppModule {}
```

The root `@nestarc/tenancy` entrypoint deliberately does not eagerly import the cache runtime. Import `TenantCacheInterceptor`, `SharedTenantCache`, and `TENANT_CACHE_INTERCEPTOR_OPTIONS` from `@nestarc/tenancy/cache` only.

For an intentionally shared response, opt in explicitly:

```typescript
import { CacheModule } from '@nestjs/cache-manager';
import { BypassTenancy, TenancyModule } from '@nestarc/tenancy';
import { SharedTenantCache, TenantCacheInterceptor } from '@nestarc/tenancy/cache';
import { Controller, Get, Module, UseInterceptors } from '@nestjs/common';
import { CatalogService } from './catalog.service';

@Controller('catalog')
export class PublicCatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @BypassTenancy()
  @SharedTenantCache()
  @UseInterceptors(TenantCacheInterceptor)
  @Get('public')
  publicCatalog() {
    return this.catalogService.publicCatalog();
  }
}

@Module({
  imports: [
    CacheModule.register(),
    TenancyModule.forRoot({ tenantExtractor: 'X-Tenant-Id' }),
  ],
  controllers: [PublicCatalogController],
  providers: [CatalogService],
})
export class CatalogModule {}
```

`@SharedTenantCache()` changes cache-key generation only. It does not authorize access, bypass `TenancyGuard`, or clear tenant context; a public endpoint still needs `@BypassTenancy()`.

Applications that do not use Nest response caching do not need either optional dependency or any code change. See [Tenant-Aware Caching](./caching) for global interceptor configuration and hashed tenant keys.

### Verify 0.13

- Request the same URL as two tenants and confirm they do not share a cached response.
- Confirm a route with `@SharedTenantCache()` intentionally reuses its cache entry.
- Remove `@BypassTenancy()` temporarily in a test and confirm `@SharedTenantCache()` does not bypass the guard.
- Run an HTTP smoke test on the NestJS major used in production to cover middleware registration.

## Upgrade to 0.14

### 1. Upgrade Node before installing 0.14

0.14 raises `engines.node` from Node 18 to `>=20.19.0`. Update developer tooling, CI runners, production images, and serverless runtime declarations first, then confirm:

```bash
node --version
```

### 2. Choose a Prisma path

0.14 supports Prisma 6 and 7; Prisma 5 is no longer in the peer range.

The package engine accepts Node.js `>=20.19.0`; the Prisma 7 path additionally follows Prisma's runtime range of `^20.19.0`, `^22.12.0`, or `>=24.0.0`. Node 21, Node 23, and early Node 22 releases are therefore not valid Prisma 7 targets.

#### Stay on Prisma 6

For the historical 0.14 upgrade, keep the CLI and client on the same Prisma 6 release. See the [Prisma 6.19.3 npm overrides](/guide/prisma-7#existing-prisma-6-projects) before installing.

```bash
npm install --save-exact --strict-peer-deps @nestarc/tenancy@0.14.0 @prisma/client@6.19.3
npm install --save-dev --save-exact --strict-peer-deps prisma@6.19.3
```

Prisma 6 consumers can retain the existing `@prisma/client` import, generator, datasource configuration, and client construction. Apply `createPrismaTenancyExtension()` to the same base client as before.

#### Move to Prisma 7

Install the Prisma 7 client, CLI, and PostgreSQL driver adapter:

```bash
npm install @nestarc/tenancy@0.14.0 @prisma/client@^7 @prisma/adapter-pg pg dotenv
npm install --save-dev prisma@^7
```

Use the Prisma 7 `prisma-client` generator with an explicit output and move the connection URL into Prisma Config:

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}
```

```typescript
// prisma.config.ts
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: { url: env('MIGRATION_DATABASE_URL') },
});
```

Use a schema-owner `MIGRATION_DATABASE_URL` for CLI migrations and keep `DATABASE_URL` for the restricted, non-owner runtime adapter below. Do not run the application with the migration credential because table owners and privileged roles can bypass RLS.

Generate the client and import it from the configured output instead of the `@prisma/client` root:

```bash
npx prisma validate
npx prisma generate
```

```typescript
import 'dotenv/config';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { TenancyService, createPrismaTenancyExtension } from '@nestarc/tenancy';
import { PrismaClient } from './generated/prisma/client';

@Injectable()
export class PrismaService implements OnModuleInit {
  public readonly client;

  constructor(private readonly tenancyService: TenancyService) {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL!,
    });
    const basePrisma = new PrismaClient({ adapter });

    this.client = basePrisma.$extends(
      createPrismaTenancyExtension(this.tenancyService),
    );
  }

  async onModuleInit() {
    await this.client.$connect();
  }
}
```

The tenancy extension API is unchanged. 0.14 internally imports the shared extension helper from `@prisma/client/extension`, so applications do not need to copy that internal fix into tenancy setup.

See [Installation](./installation) and the shared [Prisma 7 Setup](/guide/prisma-7) for the complete generated-client and adapter checklist.

### 3. Recheck extension configuration

Keep the same PostgreSQL setting key across the module, Prisma extension, PostgreSQL policies, and any `tenancyTransaction()` calls:

```typescript
TenancyModule.forRoot({
  tenantExtractor: 'X-Tenant-Id',
  dbSettingKey: 'app.current_tenant',
});

const extension = createPrismaTenancyExtension(tenancyService, {
  dbSettingKey: 'app.current_tenant',
  failClosed: true,
});
```

If `autoInjectTenantId` is enabled, `tenantIdField` is the Prisma data field name. For a schema field declared as `tenantId String @map("tenant_id")`, configure `tenantIdField: 'tenantId'`; the `@map` attribute handles the PostgreSQL column name.

In 0.14, pass the same key to `tenancyTransaction()` for interactive transactions. The old `interactiveTransactionSupport` option relied on Prisma internals and was [removed in 0.17.0](#upgrade-to-0-17-0).

### Verify 0.14

Run dependency, generation, build, and drift checks in the same Node image used for production:

```bash
node --version
npm ls @nestarc/tenancy @prisma/client prisma
npx prisma validate
npx prisma generate
npm run build
npm test
npx @nestarc/tenancy check
```

Then run PostgreSQL-backed checks for:

- Tenant A/B read and write isolation.
- Missing tenant context under the configured `failClosed` policy.
- `sharedModels` and intentional `withoutTenant()` paths.
- `create`, `createMany`, `createManyAndReturn`, and `upsert` when `autoInjectTenantId` is enabled.
- Every interactive transaction path.
- Cross-check mismatch and missing-secondary behavior.
- Tenant-aware cache separation if the 0.13 cache API is enabled.

Do not promote a generated-client change based only on TypeScript compilation; start the application with the production database role and execute at least one tenant-scoped query.

## Upgrade to 0.15

```bash
npm install @nestarc/tenancy@0.15.0
```

Version 0.15 kept the 0.14 Node, NestJS, Prisma and database requirements. It deprecated the `interactiveTransactionSupport` option.

### Move interactive transactions to the public helper

Use `tenancyTransaction()` for new and migrated interactive-transaction paths. It now forwards `maxWait` in addition to `timeout` and `isolationLevel`:

```typescript
await tenancyTransaction(basePrisma, tenancyService, async (tx) => {
  await tx.order.update({ where: { id }, data });
}, {
  maxWait: 2_000,
  timeout: 5_000,
  isolationLevel: 'Serializable',
});
```

Versions 0.15 and 0.16 retained the deprecated mode for compatibility. Prisma 6.19.3 with `PrismaPg` accepts `maxWait` without enforcing it under adapter-pool contention; use Prisma 6's native engine or enforce admission outside the helper if that bound is operationally required.

### Choose a non-HTTP missing-context policy

The default remains `ignore`, so upgrading alone does not introduce new exceptions. Start with `warn` to find unscoped BullMQ, Kafka, gRPC, cache, Redis, and search paths, then switch security-sensitive paths to `throw` after fixing the signal:

```typescript
TenancyModule.forRoot({
  tenantExtractor: 'X-Tenant-Id',
  missingContext: { policy: 'warn' },
});
```

Directly constructed propagators and resource helpers need the `TenantContextDiagnostics` instance passed in explicitly. `TenantResourceKey.create()` and `TenantSearch.search()` return `null` under `ignore` or `warn`; never turn that `null` into an unscoped fallback operation.

### Verify the applied RLS configuration

Keep `tenancy check` for generated SQL drift, then run the new live doctor through the production-shaped application role:

```bash
npx @nestarc/tenancy check
DATABASE_URL="$APPLICATION_DATABASE_URL" npx @nestarc/tenancy doctor \
  --table=public.users \
  --role=app_user
```

Repeat the doctor for every tenant-scoped table. In staging, add `--active` with two tenant IDs containing fixture rows to verify no-context, A/B isolation, and transaction cleanup. Re-run the pinned PgBouncer contract or an equivalent isolation suite when using a managed pooler or settings different from the release matrix.

## Deployment and rollback

### Deployment sequence

1. Deploy the required Node runtime before any 0.14 or 0.15 application artifact.
2. Run validation and isolation tests against a staging PostgreSQL database using a non-owner, non-superuser, `NOBYPASSRLS` application role.
3. Deploy one instance and verify tenant extraction, RLS queries, interactive transactions, and cache keys.
4. Complete the rollout only after error, cross-check failure, and tenant-not-found signals match the baseline.

Because these releases do not declare a tenancy database migration, application rollback does not require reverting tenancy-owned SQL. Do not revert unrelated Prisma schema migrations using this guide.

### Roll back 0.12

Restore the previous application artifact and lockfile. The grouped `crossCheck` shape was already available before 0.12, so it can remain when returning to a compatible 0.11 release. If you restore the older flat fields instead, restore configuration and package version together.

### Roll back 0.13

0.12 does not export `@nestarc/tenancy/cache`. Before starting a 0.12 artifact, restore code that does not import that subpath or disable the cache-enabled routes through the previously tested artifact. Optional cache packages may remain installed, but they are unused by tenancy core.

### Roll back 0.14

- If 0.14 stayed on Prisma 6, restore the previous 0.13 application artifact and lockfile. Node 20.19 can remain because 0.13 accepts Node 18 or newer.
- If 0.14 also introduced Prisma 7, restore Prisma 6 dependencies, the previous generator and datasource configuration, the `@prisma/client` import, and the previous generated client together. A 0.13 artifact is outside its declared peer range when paired with Prisma 7.
- Restore all replicas to the same generated-client strategy; do not leave a rollback half-complete across a mixed fleet.

### Roll back 0.15

Restore the previous 0.14 application artifact and lockfile together. Remove imports of `TenantContextDiagnostics`, `TenantResourceKey`, and `TenantSearch`, and restore any integration code that depends on their `null`/throw behavior. `tenancyTransaction()` itself remains available in 0.14, but remove the 0.15-only `maxWait` option before compiling the rollback artifact. Operational doctor commands can simply stop running; they do not modify the database.

After rollback, rerun the same package-version, build, drift, and tenant-isolation checks used for the upgrade.

## Reference

- [Current tenancy installation](./installation)
- [Lifecycle hooks and cross-checking](./lifecycle-hooks)
- [Tenant-aware caching](./caching)
- [Non-HTTP resources and missing-context policy](./non-http-resources)
- [CLI drift check and live doctor](./cli)
- [Testing utilities](./testing)
- [Generated tenancy API reference](/api/tenancy/)
- [Project changelog](/changelog)

## Upgrade to 0.16

1. The original 0.16.0 engine range was `^22.13.0 || ^24.0.0`; select the patched runtime required by [0.16.2](#upgrade-to-0-16-2) for a deployment today. Prisma 6/7 and NestJS 10/11 remain supported; the 0.15.x line is outside the latest-minor security support policy.
2. Replace `event.request` in `TenantResolvedEvent`, `TenantNotFoundEvent`, `TenantExtractionFailedEvent`, `TenantValidationFailedEvent`, and `TenantCrossCheckFailedEvent` listeners with the allow-listed `requestSummary`. Stop attaching raw requests in custom emitters too. Middleware lifecycle hook arguments are a separate API.
3. Review the physical tenant-column mapping. Each non-shared model must map exactly one required scalar `String` field; nullable/list/ignored/non-string or unknown native types stop scaffolding. `String @db.Uuid` generates `NULLIF(current_setting(..., true), '')::uuid`; text-family fields use text predicates.
4. Run `npx @nestarc/tenancy@0.16.0 init --dry-run` and review the regenerated SQL. The new restrictive non-empty-context policy prevents PostgreSQL's reset empty setting from accessing or inserting empty TEXT tenants. Existing lowercase short names mostly remain stable; uppercase, punctuation, Unicode, long names, and explicit-public identities can require live index/policy-name migration.
5. Apply the reviewed SQL using `psql -v ON_ERROR_STOP=1 "$DATABASE_URL" -f tenancy-setup.sql`. Generated SQL has a transaction envelope and supports sequential reapplication. Same-name existing policies are preserved, so replacing a drifted policy requires an explicit reviewed drop/recreate inside the transaction.
6. Run `tenancy check` and `tenancy doctor` for each tenant table with the application's non-superuser role; include active tenant A/B probes. Markerless legacy SQL now fails drift checking if the restrictive context guard is absent or invalid.
7. Keep the module's `dbSettingKey` canonical. Remove conflicting extension/transaction overrides and use the same key in the CLI.
8. Add an explicit sync/async `TenantIdValidator` to each `TenantContextInterceptor`. Invalid IDs always reject before the handler, independently of missing-context policy. RPC format validation does not authenticate the producer or authorize its tenant claim.

0.16.x was the last line to accept `interactiveTransactionSupport`. [Migrate before upgrading to 0.17.0](#upgrade-to-0-17-0). Use `tenancyTransaction()` for standalone transactions. For the audit-log and soft-delete integration, follow the [0.16.4 migration](#upgrade-to-0-16-4).

For rollback, restore the prior application and lockfile together. Review any explicit policy replacement separately; do not remove the non-empty-context protection merely to downgrade the runtime. Older code must not import the new RPC validator contract or consume removed event fields.

[Official 0.16.0 changes](https://github.com/nestarc/nestjs-tenancy/blob/v0.16.0/CHANGELOG.md)


## Upgrade to 0.16.1

```bash
npm install @nestarc/tenancy@0.16.1
```

This patch keeps the 0.16.0 public API and peer requirements. It adds no SQL migration beyond the 0.16 upgrade described above. `PathTenantExtractor` now uses `request.url` when `request.path` is absent or empty, stripping query strings and fragments before matching. Existing non-empty paths keep precedence.

If an HTTP adapter needed a URL-to-path wrapper solely for this limitation in 0.16.0, it can now use the built-in extractor directly. Preserve authentication, principal membership checks, slug validation, and any unrelated request normalization. Exercise your application's actual middleware path before removing its wrapper; this patch does not provide a general Fastify integration guarantee.

The patch also ships corrected reference documents and the runnable example. Review the [extraction guide](./extractors), [agent guide](./agent-guide), and [0.16.1 release source](https://github.com/nestarc/nestjs-tenancy/blob/v0.16.1/CHANGELOG.md).

## Upgrade to 0.16.2

This security patch raises the Node.js requirement to `^22.23.4 || ^24.22.1` and rejects ambiguous `TenantResourceKey` separators. NestJS 10/11 and Prisma 6/7 peer ranges are unchanged. Upgrading from 0.16.1 requires no database schema or RLS policy migration; applications skipping 0.16.0 must still complete its RLS upgrade above.

### Patch the runtime and HTTP parsers

Upgrade the actual Node binary used by development, CI, containers, web processes, workers, and scheduled jobs. The new minimum covers the supported patched runtime lines for [CVE-2026-111497 (HTTP2Shell)](https://nodejs.org/en/blog/vulnerability/october-2026-security-releases). Installing tenancy, editing a lockfile, or updating `@types/node` does not replace Node's embedded Brotli decoder. Node 26 support is not declared.

Separately, update every installed `body-parser` copy to **1.20.9 or later on 1.x** or **2.4.0 or later on 2.x** for [CVE-2026-111181](https://github.com/expressjs/body-parser/security/advisories/GHSA-27r3-jxmh-p828), preserving each caller's compatible major line. The source repository's dependency overrides and `.npmrc` do not propagate to consuming applications. Update the application's own dependencies or overrides and review its lockfile.

Run these checks in the actual service/container startup environment as well as in CI:

```bash
node --version
node -p process.execPath
npm ls @nestarc/tenancy body-parser --all
```

A clean npm audit does not establish Node's native decoder patch status. An absent `body-parser` dependency also does not verify other paths that decompress untrusted data. Apply these runtime and parser updates even if the application temporarily stays on 0.16.1.

### Deploy the package and key configuration

1. Inventory every `TenantResourceKey` configuration. The default `:` and other valid separators retain their exact key format. Empty or ASCII-digit-only separators now throw during construction, including under missing-context policies `ignore` and `warn`.
2. If a separator is affected, complete the [resource-key migration](./non-http-resources#migrating-tenant-resource-key-separators) before upgrading tenancy. Stop old readers and writers, rebuild disposable caches from tenant-authorized data, and migrate durable resources using independently verified ownership. Do not fall back to ambiguous old keys.
3. On the patched runtime, install the documented release and commit the reviewed application lockfile:

   ```bash
   npm install @nestarc/tenancy@0.16.2
   ```

4. Rebuild from that lockfile with `npm ci`. In staging, exercise HTTP and worker paths, accepted compressed requests when supported, tenant A/B and missing-context isolation, and separate cache values for tenants using the same logical key.
5. Rebuild and redeploy images or restart every application and worker process. Verify the running Node executable/version, resolved parser graph, application health, and tenant-scoped behavior. A new image or lockfile alone does not replace a running process.

Keep a rollback artifact with the patched Node/parser versions and valid resource-key configuration. Reverting application code must not restore the old runtime or access through ambiguous keys.

[0.16.2 release](https://github.com/nestarc/nestjs-tenancy/releases/tag/v0.16.2) · [Source deployment sequence](https://github.com/nestarc/nestjs-tenancy/blob/v0.16.2/docs/operations.md#deploying-the-security-update)

## Upgrade to 0.16.3

Diagnostic reporting, missing-context policies, and event emission still run synchronously. Return the promise from asynchronous diagnostic reporters, `onMissing` hooks, and tenancy event listeners so tenancy can log a rejection. The upgrade from 0.16.2 requires no database migration. [0.16.3 release notes](https://github.com/nestarc/nestjs-tenancy/blob/v0.16.3/CHANGELOG.md#0163---2026-11-02)

## Upgrade to 0.16.4

```bash
npm install --save-exact @nestarc/tenancy@0.16.4
```

Applications using `tenancyTransaction()` continue to open tenant-scoped transactions on the base Prisma client. If `audit-log` opens the transaction for your soft-delete integration, migrate that path as follows:

1. The earlier Tenancy 0.16.4 example used `audit-log@0.8.0` and `soft-delete@0.7.6`. For the [current integration](#check-optional-integrations), you can upgrade soft-delete to 0.7.7 while keeping those tenancy and audit-log versions. Build the lifecycle client by applying the audit extension and then soft-delete to the **base** Prisma client. Keep the per-query tenancy extension on a separate client for ordinary model operations.
2. Inside the authorized tenant context, pass `tenancyTransactionCallback(tenancyService, work)` directly to `lifecycle.withAuditTransaction()`. The callback initializes RLS on the owner's transaction before running `work`. Configure the same tenant resolver on audit-log and use the transaction client for business writes.
3. With your restricted application role, verify concurrent tenant A/B deletes, a rejected cross-tenant restore, a successful same-tenant restore, and rollback of both the business write and the audit record when an audit insert fails. The new path uses public Prisma APIs and needs no transparent transaction detection.

0.16.4 adds no tenancy schema or RLS policy migration from 0.16.3. If rolling back after adopting the callback, restore the previous application and package versions together. [Client setup and typed example](./installation#use-a-transaction-opened-by-audit-log) · [0.16.4 composition test](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.6/test/consumer-audit-lifecycle/verify.mjs)

The original [tenancy 0.16.4 release fixture](https://github.com/nestarc/nestjs-tenancy/blob/v0.16.4/test/ecosystem/audit-lifecycle/verify.mjs) used audit-log 0.7.0 and soft-delete 0.7.5. Soft-delete 0.7.6 subsequently added the audit-log 0.8.0 peer range and verified the 0.16.4 composition on Node.js 22.23.4/24.22.1 with Prisma 6.19.3/7.10.1. Check [optional peer ranges](#check-optional-integrations) before changing the Tenancy minor version.

## Upgrade to 0.16.5

```bash
npm install --save-exact @nestarc/tenancy@0.16.5
```

Upgrading from 0.16.4 requires no configuration change, database migration, or cache-key rotation. The patch corrects the JWT documentation and CLI template and adds regression tests for existing behavior. [0.16.5 release notes](https://github.com/nestarc/nestjs-tenancy/releases/tag/v0.16.5)

- **HTTP authentication.** If you copied the earlier JWT setup, register token verification with `app.use(authenticate)` before `app.init()` or `app.listen()`. The extractor checks numeric `exp` and `nbf` claims. Authentication middleware verifies the token, and the application authorizes the caller for the selected tenant. [JWT extraction and authentication](./extractors#jwt-claim)
- **Response caching.** Tenant members can share a cached response for a route. Skip caching when the result is private to the caller, or include the verified user and relevant permissions in the base cache key. [Personalized responses](./caching#responses-that-vary-by-user)
- **Prisma transactions.** Use `tenancyTransaction()` when your code opens the transaction on the raw root client. When another component opens it, pass `tenancyTransactionCallback()` to the owner. Any wrapper around its transaction client must forward the numeric row count from `$executeRaw`. Business work starts only when binding reports exactly one row. [Transaction examples](./installation#interactive-transactions)

## Upgrade to 0.16.6

```bash
npm install --save-exact @nestarc/tenancy@0.16.6
```

- **Update CI jobs.** Both `tenancy init` and `tenancy init --dry-run` exit with code 1 when standard input is not a terminal. Run the wizard interactively, review the generated files, and keep `tenancy-setup.sql` with the matching Prisma schema. From that project directory run `npx @nestarc/tenancy check` in CI. [CLI guide](./cli)
- **Review HTTP setup.** Every newly generated extractor configuration checks whether `request.user.allowedTenantIds` contains the selected tenant. Populate these memberships in verified authentication middleware registered before Nest initialization. For an existing configuration, check that its authorization hook or extractor performs this check using your application's membership model. [Authentication and authorization](./extractors#authentication-before-tenant-extraction)
- **Check transaction wrappers.** Return Prisma's numeric `$executeRaw` result to `tenancyTransactionCallback()`. A result of `1` runs the business callback, and `0` signals a conflicting tenant. Other results, including `undefined` and the string `"1"`, now raise `Invalid tenant binding row count`. If the query itself rejects, the owner receives its original error. [Transaction example](./installation#use-a-transaction-opened-by-audit-log)

The upgrade from 0.16.5 requires no database schema or RLS policy migration. [0.16.6 release notes](https://github.com/nestarc/nestjs-tenancy/blob/v0.16.6/CHANGELOG.md#0166---2026-12-08)

## Upgrade to 0.16.7

```bash
npm install --save-exact @nestarc/tenancy@0.16.7
npm ls @nestarc/tenancy @nestjs/common @nestjs/core @prisma/client
```

From 0.16.6, the database schema, RLS policies and transaction APIs stay the same. NestJS 10 and 11 applications can keep their existing Nest major. Version 0.16.7 imports `ModuleMetadata` from the public NestJS entry point and accepts `^12.0.1` for both NestJS common and core. For NestJS 12 use `NodeNext` for both `module` and `moduleResolution` so TypeScript can resolve Nest's ESM declarations from CommonJS.

The [0.16.7 consumer tests](https://github.com/nestarc/nestjs-tenancy/blob/v0.16.7/scripts/test-peer-compat.js) used the same six NestJS and Prisma pairs as [0.17.0](#verified-package-combinations). The 0.16.7 root declarations still require `@opentelemetry/api` when checking library types. [0.16.7 release notes](https://github.com/nestarc/nestjs-tenancy/blob/v0.16.7/CHANGELOG.md#0167---2026-12-18)

## Upgrade to 0.17.0

**Breaking change.** The Prisma extension no longer detects interactive transactions automatically. From 0.16.7, the database schema, RLS policies and runtime requirements stay the same. [RPC tenant ID validation](./microservice#inbound-context-restoration) remains opt-in.

The [0.17.0 package](https://www.npmjs.com/package/@nestarc/tenancy/v/0.17.0) shipped on December 26, 2026. The [API reference](/api/tenancy/modules) now covers 0.18.0.

### Check optional integrations

Tenancy runs independently. If your application installs other Nestarc packages, check their declared peer ranges and your lockfile before upgrading.

```bash
npm ls @nestarc/tenancy @nestarc/soft-delete @nestarc/inbox
```

| Installed package | Accepted Tenancy versions | Tenancy 0.17.x or 0.18.0 |
| --- | --- | --- |
| [Soft-delete 0.7.7](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.7/package.json) | `^0.15.0 \|\| ^0.16.0 \|\| ^0.18.0` | 0.18.0 only |
| [Soft-delete 0.7.5](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.5/package.json) or [0.7.6](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.6/package.json) | `^0.15.0 \|\| ^0.16.0` | No |
| [Inbox 0.2.2](/packages/inbox/operations#tenancy-018) | `^0.16.2 \|\| ^0.18.0` | 0.18.0 only |
| [Inbox 0.2.0](https://github.com/nestarc/inbox/blob/v0.2.0/package.json) | `^0.16.2` | No |

The [audit and soft-delete example](./installation#use-a-transaction-opened-by-audit-log) uses Tenancy 0.18.0, audit-log 0.9.1 and soft-delete 0.7.7 on NestJS 10/11 and Prisma 6/7. Soft-delete 0.7.7 excludes Tenancy 0.17.x, audit-log 0.9.0 and NestJS 12.

If you use soft-delete 0.7.6, [upgrade soft-delete first](/packages/audit-log/migration#upgrade-audited-deletes-and-restores). Pass `tenancyTransactionCallback(tenancyService, work)` to `withAuditTransaction()` and follow the transaction migration below. Once all peers accept Tenancy 0.18.0, skip the 0.17.0 install command and [install 0.18.0](./installation) directly.

If you use Inbox 0.2.0, [upgrade Inbox to 0.2.2](/packages/inbox/operations#tenancy-018) before or alongside Tenancy 0.18.0. Keep strict peer checks enabled. Inbox requires NestJS 11 and Prisma 7. The [Tenancy security policy](https://github.com/nestarc/nestjs-tenancy/blob/v0.18.0/SECURITY.md#supported-versions) covers only the latest published minor line, now 0.18.x.

### Migrate interactive transactions on 0.16.7

Both helpers are available in 0.16.7. Search for `interactiveTransactionSupport` in application code and shared configuration, then review each `$transaction` call.

| Current configuration | What to change |
| --- | --- |
| Option omitted, ordinary model queries only | Keep `createPrismaTenancyExtension(service)`. The default remains `failClosed: true`. |
| `interactiveTransactionSupport: false` | Delete the option. Ordinary queries behave as before. |
| `interactiveTransactionSupport: true` | Move each transaction to one of the paths below, then delete the option. Deleting it alone leaves those transactions without automatic tenant setup. |

Here `base` is the private Prisma client before applying the tenancy extension. Choose the path that matches the transaction owner.

| Who opens the transaction? | Replacement for `scoped.$transaction(work)` |
| --- | --- |
| Tenancy | `tenancyTransaction(base, service, work, options)` |
| Your application | `base.$transaction(tenancyTransactionCallback(service, work), options)` |
| A component that already supplied `tx` | `await tenancyTransactionCallback(service, work)(tx)` |

Authorize the tenant before starting and keep it fixed throughout the transaction. Use only the supplied `tx` for queries and parameterized SQL. Set required tenant fields on writes because the raw transaction client does not apply `autoInjectTenantId`. An existing owner controls commit, rollback and transaction options. The callback rejects a conflicting tenant binding before business work begins. [Prisma examples](./installation#interactive-transactions)

### Install, verify and roll back

After migrating the calls, run your isolation tests on 0.16.7. Save this working build and lockfile before installing the new version.

```bash
npm install --save-exact --strict-peer-deps @nestarc/tenancy@0.17.0
npm ls @nestarc/tenancy @nestjs/common @nestjs/core @prisma/client
```

TypeScript now rejects either value of the removed option in object literals. At runtime, `true` throws when creating the extension and `false` is ignored. Rebuild the application and repeat the [baseline checks](#establish-a-security-baseline). With the restricted PostgreSQL role, verify that concurrent tenants see only their own rows, failed writes roll back and pooled connections retain no tenant context. If you need to revert, redeploy the saved 0.16.7 build and lockfile together. The explicit transaction helpers work on both releases.

### Standalone types and workers

The root and `@nestarc/tenancy/testing` entry points support `skipLibCheck: false` without the optional OpenTelemetry, cache and event packages. Libraries can import [`TenancySpan`](/api/tenancy/#api-tenancyspan), `TenancySpanAttributes`, `TenancySpanContext` and `TenancyTraceState` as types from `@nestarc/tenancy`. The [cache subpath](./caching) still needs compatible cache peers.

Both `TenancyModule.forRoot()` and `TenancyModule.forRootAsync()` now export the existing `TenancyContext` provider. After registering the module once, [workers in other modules](./installation#delegated-worker-transactions) can inject it alongside `TenancyService`.

### Verified package combinations

The [0.18.0 consumer tests](https://github.com/nestarc/nestjs-tenancy/blob/v0.18.0/scripts/test-peer-compat.js) install the packed release with strict peer checks and compile with TypeScript 5.9.3 and `skipLibCheck: false`. Use `NodeNext` for both `module` and `moduleResolution` on NestJS 12. Rows marked “Omitted” also omit OpenTelemetry. Other rows include `@opentelemetry/api@1.9.1`.

| NestJS | Prisma client | Optional cache and event integrations |
| --- | --- | --- |
| 10.4.22 | 6.19.3 | Both Nest integrations at 2.0.0, cache-manager 5.0.0 |
| 10.4.22 | 7.10.1 | Omitted |
| 11.2.1 | 6.19.3 | Omitted |
| 11.2.1 | 7.10.1 | @nestjs/cache-manager 3.1.3, @nestjs/event-emitter 3.1.0, cache-manager 7.2.8 |
| 12.0.1 | 6.19.3 | Omitted |
| 12.7.2 | 7.10.1 | @nestjs/cache-manager 12.0.5, @nestjs/event-emitter 12.0.3, cache-manager 7.2.8 |

The optional NestJS 12 peers start at `^12.0.5` for cache-manager and `^12.0.3` for event-emitter. The six checks simulate transactions. A separate [concurrent worker test](./installation#delegated-worker-transactions) uses the last combination with PostgreSQL and a generated Prisma client.
