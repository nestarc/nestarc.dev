---
title: "Set Up Prisma Soft Delete in NestJS"
description: "Install @nestarc/soft-delete and configure the Prisma extension with deletedAt column support."
---

# Installation & Quick Start

## Installation

Read the [agent guide](./agent-guide) before enabling cascade, nested reads or actor tracking. This release supports NestJS 10/11 and Prisma 5/6/7. **Stop on NestJS 12** or a conflicting optional peer. Installing unversioned NestJS peers can replace a compatible version with an unsupported major.

### Try the trash bin before changing your app {#try-it}

[Download the trash bin example](/examples/soft-delete-0.7.7.zip) and open a terminal in the download directory. Use Node.js 24.23.0 and npm 11.21.3 for this trial. Replace the sample URL with a disposable PostgreSQL database on `localhost` or `127.0.0.1`. Use a role with permission to create schemas and omit URL query parameters.

```sh
unzip soft-delete-0.7.7.zip
cd examples/trash-bin
export DATABASE_URL='postgresql://test:test@127.0.0.1:5432/soft_delete_test'
npm ci --strict-peer-deps
npm test
```

The three checks cover anonymous deletion (401), normal reads, `deletedBy`, member access (403), admin restore and the 30-day purge cutoff. The example uses one `Article` model with cascade disabled.

### Existing NestJS app {#existing-app}

Keep the app's current NestJS, Prisma, `reflect-metadata` and `rxjs` versions if they satisfy the [release manifest](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.7/package.json). Check the lockfile first and add only soft-delete.

```bash
node --version
npm ls @nestjs/common @nestjs/core @prisma/client prisma
npm install --save-exact --strict-peer-deps @nestarc/soft-delete@0.7.7
npm ls @nestarc/soft-delete @nestjs/common @nestjs/core @prisma/client
```

### New NestJS 11 project with Prisma 7 {#new-project}

Use these pins in an empty project with a `package.json` and PostgreSQL. The trial uses Node.js 24.23.0, NestJS 11.2.12, Prisma 7.10.1 and PostgreSQL 16.16. Keep the Prisma CLI, client and driver adapter on the same release.

For a reproducible trial, start with the [example and lockfile](#try-it). For a new project, merge the [Prisma 7.10.1 npm overrides](/guide/prisma-7#install-the-postgresql-adapter) for `effect` and `mysql2` before running these commands. Review your lockfile and run `npm audit --include=dev` before adopting those versions.

```bash
npm install --strict-peer-deps --save-exact @nestarc/soft-delete@0.7.7 \
  @nestjs/common@11.2.12 @nestjs/core@11.2.12 @nestjs/platform-express@11.2.12 \
  @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 pg@8.23.1 \
  reflect-metadata@0.2.2 rxjs@7.8.2
npm install --save-dev --save-exact --strict-peer-deps prisma@7.10.1 dotenv@16.6.1 \
  typescript@5.9.3 @types/node@24.19.5 @types/pg@8.20.3
npm ls @nestarc/soft-delete @nestjs/common @nestjs/core @prisma/client prisma
```

### Optional integrations

The basic trash and restore setup needs no event emitter, scheduler, audit or tenancy package. Add integrations individually, using versions compatible with your installed framework. For the NestJS 11 example:

```bash
# For lifecycle events
npm install --strict-peer-deps @nestjs/event-emitter@3

# For scheduled purge jobs
npm install --strict-peer-deps @nestjs/schedule@5
```

---

## Compatibility

Standalone soft-delete supports NestJS 10/11, Prisma 5/6/7 and Node.js `^20.19.0 || ^22.12.0 || >=24.0.0`. Cascade and relation filters require explicit DMMF metadata on every supported Prisma version. The package tests these combinations in CI.

| Node.js | NestJS | Prisma | Scope |
|---|---|---|---|
| 20 | 10 | 5 | lint, unit tests, build |
| 22 | 11 | 6 | lint, unit tests, build |
| 24 | 11 | 7 | lint, unit tests, build, PostgreSQL E2E |

### Optional Tenancy and Audit Log integrations

Soft-delete 0.7.7 adds Tenancy `^0.18.0` and Audit Log `^0.9.1` to the existing optional peer ranges.

- `@nestarc/tenancy` accepts `^0.15.0 || ^0.16.0 || ^0.18.0`.
- `@nestarc/audit-log` accepts `^0.4.1 || ^0.5.0 || ^0.6.0 || ^0.7.0 || ^0.8.0 || ^0.9.1`.

Use **Node.js `^22.23.4 || ^24.22.1`, NestJS 10/11 and Prisma 6/7** for the current PostgreSQL lifecycle example. NestJS 12, Tenancy 0.17.x and Audit Log 0.9.0 fall outside soft-delete's peer ranges. Check each dependency's Node.js requirements if you keep an older combination.

For a new [atomic audit lifecycle](#atomic-audit-lifecycle) setup, install these exact versions.

```bash
npm install --save-exact --strict-peer-deps @nestarc/soft-delete@0.7.7 @nestarc/audit-log@0.9.1 @nestarc/tenancy@0.18.0
```

The [PostgreSQL checks](./events#release-compatibility-checks) cover 16 combinations of Tenancy 0.16.4/0.18.0, Audit Log 0.8.0/0.9.1, Node.js 22.23.4/24.22.1 and Prisma 6.19.3/7.10.1 with NestJS 11.2.1. The development suite still uses Audit Log 0.4.1 and Tenancy 0.15.0.

The example below requires the public Tenancy callback and an audit client that supports atomic lifecycle operations. A best-effort audit client fails before a lifecycle mutation runs. See the separate [audit-to-Outbox guide](/packages/audit-log/atomic-outbox) for delivery.

### Upgrade to 0.7.7

Soft-delete 0.7.6 excludes Tenancy 0.18.0 and Audit Log 0.9.1. Upgrade in stages to keep peer checks enabled. No soft-delete schema change or lifecycle protocol migration is required.

1. Upgrade soft-delete to 0.7.7 while keeping Tenancy 0.16.4 and Audit Log 0.8.0.
2. Pass `tenancyTransactionCallback()` to `withAuditTransaction()` on the [dedicated lifecycle client](#atomic-audit-lifecycle). Move any remaining interactive transactions to explicit tenant binding, then remove `interactiveTransactionSupport`. Review the [transaction migration](/packages/tenancy/migration#upgrade-to-0-17-0) before changing Tenancy.
3. Upgrade [Tenancy to 0.18.0](/packages/tenancy/migration#upgrade-to-0-18-0) and [Audit Log to 0.9.1](/packages/audit-log/migration) one at a time. After each upgrade, use a test database to attempt a cross-tenant delete and verify that the row and its audit history stay unchanged. Force an audit insert to fail and confirm that earlier writes roll back.

[Package manifest](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.7/package.json) · [Release notes](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.7/CHANGELOG.md) · [PostgreSQL fixture](https://github.com/nestarc/nestjs-soft-delete/tree/v0.7.7/test/consumer-audit-lifecycle) · [Verification workflow](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.7/.github/workflows/tenancy-candidate.yml)

### Upgrade to 0.7.6

For apps that still use Tenancy 0.16.4 and Audit Log 0.8.0, [soft-delete 0.7.6](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.6/CHANGELOG.md) was the first release to accept Audit Log 0.8.0. It also corrected the Quick Start provider exports and generated model types. The same client and public callback work with soft-delete 0.7.7.

### Upgrade to 0.7.5

Version 0.7.5 fixes the installed package's root/testing boundary: both entry points now share
service classes, injection tokens, event emitter, and context within the same module format.
Use CommonJS for both entry points or ESM for both; mixing a CommonJS root with ESM testing
imports does not establish shared identity. `TestSoftDeleteModule.register()` also installs the
production cascade provider when cascade is configured. Supply the same cascade options and
DMMF to the extension and test module; missing DMMF fails initialization.

No database migration or peer-range change is required from 0.7.4. The production-module test
setup remains valid, and 0.7.5 can also use the [testing module setup](./events#testsoftdeletemodule-in-0-7-5).

---

## Quick Start

### 1. Prisma schema

Use Prisma 7's generated-client output and add `deletedAt` (and optionally `deletedBy`) to every model you want to soft-delete:

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

model User {
  id        Int      @id @default(autoincrement())
  email     String   @unique
  name      String
  deletedAt DateTime?
  deletedBy String?
}
```

Move the CLI datasource URL into Prisma Config:

```typescript
// prisma.config.ts
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: { url: env('DATABASE_URL') },
});
```

A plain `@unique` still includes soft-deleted rows. If a value must be reusable after deletion, remove the global unique constraint and add a database-specific active-row unique index. See [Cascade & Unique Constraints](./cascade#active-row-unique-constraints).

Point `DATABASE_URL` at an isolated development database, review the migration and generate the client before compiling the example.

```bash
npx prisma migrate dev --create-only --name add_soft_delete
# Review the generated SQL, then apply it to this development database.
npx prisma migrate dev
npx prisma generate
```

### 2. Set up PrismaService

Apply the soft-delete extension in your `PrismaService`. It intercepts `delete()` calls and injects query filters. The query-only extension preserves the generated model API; this factory narrows its schema-independent package type so `client.user` retains the generated types:

```typescript
// prisma.service.ts
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';
import { createPrismaSoftDeleteExtension } from '@nestarc/soft-delete';

function createSoftDeleteClient(base: PrismaClient) {
  return base.$extends(createPrismaSoftDeleteExtension({
    softDeleteModels: ['User'],
    deletedAtField: 'deletedAt',
    deletedByField: 'deletedBy',
  })) as unknown as Omit<PrismaClient, '$on' | '$use'>;
}

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly base = new PrismaClient({ adapter });
  readonly client = createSoftDeleteClient(this.base);

  async onModuleInit() {
    await this.base.$connect();
  }

  async onModuleDestroy() {
    await this.base.$disconnect();
  }
}
```

> **Important:** Use `prisma.client.user.delete()` (the extended client) for soft-delete behavior.
> Calling `delete()` on the unextended base client permanently deletes rows.

The basic setup above does not need DMMF. If you enable cascade or relation filters, follow [DMMF for Cascade and Relation Filters](#dmmf-for-cascade-and-relation-filters) and pass the same metadata to the extension and module.

::: tip Atomic lifecycle evidence
Version 0.7.7 can record soft-delete, restore, purge, cascade, and bounded bulk work through
`@nestarc/audit-log`. Apply audit-log before soft-delete on the lifecycle client and configure
`auditLifecycle: 'atomic-required'`. To bind a tenant to that client's transaction, follow the
[atomic lifecycle setup](#atomic-audit-lifecycle).
:::

### 3. Register the module

Export the extended client from a global provider module. `SoftDeleteModule.forRoot()` resolves
`prismaServiceToken` inside its own module; placing `PrismaService` only in the parent
`AppModule.providers` does not make that dependency visible.

```typescript
// prisma.module.ts
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

export const EXTENDED_PRISMA = Symbol('EXTENDED_PRISMA');

@Global()
@Module({
  providers: [
    PrismaService,
    {
      provide: EXTENDED_PRISMA,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => prisma.client,
    },
  ],
  exports: [PrismaService, EXTENDED_PRISMA],
})
export class PrismaModule {}
```

```typescript
// app.module.ts
import { Module } from '@nestjs/common';
import { SoftDeleteModule } from '@nestarc/soft-delete';
import { PrismaModule, EXTENDED_PRISMA } from './prisma.module';
import { UsersController } from './users.controller';

@Module({
  imports: [
    PrismaModule,
    SoftDeleteModule.forRoot({
      softDeleteModels: ['User'],
      deletedAtField: 'deletedAt',
      deletedByField: 'deletedBy',
      actorExtractor: (req) => req.user?.id ?? null,
      prismaServiceToken: EXTENDED_PRISMA,
    }),
  ],
  controllers: [UsersController],
})
export class AppModule {}
```

For `actorExtractor`, authenticate the request before the package middleware runs, for example by registering authenticated identity middleware with `app.use()` before `app.init()` or `app.listen()`. If a guard first populates `req.user`, the extractor can record `null`. Verify the stored `deletedBy` value before testing restore, which clears it.

`SoftDeleteModule` is global — you do not need to import it in feature modules. The minimal
schema and quick start configure `User` only. Add a `Post` model with deletion fields before
adopting the multi-model examples below. For a non-global provider module, use
`forRootAsync({ imports: [PrismaModule], ... })` to make its exported client token visible.

### DMMF for Cascade and Relation Filters

Cascade and relation-filter lookup require full Prisma DMMF metadata. Audited bulk operations on models whose primary key is not named `id` also need this metadata, even without cascade. Pin `@prisma/internals` to exactly the same version as `prisma`:

```bash
# For the Prisma 7.10.1 example
npm install --save-exact --strict-peer-deps @prisma/internals@7.10.1
```

Prisma 7.10.1 types the metadata returned by `getDMMF()` as read-only. Soft-delete 0.7.7's `PrismaDmmfLike` type expects mutable arrays. Copy the model, field, and relation-key arrays when you load the schema:

```typescript
// prisma.dmmf.ts
import { readFileSync } from 'node:fs';
import prismaInternals from '@prisma/internals';
import type { PrismaDmmfLike } from '@nestarc/soft-delete';

const datamodel = readFileSync('prisma/schema.prisma', 'utf8');
const { datamodel: schema } = await prismaInternals.getDMMF({ datamodel });

export const prismaDmmf: PrismaDmmfLike = {
  datamodel: {
    models: schema.models.map(({ name, fields }) => ({
      name,
      fields: fields.map(field => ({
        ...field,
        relationFromFields: [...(field.relationFromFields ?? [])],
      })),
    })),
  },
};
```

Use the same metadata for the Prisma extension and the Nest module:

```typescript
import { createPrismaSoftDeleteExtension, SoftDeleteModule } from '@nestarc/soft-delete';
import { prismaDmmf } from './prisma.dmmf';

const cascade = { User: ['Post'] };

const client = basePrisma.$extends(
  createPrismaSoftDeleteExtension({
    softDeleteModels: ['User', 'Post'],
    cascade,
    dmmf: prismaDmmf,
  }),
);

SoftDeleteModule.forRoot({
  softDeleteModels: ['User', 'Post'],
  cascade,
  dmmf: prismaDmmf,
  prismaServiceToken: EXTENDED_PRISMA,
});
```

`@prisma/internals` has no semantic-versioning guarantee and is not a runtime dependency of soft-delete. Keep the explicit metadata boundary in application code and cover it with startup or integration tests.

### Atomic Audit Lifecycle

For PostgreSQL, use **tenancy 0.18.0**, **audit-log 0.9.1**, and **soft-delete 0.7.7** to commit a tenant's deletion or restore with its audit records. Add a tenant column to each tenant-scoped model, including cascade children. Enforce RLS on the business and audit tables, use a restricted application role, and authorize the tenant before entering the callback. The [release fixture](https://github.com/nestarc/nestjs-soft-delete/tree/v0.7.7/test/consumer-audit-lifecycle) includes the SQL grants, policies, and rollback checks.

Build a dedicated lifecycle client from the base Prisma client. Apply audit-log first and soft-delete second. Keep the per-query tenancy extension on the separate client used for ordinary queries. Tenancy 0.18.0 requires explicit tenant binding for interactive transactions. Use the public `tenancyTransactionCallback()` inside `withAuditTransaction()`. Configure audit actor identity separately through audit middleware or `AuditContext.runAs()`.

```typescript
// prisma.service.ts
import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from './generated/prisma/client';
import { tenancyTransactionCallback, TenancyService } from '@nestarc/tenancy';
import { createAuditExtension, type AuditTransactionMethods } from '@nestarc/audit-log';
import { createPrismaSoftDeleteExtension } from '@nestarc/soft-delete';
import { prismaDmmf } from './prisma.dmmf';

export const lifecycleOptions = {
  softDeleteModels: ['User', 'Post'],
  cascade: { User: ['Post'] },
  dmmf: prismaDmmf,
  auditLifecycle: 'atomic-required' as const,
  auditMaxBatchRecords: 1000,
};

@Injectable()
export class PrismaService implements OnModuleInit {
  readonly base = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
  });
  readonly lifecycleClient;

  constructor(private readonly tenancy: TenancyService) {
    this.lifecycleClient = this.base
      .$extends(createAuditExtension({
        consistency: 'atomic-required',
        trackedModels: lifecycleOptions.softDeleteModels,
        maxBatchRecords: lifecycleOptions.auditMaxBatchRecords,
        databaseMapping: {
          User: { tableName: 'User' },
          Post: { tableName: 'Post' },
        },
        tenantRequired: true,
        tenantResolver: () => tenancy.getCurrentTenantOrThrow(),
        prismaModule: { Prisma },
      }))
      .$extends(createPrismaSoftDeleteExtension(lifecycleOptions));
  }

  withTenantAuditTransaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>) {
    // soft-delete's declarations omit the audit method preserved at runtime.
    const owner = this.lifecycleClient as unknown as Pick<
      AuditTransactionMethods<Prisma.TransactionClient>, 'withAuditTransaction'
    >;
    return owner.withAuditTransaction(tenancyTransactionCallback(this.tenancy, work));
  }

  async onModuleInit() {
    await this.base.$connect();
  }
}
```

Inject this exact lifecycle client into `SoftDeleteModule` so service operations such as `restore()` join the audit transaction. Export its provider from your Prisma module:

```typescript
// prisma.module.ts
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

export const LIFECYCLE_PRISMA = Symbol('LIFECYCLE_PRISMA');

@Global()
@Module({
  providers: [
    PrismaService,
    {
      provide: LIFECYCLE_PRISMA,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => prisma.lifecycleClient,
    },
  ],
  exports: [PrismaService, LIFECYCLE_PRISMA],
})
export class PrismaModule {}
```

Register the service with the same lifecycle options as the extension:

```typescript
SoftDeleteModule.forRoot({
  ...lifecycleOptions,
  prismaServiceToken: LIFECYCLE_PRISMA,
});
```

Run lifecycle writes in an authorized tenant context. Direct Prisma writes use the callback's `tx`. Service calls use the injected lifecycle client and its active audit transaction:

```typescript
await prisma.withTenantAuditTransaction((tx) =>
  tx.user.delete({ where: { id } }),
);

await prisma.withTenantAuditTransaction(() =>
  softDelete.restore('User', { id }),
);
```

Keep one authorized tenant throughout the callback and supply tenant fields explicitly for inserts. Map each tracked model and cascade child to its actual database table. Align `auditMaxBatchRecords` with audit-log's `maxBatchRecords` for bulk operations. For setup with ordinary tenant-scoped queries and a complete Prisma service, see [Prisma extension chaining](/guide/prisma-extension-chaining).

### 4. Use in a controller

Supply your application's `AdminGuard` for deletion, the all-records list and restore. `@WithDeleted()` and `@OnlyDeleted()` only change which rows a query returns. Run the [trash and restore checks](./agent-guide#verify) before enabling purge.

The controller below belongs to the basic non-audit quick start. If you enabled the atomic audit
lifecycle setup above, do not call either lifecycle path directly; use the atomic variants after
this example.

```typescript
// users.controller.ts
import { Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { SoftDeleteService, WithDeleted } from '@nestarc/soft-delete';
import { AdminGuard } from './admin.guard';
import { PrismaService } from './prisma.service';

@Controller('users')
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly softDelete: SoftDeleteService,
  ) {}

  // Soft-deletes the user (sets deletedAt) via the extended client
  @Delete(':id')
  @UseGuards(AdminGuard)
  remove(@Param('id') id: string) {
    return this.prisma.client.user.delete({ where: { id: +id } });
  }

  // Normal findMany — deleted users are automatically excluded
  @Get()
  findAll() {
    return this.prisma.client.user.findMany();
  }

  // Include soft-deleted users in results
  @Get('all')
  @UseGuards(AdminGuard)
  @WithDeleted()
  findAllIncludingDeleted() {
    return this.prisma.client.user.findMany();
  }

  // Restore a soft-deleted user
  @Post(':id/restore')
  @UseGuards(AdminGuard)
  restore(@Param('id') id: string) {
    return this.softDelete.restore('User', { id: +id });
  }
}
```

With `auditLifecycle: 'atomic-required'`, use the tenant-bound method from the [lifecycle setup](#atomic-audit-lifecycle) for both controller paths:

```typescript
remove(@Param('id') id: string) {
  return this.prisma.withTenantAuditTransaction((tx) =>
    tx.user.delete({ where: { id: +id } }),
  );
}

restore(@Param('id') id: string) {
  return this.prisma.withTenantAuditTransaction(() =>
    this.softDelete.restore('User', { id: +id }),
  );
}
```

---

## Configuration

All options for `SoftDeleteModule.forRoot()`:

| Option | Type | Default | Description |
|---|---|---|---|
| `softDeleteModels` | `string[]` | — | **Required.** Model names to enable soft-delete for. |
| `deletedAtField` | `string` | `'deletedAt'` | Prisma field that stores the soft-delete timestamp. |
| `deletedByField` | `string \| null` | `null` | Prisma field to store the actor ID who deleted the record. |
| `actorExtractor` | `(req: any) => string \| null` | `undefined` | Function to extract the actor ID from the incoming request. |
| `cascade` | `Record<string, string[]>` | `undefined` | Parent-to-children cascade map (see Cascade section). |
| `maxCascadeDepth` | `number` | `3` | Maximum depth for recursive cascade operations. |
| `dmmf` | `PrismaDmmfLike` | `undefined` | Explicit Prisma DMMF required for cascade, relation filters, and audited bulk operations on custom primary keys. |
| `relationFilters` | `boolean \| RelationFilterOptions` | `false` | Opt in to active-only filtering for to-many `include` and `select` trees. |
| `auditLifecycle` | `'atomic-required'` | `undefined` | Require the same-transaction `@nestarc/audit-log` lifecycle bridge. |
| `auditMaxBatchRecords` | `number` | `1000` | Maximum rows converted to record-level `deleteMany`/`restoreMany` audit mutations. |
| `prismaServiceToken` | `any` | — | **Required.** DI token for the query client; in audit lifecycle mode it must resolve to the exact fully composed client. |
| `enableEvents` | `boolean` | `false` | Emit lifecycle events. Requires `@nestjs/event-emitter`. |

### Async registration

```typescript
SoftDeleteModule.forRootAsync({
  imports: [ConfigModule, PrismaModule],
  prismaServiceToken: EXTENDED_PRISMA,
  useFactory: (config: ConfigService) => ({
    softDeleteModels: config.getOrThrow<string>('SOFT_DELETE_MODELS').split(','),
    deletedAtField: 'deletedAt',
    prismaServiceToken: EXTENDED_PRISMA,
  }),
  inject: [ConfigService],
});
```

Relation filtering is intentionally opt-in to preserve the 0.4 query shape. Configure it on the Prisma extension and follow the [Relation Filters](./relation-filters) guide before enabling it in production.

## Tenancy 0.16 compatibility

Soft-delete 0.7.7 retains the optional `^0.15.0 || ^0.16.0` Tenancy ranges introduced in 0.7.2. If you stay on Tenancy 0.16.4, use Node.js `^22.23.4 || ^24.22.1`. Follow the [Tenancy 0.16 migration](/packages/tenancy/migration#upgrade-to-0-16) for RLS and event changes and the [0.16.2 upgrade sequence](/packages/tenancy/migration#upgrade-to-0-16-2) for runtime, parser and resource key requirements. Check your exact combination against the [release tests](./events#release-compatibility-checks).
