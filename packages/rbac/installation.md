---
title: "Set Up NestJS RBAC with Prisma"
description: "Install @nestarc/rbac and register RbacModule with in-memory or Prisma-backed storage."
---

# Installation

This example starts with a NestJS 11 app. If the app is missing the framework peers, install them before adding RBAC. Keep your HTTP adapter on the same release.

```bash
npm install --save-exact --strict-peer-deps @nestjs/common@11.2.16 @nestjs/core@11.2.16 reflect-metadata@0.2.2 rxjs@7.8.2
```

Pin the release used by this guide. Review the [package overview](./) before choosing a newer release.

```bash
npm install --save-exact --strict-peer-deps @nestarc/rbac@0.2.2
```

For Prisma/PostgreSQL storage on Prisma 6, apply the [Prisma 6.19.3 npm overrides](/guide/prisma-7#existing-prisma-6-projects) to your application before installing.

```bash
npm install --save-exact --strict-peer-deps @prisma/client@6.19.3
npm install --save-dev --save-exact --strict-peer-deps prisma@6.19.3
```

RBAC 0.2.2 Prisma storage supports Prisma 5, 6, and 7. Pin client and CLI to matching versions; the commands above retain Prisma 6 client construction. Prisma 7 uses explicit generated output and a matching driver adapter.

The helpers added in 0.2.0 are additive to 0.1. No database migration is required for the typed-permission, strict-options, decision-detail, audit adapter, or change-publisher APIs. Upgrading to 0.2.2 also changes identity reconciliation and mutation outcomes; follow the [migration checklist](./migration-0.2#upgrade-from-0-2-0-0-2-1-to-0-2-2).

## In-memory setup

Use in-memory storage for tests, examples, or small single-process deployments:

```ts
import { Module } from '@nestjs/common';
import { InMemoryRbacStorage, RbacModule } from '@nestarc/rbac';

@Module({
  imports: [
    RbacModule.forRoot({
      storage: new InMemoryRbacStorage(),
      tenant: {
        requiredByDefault: true,
        allowGlobalRolesInTenant: false,
      },
    }),
  ],
})
export class AppModule {}
```

## Strict production setup

`createStrictRbacOptions()` provides a fail-closed starting point while preserving explicit overrides:

```ts
import {
  createStrictRbacOptions,
  InMemoryRbacStorage,
  RbacModule,
} from '@nestarc/rbac';

RbacModule.forRoot(
  createStrictRbacOptions({
    storage: new InMemoryRbacStorage(),
  }),
);
```

The helper enables these defaults:

| Option | Strict default | Effect |
|--------|----------------|--------|
| `requireMetadata` | `true` | Routes without RBAC metadata deny unless marked with `@SkipRbac()`. |
| `tenant.requiredByDefault` | `true` | Protected routes require a tenant unless explicitly configured otherwise. |
| `tenant.allowGlobalRolesInTenant` | `false` | Global roles do not implicitly satisfy tenant checks. |
| `storageErrors` | `'deny'` | Storage failures deny authorization instead of allowing access. |
| `logAllowedDecisions` | `false` | Avoid high-volume allow logs unless explicitly enabled. |
| `writeValidation.rejectTenantMismatch` | `true` | Reject cross-tenant subject and role writes. |
| `writeValidation.rejectResourceWithoutTenant` | `true` | Reject resource bindings without a tenant. |

Register `RbacGuard` globally when every application route should opt into RBAC or explicitly opt out:

```ts
import { APP_GUARD } from '@nestjs/core';
import { RbacGuard } from '@nestarc/rbac';

@Module({
  imports: [RbacModule.forRoot(createStrictRbacOptions({ storage }))],
  providers: [{ provide: APP_GUARD, useClass: RbacGuard }],
})
export class AppModule {}
```

Ensure authentication and tenant-resolution guards or middleware run before RBAC. Mark health checks and intentionally public handlers with `@SkipRbac()`.

## Async setup

Use `forRootAsync()` when storage or resolvers depend on app services:

```ts
import { Module } from '@nestjs/common';
import { RbacModule } from '@nestarc/rbac';
import { PrismaRbacStorage } from '@nestarc/rbac/prisma';
import { PrismaModule } from './prisma.module';
import { PrismaService } from './prisma.service';

@Module({
  imports: [
    RbacModule.forRootAsync({
      imports: [PrismaModule],
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => ({
        storage: new PrismaRbacStorage(prisma),
        tenant: { requiredByDefault: true },
      }),
    }),
  ],
})
export class AppModule {}
```

## First role

Seed roles at boot, in a migration script, or through an admin workflow:

```ts
await rbac.createRole({
  tenantId: 'tenant_1',
  key: 'admin',
  permissions: ['reports.*', 'users.read'],
});

await rbac.assignRole({
  tenantId: 'tenant_1',
  subject: { type: 'user', id: 'user_1', tenantId: 'tenant_1' },
  roleKey: 'admin',
});
```

## Optional integrations

Use the tenancy integration to resolve tenant context from `@nestarc/tenancy`:

```ts
import { createTenancyTenantResolver } from '@nestarc/rbac/integrations/tenancy';

RbacModule.forRoot({
  storage,
  tenantResolver: createTenancyTenantResolver(() => tenancy.getCurrentTenant()),
  tenant: { requiredByDefault: true },
});
```

Use the API key integration when `@nestarc/api-keys` attaches key context to the request:

```ts
import { createApiKeySubjectResolver } from '@nestarc/rbac/integrations/api-keys';

RbacModule.forRoot({
  storage,
  subjectResolver: createApiKeySubjectResolver(),
  tenant: { requiredByDefault: true },
});
```

Use the audit-log subpath when RBAC decisions and policy mutations should flow into an existing structural audit logger:

```ts
import { createAuditLogRbacLogger } from '@nestarc/rbac/integrations/audit-log';

RbacModule.forRoot(
  createStrictRbacOptions({
    storage,
    auditLogger: createAuditLogRbacLogger({ auditLog: auditService }),
  }),
);
```

Next: [Typed Permissions & Strict Mode](./typed-permissions) for permission contracts and rollout guidance, or [Migration from 0.1](./migration-0.2) when upgrading an existing app.

## Current compatibility

RBAC 0.2.2 accepts NestJS `>=10 <13` and optional Prisma CLI/client `>=5 <8`. Maintained evidence covers Node 22/24, NestJS 10.4.22/11.2.1/12.0.1, and Prisma 5.22.0/6.19.3/7.10.0 on PostgreSQL 16. These are representative verified lanes; Prisma 8 is unsupported. Prisma 7 needs explicit generated output and a matching driver adapter; see [Prisma 7 Setup](/guide/prisma-7).
