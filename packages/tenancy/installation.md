---
title: "Enable PostgreSQL RLS in NestJS with Prisma"
description: "Install @nestarc/tenancy, generate PostgreSQL row security policies from a Prisma schema, and verify tenant isolation in an existing NestJS app."
---

# Installation

For an existing policy setup, [install only the CLI for Prisma RLS checks in CI](/guide/prisma-rls-check#install). That path leaves your runtime code unchanged.

Use this guide to add PostgreSQL row-level security (RLS) to an existing NestJS app. To try it first, [run the two-tenant example](#run-the-tagged-example) and verify that a cross-tenant request returns `403`.

Select Node.js `^22.23.4 || ^24.22.1` before installing tenancy **0.18.0**. Upgrading from 0.16.x? [Review Prisma transactions and optional integrations](./migration#upgrade-to-0-17-0) before changing the package version.

Already on 0.17.x? [Review the 0.18.0 CLI changes](./migration#upgrade-to-0-18-0). The range `^0.17.0` excludes 0.18.0.

## Add tenancy to an existing app

Install tenancy in a NestJS 10, 11 or `^12.0.1` application with Prisma 6 or 7 and PostgreSQL. For NestJS 12, match the versions of `@nestjs/common` and `@nestjs/core` and set both TypeScript `module` and `moduleResolution` to `NodeNext`. [Verified package combinations](./migration#verified-package-combinations)

```bash
npm install --save-exact @nestarc/tenancy@0.18.0
npm ls @nestarc/tenancy @nestjs/common @nestjs/core @prisma/client prisma
```

No other Nestarc package is required. The root and `@nestarc/tenancy/testing` entry points compile with `skipLibCheck: false` without the optional OpenTelemetry, cache or event packages. If you import `@nestarc/tenancy/cache`, [install the cache peers](./caching) for your NestJS version.

If you are adding Prisma, apply the [Prisma 7.10.1 npm overrides](/guide/prisma-7#install-the-postgresql-adapter) before installing the client and CLI.

```bash
npm install --save-exact @nestarc/tenancy@0.18.0 @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1
npm install --save-exact pg@8.23.1 dotenv@17.4.1
npm install --save-dev --save-exact prisma@7.10.1
npm audit --include=dev
```

The 0.16.2 security update requires upgrading the actual Node binary used by the application, containers, and workers. Installing the npm package does not patch Node's embedded decoder. Update the application's own `body-parser` dependency graph to at least **1.20.9** on the 1.x line or **2.4.0** on the 2.x line, keeping each major compatible with its caller; the source repository's overrides do not propagate to consumers. Check the resolved versions with `npm ls body-parser --all`.

Before upgrading an existing deployment, review [the 0.16.2 deployment sequence](./migration#upgrade-to-0-16-2) and [resource-key separator migration](./non-http-resources#migrating-tenant-resource-key-separators). Empty or ASCII-digit-only separators now fail during `TenantResourceKey` construction. Default `:` keys keep their format, and the patch adds no database schema or RLS migration from 0.16.1.

## Run the tagged example

To try the complete HTTP example with two seeded tenants, start Docker and run the repository scripts from the release tag matching your installed package. For 0.18.0, use the following commands.

```bash
git clone --branch v0.18.0 --depth 1 https://github.com/nestarc/nestjs-tenancy.git
cd nestjs-tenancy
npm ci
npm run example:quickstart:setup
npm run example:quickstart:start
```

The example includes a request that reads Alice's project, a cross-tenant request that returns 403, and a request without valid credentials that returns 401. [Quickstart requests and cleanup](https://github.com/nestarc/nestjs-tenancy/tree/v0.18.0/examples/quickstart)

### Create a standalone NestJS 12 starter

[Compare tenant isolation options](/guide/nestjs-prisma-tenant-isolation) before installing. Check the actual starter lockfile in your checkout. The starter at the release tag below is an upgrade exercise.

The same checkout includes a [standalone starter](https://github.com/nestarc/nestjs-tenancy/tree/v0.18.0/examples/starter) with Prisma 7 and PostgreSQL. Its lockfile pins **0.17.0**. To verify the upgrade, stop the quickstart server and run these commands from the tagged repository root with Docker Compose available. Choose a new destination directory.

```bash
npm run starter -- ../my-tenancy-api
cd ../my-tenancy-api
npm ci
npm test
npm install --save-exact --strict-peer-deps @nestarc/tenancy@0.18.0
npm test
npm start
```

The tests check both transaction helpers and rollback before and after the upgrade. Startup checks two authorized reads and one rejected cross-tenant request, then serves the API on `127.0.0.1:3000`. Press Ctrl+C to stop it and discard its temporary database. Replace the demo credentials with real authentication and membership checks before adapting the starter.

## Quick Start

Authenticate the caller before tenant extraction and verify their membership in the selected tenant. A valid `X-Tenant-Id` value is an identifier, not proof of access. [Register authentication with `app.use()` before `app.init()` or `app.listen()`](./extractors#authentication-before-tenant-extraction); module import order is not an authentication-order guarantee. The examples below use the Express adapter.

### 1. Enable RLS on your PostgreSQL tables

Add a required tenant field to each tenant-scoped Prisma model. This example maps `User.tenantId` to the PostgreSQL TEXT column `public.users.tenant_id`. On populated tables, backfill each row with its tenant before enforcing `NOT NULL`.

```prisma
model User {
  id       String @id @default(uuid()) @db.Uuid
  tenantId String @map("tenant_id")

  @@map("users")
}
```

From the project directory containing `schema.prisma` or `prisma/schema.prisma`, run the interactive generator. For this example select header extraction, UUID tenant IDs, the default `app.current_tenant` setting and no shared models. Check the two generated files and validate the SQL against the same schema.

```bash
npx @nestarc/tenancy init &&
  test -s tenancy-setup.sql &&
  test -s tenancy.module-setup.ts &&
  npx @nestarc/tenancy check
```

Review the generated `tenancy-setup.sql`. For `public.users` it enables and forces RLS, creates an index and grants application access. The generated policies are `tenant_isolation_users`, `tenant_insert_users`, and `tenant_context_guard_users`. The last policy requires non-empty tenant context. [CLI and policy checks](./cli)

Keep the reviewed SQL alongside the Prisma schema. In CI, run `npx @nestarc/tenancy check` from that project directory. The wizard requires interactive standard input, including for `init --dry-run`.

Apply your schema migration first so the tables and columns exist. Have a database administrator provision `app_user` as a non-owner login with `NOSUPERUSER`, `NOBYPASSRLS`, and credentials appropriate for the application. Use the schema-owner connection to apply the reviewed SQL. Set `DATABASE_URL` to the application role's connection for the subsequent live check. Run `doctor` for each tenant-scoped table.

```bash
psql -X -v ON_ERROR_STOP=1 "$MIGRATION_DATABASE_URL" -f tenancy-setup.sql &&
  npx @nestarc/tenancy doctor --json --table=public.users --role=app_user
```

Once two distinct tenants have rows, add `--active`, `--tenant-a=<id>`, and `--tenant-b=<id>` to `doctor` to verify row visibility and context cleanup after commit and rollback. [Live database checks](./cli#audit-the-live-database)

### 2. Register the module

```typescript
import { Module } from '@nestjs/common';
import { TenancyModule } from '@nestarc/tenancy';
import { authorizeTenant } from './auth';

@Module({
  imports: [
    TenancyModule.forRoot({
      tenantExtractor: 'X-Tenant-Id', // header name
      onTenantResolved: authorizeTenant,
    }),
  ],
})
export class AppModule {}
```

Implement the application's `authorizeTenant(tenantId, request)` hook to check that the authenticated user may access the selected tenant. [Bootstrap and authorization example](./extractors#authentication-before-tenant-extraction)

### 3. Extend your Prisma client

Prisma 7 generates the client into an explicit output directory and reads the datasource URL from Prisma Config:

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

Use a schema-owner `MIGRATION_DATABASE_URL` for CLI migrations. The runtime adapter below reads `DATABASE_URL`, which must use the non-owner, `NOBYPASSRLS` application role created above.

Run `npx prisma generate`, then extend the generated client in `src/prisma.service.ts`.

```typescript
import 'dotenv/config';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Prisma } from './generated/prisma/client';
import {
  TenancyService, createPrismaTenancyExtension, tenancyTransaction,
  type TenancyTransactionOptions,
} from '@nestarc/tenancy';

@Injectable()
export class PrismaService implements OnModuleInit {
  private readonly base: PrismaClient;
  readonly client;

  constructor(private readonly tenancyService: TenancyService) {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL!,
    });
    this.base = new PrismaClient({ adapter });
    const scoped = this.base.$extends(
      createPrismaTenancyExtension(tenancyService),
    );
    this.client = { user: scoped.user };
  }

  async onModuleInit() {
    await this.base.$connect();
  }

  withTenantTransaction<T>(
    work: (tx: Prisma.TransactionClient) => Promise<T>,
    options?: TenancyTransactionOptions,
  ): Promise<T> {
    return tenancyTransaction(this.base, this.tenancyService, work, options);
  }
}
```

Application code uses `client.user` for model queries and `withTenantTransaction()` for a group of operations on the same connection. Expose additional model delegates from `scoped` as needed. The provider owns the raw client.

Prisma 6 consumers can keep their existing `@prisma/client` import and client construction. See [Prisma 7 Setup](/guide/prisma-7) for the shared migration checklist.

### 4. Use it

```typescript
import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    // Automatically filtered by RLS — only current tenant's data returned
    return this.prisma.client.user.findMany();
  }
}
```

Send an access token and a tenant ID authorized for its principal.

```bash
curl http://localhost:3000/users \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "X-Tenant-Id: 550e8400-e29b-41d4-a716-446655440000"
```

Tenant-scoped model operations through `client` receive transaction-local context. For raw SQL, use the provider's `withTenantTransaction()` method and bind values on the callback client. When another component owns the transaction, pass it `tenancyTransactionCallback()`. Register `PrismaService`, `UsersService`, and your controller as providers/controllers in your application module.

To measure the cost of setting tenant context, [compare the extension with a manual RLS transaction](./benchmark) using the same database role and rows.

## Extension Options

```typescript
createPrismaTenancyExtension(tenancyService, {
  dbSettingKey: 'app.current_tenant',  // PostgreSQL setting key (default)
  autoInjectTenantId: true,            // Inject the tenant field on create/upsert
  tenantIdField: 'tenantId',           // Prisma field in the User model above
  sharedModels: ['Country', 'Currency'], // Models that skip tenancy client behavior
})
```

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `dbSettingKey` | `string` | `'app.current_tenant'` | PostgreSQL setting name for transaction-local context |
| `autoInjectTenantId` | `boolean` | `false` | Auto-inject tenant ID into `create`, `createMany`, `createManyAndReturn`, `upsert` |
| `tenantIdField` | `string` | `'tenant_id'` | Prisma field name to inject into write data. With `tenantId @map("tenant_id")`, set this to `'tenantId'` |
| `sharedModels` | `string[]` | `[]` | Models that skip the tenancy extension (no `set_config`, no injection); this does not bypass database RLS |
| `failClosed` | `boolean` | `true` | Reject covered model operations without tenant context. Raw SQL requires separate handling. |

`autoInjectTenantId` changes runtime arguments but does not make a required tenant field optional in Prisma's generated TypeScript input. For type-safe `create`/`upsert` code, read the value with `tenancyService.getCurrentTenantOrThrow()` and include it in `data`; the extension overwrites top-level tenant fields from the same resolved context at runtime. It injects into `create`, `createMany`, `createManyAndReturn`, and `upsert.create`, and removes the tenant field from `upsert.update`; nested writes are not traversed. Supply tenant fields in nested write data and enforce them with RLS and tenant-aware foreign keys. Authenticate or cross-check client-supplied tenant identifiers before treating that context as trusted.

> A custom `dbSettingKey` configured in `TenancyModule.forRoot()` also applies to the Prisma extension and both transaction helpers. An explicit conflicting key fails before the helper runs SQL. Use the same setting in your PostgreSQL RLS policies.

> **Migration note:** If you intentionally rely on model queries without tenant context reaching PostgreSQL RLS, set `failClosed: false` explicitly. `sharedModels` and `withoutTenant()` only bypass client-extension behavior; they do not bypass database RLS. Shared tables need an explicit database policy, while cross-tenant administration needs a separate, tightly authorized connection and audit policy.

## Interactive Transactions

Use the extended client for ordinary model queries. It wraps each covered operation in a batch transaction. In 0.17.0 the extension no longer detects interactive transactions. Start them on a client without the per-query extension and use one of the two helpers below.

Both helpers require an authorized tenant and bind it to the transaction's PostgreSQL connection. Keep the tenant fixed. Use the supplied `tx` for every model query and parameterized SQL statement. The raw transaction client does not apply `autoInjectTenantId`, `sharedModels` or `failClosed`. Supply required tenant fields explicitly on writes.

### Open a tenant-scoped transaction

The provider above calls `tenancyTransaction()` on its private root client. Application code calls the provider method with a typed callback. For example, these two reads see the same PostgreSQL snapshot and tenant.

```typescript
const result = await prisma.withTenantTransaction(async (tx) => ({
  total: await tx.user.count(),
  users: await tx.user.findMany({ orderBy: { id: 'asc' }, take: 25 }),
}), {
  maxWait: 2_000,
  timeout: 5_000,
  isolationLevel: 'RepeatableRead',
});
```

The helper forwards Prisma's public `maxWait`, `timeout`, and `isolationLevel` transaction options, resolves the tenant before opening the transaction, and applies transaction-local `set_config()` before your callback. Use `tx` for each operation and supply the authorized tenant field explicitly on inserts. Prisma 7.10.1 with `PrismaPg` and Prisma 6.19.3's native engine enforce `maxWait` under pool contention. Prisma 6.19.3 with `PrismaPg` accepts the option but does not enforce it under adapter-pool contention; enforce admission outside the helper or use the native engine when that bound is required.

### Bind a transaction opened by your application

When your provider opens the transaction, wrap its work in `tenancyTransactionCallback()`. For the `User` model above, add this method to `PrismaService` and import `tenancyTransactionCallback` from `@nestarc/tenancy`.

```typescript
createUser() {
  const work = async (tx: Prisma.TransactionClient) => {
    const tenantId = this.tenancyService.getCurrentTenantOrThrow();
    return tx.user.create({ data: { tenantId } });
  };

  return this.base.$transaction(
    tenancyTransactionCallback(this.tenancyService, work),
    { timeout: 5_000 },
  );
}
```

If the owner already passed you its transaction client, use `await tenancyTransactionCallback(service, work)(tx)` on that same client. The owner controls commit, rollback, timeout and isolation. The callback rejects a conflicting tenant binding before `work` runs. [Callback API](/api/tenancy/#api-tenancytransactioncallback)

If the owner wraps Prisma's transaction client, return Prisma's numeric row count from `$executeRaw`. A count of `1` runs the business callback. A count of `0` rejects with a tenant conflict. Since 0.16.6, any other result (including `undefined` or the string `"1"`) rejects with `Invalid tenant binding row count`. If the binding query throws, the original database error reaches the transaction owner.

### Use a transaction opened by audit-log

For tenant-scoped PostgreSQL deletes and restores, [install tenancy 0.18.0, audit-log 0.9.1 and soft-delete 0.7.7](/packages/audit-log/installation#optional-atomic-soft-delete-lifecycle). Use Node.js `^22.23.4 || ^24.22.1`, NestJS 10/11 and Prisma 6/7. If you use soft-delete 0.7.6, [upgrade it first](./migration#check-optional-integrations).

Derive a dedicated client from the same base Prisma client. Apply the audit extension first with `consistency: 'atomic-required'` and a tenant resolver that reads the authorized context. Then apply the soft-delete extension with `auditLifecycle: 'atomic-required'`. Keep the per-query tenancy extension on the client used for ordinary queries. [Integration guide](/guide/prisma-extension-chaining)

Pass `tenancyTransactionCallback(tenancyService, work)` directly to `withAuditTransaction()` so audit-log controls commit and rollback.

```typescript
import { tenancyTransactionCallback } from '@nestarc/tenancy';
import type { Prisma } from './generated/prisma/client';

// lifecycle is the audit + soft-delete client configured above.
await lifecycle.withAuditTransaction(tenancyTransactionCallback(
  tenancyService,
  async (tx: Prisma.TransactionClient) => tx.invoice.delete({ where: { id: invoiceId } }),
));
```

The wrapper reads the authorized tenant when the owner invokes it and passes through the owner's transaction client. It rejects a missing tenant context, a root Prisma client or a conflicting tenant binding before `work` runs. [Lifecycle client and transaction types](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.7/README.md#atomic-audit-log-integration)

### Delegated worker transactions

Register `TenancyModule.forRoot()` or `TenancyModule.forRootAsync()` once. Starting with 0.17.0, both export the existing `TenancyContext` provider. A worker in another Nest module can inject it alongside `TenancyService` without declaring a second provider.

Suppose a worker receives an approved role change. On each attempt the host authenticates the caller, checks the principal's membership and the agent's current grant, and loads the task from its trusted store. Use the authorized tenant to establish context. Treat the tenant on the stored task as an independent check. A tool argument or queue header cannot establish authorization.

The host calls `worker.run()` with the authorized tenant, the stored task's tenant and a transaction the owner already opened.

```typescript
import { Injectable } from '@nestjs/common';
import { TenancyContext, TenancyService, tenancyTransactionCallback } from '@nestarc/tenancy';
import type { Prisma } from './generated/prisma/client';

@Injectable()
export class TaskWorker {
  constructor(
    private readonly context: TenancyContext,
    private readonly service: TenancyService,
  ) {}

  async run<T>(
    authorizedTenant: string,
    taskTenant: string,
    tx: Prisma.TransactionClient,
    work: (bound: Prisma.TransactionClient) => Promise<T>,
  ) {
    if (!authorizedTenant || this.service.isTenantBypassed() || authorizedTenant !== taskTenant) {
      throw new Error('Unauthorized worker context');
    }
    return this.context.run(authorizedTenant, () =>
      tenancyTransactionCallback(this.service, work)(tx),
    );
  }
}
```

Run every business query on `bound`. A different tenant already bound to the transaction causes rejection. Await all work inside the context and let the transaction owner handle rollback.

The [Actions 0.2.0 Prisma store](https://github.com/nestarc/actions/blob/v0.2.0/examples/prisma/src/store.ts) uses one audit-owned transaction for the action record, domain write and Outbox events. The ledger and [approval binding table](/packages/actions/approval#approval-binding) both use `nestarc.tenant_id` in their RLS policies. Set `dbSettingKey` to `nestarc.tenant_id` when adapting the example. Tenancy defaults to `app.current_tenant`.

To reproduce the [0.18.0 isolation test](https://github.com/nestarc/nestjs-tenancy/blob/v0.18.0/test/compat/fixture/templates/background.ts), run `npm ci` from the tagged checkout. Set `TENANCY_TEST_DATABASE_URL` to a disposable local PostgreSQL database named `tenancy_test` with a setup administrator, then run `npm run test:compat:postgres`. The fixture creates and removes a temporary schema and restricted login. Two tenants update their own rows concurrently under forced RLS. The test also checks zero business writes for rejected contexts, rollback on failure, and no visible rows on either pooled connection after context cleanup.

### Migrate from transparent transaction detection

Tenancy 0.17.0 removed `interactiveTransactionSupport`. If you set it to `true`, migrate each transaction on 0.16.7 before removing the option. Deleting it alone leaves existing interactive transactions without automatic tenant setup. If you set it to `false`, remove the option and keep the extension for ordinary queries. [Upgrade steps and rollback](./migration#upgrade-to-0-17-0)

## PgBouncer transaction mode

The pooler verification lane introduced in 0.15 verifies PgBouncer transaction mode with `pool_mode = transaction` and `max_prepared_statements = 200`. Use a direct PostgreSQL URL for Prisma CLI and migrations, and route runtime application queries through the pooler URL. With the pinned PgBouncer 1.25.2 configuration, do not add the legacy `pgbouncer=true` URL parameter.

The pinned lane uses PostgreSQL 16.14, PgBouncer 1.25.2 transaction mode, Prisma 6.19.3, and Prisma 7.10.1. The 0.18.0 tests exercise both `tenancyTransaction()` and `tenancyTransactionCallback()`, including rejection of a conflicting tenant on an existing transaction. The release matrix covers reused and replaced physical backends, tenant A → tenant B → no-context isolation, commit, callback/database rollback, timeout, pool contention, and concurrent clients on both Prisma 6 and 7. Managed poolers and custom settings are outside that exact contract, so reproduce the same isolation suite with your production configuration before rollout. [Release CI matrix](https://github.com/nestarc/nestjs-tenancy/blob/v0.18.0/.github/workflows/ci.yml#L163-L183)

## Current RLS and setting-key contract

Set a custom `dbSettingKey` once on `TenancyModule`. The Prisma extension, `tenancyTransaction()`, and `tenancyTransactionCallback()` inherit it. Generate SQL with the same key.

Since 0.16, the CLI checks for exactly one required scalar Prisma `String` mapping per tenant column. UUID columns use a reset-safe UUID predicate, while TEXT-family columns keep text comparisons. Every generated tenant table also needs a restrictive non-empty-context policy. Apply the reviewed SQL with `psql -v ON_ERROR_STOP=1` and run `tenancy check` plus the live `tenancy doctor`. See [the upgrade procedure](./migration#upgrade-to-0-16), including existing-policy preservation and generated-name changes.

## HTTP adapter prerequisites

Core hooks use the small `TenancyRequest` / `TenancyResponse` interfaces. Express supplies `path` and response helpers; Fastify middleware can receive raw Node request/response objects instead of `FastifyRequest` / `FastifyReply`. Register authentication and cookie parsing at the middleware stage, and use response methods appropriate to the actual object. From 0.16.1, `PathTenantExtractor` uses `request.url` when `request.path` is absent; see [path extraction and earlier-version guidance](./extractors#path-parameter). Public structural types alone do not establish full adapter integration coverage.
