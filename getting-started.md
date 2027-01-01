---
title: "Get Started with AI Agent Actions or Multi-Tenant APIs in NestJS"
description: "Try @nestarc/actions without a database, then approve a role change. Or build a multi-tenant NestJS API with Prisma and PostgreSQL row-level security."
pageClass: actions-guide
outline: [2, 3]
---

# Getting Started

Choose [AI agent actions](#agent-actions) or [a multi-tenant SaaS API](#saas-api). You can run either example on its own.

## Check agent permissions {#agent-actions}

Use [`@nestarc/actions`](/packages/actions/) (**Preview**) to let an agent read one report. The [first read](/packages/actions/installation#first-read) uses Git, Node.js 24.23.0 and npm 11. You can run it without a model API key, database or existing NestJS app.

```sh
git clone --depth 1 --branch v0.2.0 https://github.com/nestarc/actions.git
cd actions
npm ci --strict-peer-deps --ignore-scripts
npm run example
```

Expect `{ reportId: 'report-1', status: 'ready' }`. In `examples/read.cjs`, change only the ID in the `service.read` call to `report-2` and rerun `npm run example`. The grant covers only the first report, so the second request fails with `FORBIDDEN`.

Ready to try a write? [Run the role change exercise](/guide/actions-role-change). The member keeps their original role after [a reviewer approves the proposal](/packages/actions/approval). The worker rechecks permissions and saves the change and receipt together in PostgreSQL. If the response is lost, [look up the result by `actionId`](/packages/actions/approval#recover-a-lost-response) and check the database for a single change.

## Build a multi-tenant SaaS API {#saas-api}

Build a NestJS `/users` endpoint with Prisma and PostgreSQL row-level security (RLS). Create a user for each of two tenants, then verify that each tenant sees only its own user.

Not sure which module to adopt first? Start with the [package comparison](/packages/) or the [Adoption Roadmap](/guide/adoption-roadmap).

### Prerequisites

| Tool | Version |
|------|---------|
| Node.js | `^22.23.4` or `^24.22.1` |
| NestJS | 10, 11 or `^12.0.1` for Tenancy 0.18.0 |
| Prisma | 7.10.1 in this example. Tenancy supports Prisma 6 and 7. |
| PostgreSQL | A supported version with RLS. The [tagged demo](https://github.com/nestarc/nestjs-tenancy/blob/v0.18.0/examples/quickstart/compose.yaml) uses 16.14. |

This walkthrough uses [Tenancy 0.18.0](/packages/tenancy/). For NestJS 12, match `@nestjs/common` and `@nestjs/core` and set both TypeScript `module` and `moduleResolution` to `NodeNext`. Verify the deployed Node binary and application HTTP parser dependencies before rollout. [Runtime requirements](/packages/tenancy/migration#upgrade-to-0-16-2)

Already using Tenancy? If you enabled `interactiveTransactionSupport`, [migrate your Prisma transactions on 0.16.7](/packages/tenancy/migration#upgrade-to-0-17-0) before installing 0.18.0. If you use soft-delete 0.7.6, upgrade it to 0.7.7 first. If you use Inbox 0.2.0, [upgrade to Inbox 0.2.2](/packages/inbox/operations#tenancy-018) before installing Tenancy 0.18.0. Inbox accepts `^0.16.2 || ^0.18.0` on NestJS 11 and Prisma 7.

### Step 1: Install

If your NestJS app already uses PostgreSQL and a supported Prisma client, add tenancy and check the installed versions.

```bash
npm install --save-exact @nestarc/tenancy@0.18.0
npm ls @nestarc/tenancy @nestjs/common @nestjs/core @prisma/client prisma
```

If you are adding Prisma, first merge the [Prisma 7.10.1 npm overrides](/guide/prisma-7#install-the-postgresql-adapter) into your root `package.json`. Then install the client, PostgreSQL adapter and CLI.

```bash
npm install --save-exact @nestarc/tenancy@0.18.0 @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1
npm install --save-dev --save-exact prisma@7.10.1
npm install --save-exact pg@8.23.1 dotenv@17.4.1
npm audit --include=dev
```

The following steps use the Prisma 7 generated client and `prisma.config.ts`. The [v0.18.0 runnable example](https://github.com/nestarc/nestjs-tenancy/tree/v0.18.0/examples/quickstart) demonstrates the same isolation pattern on `/projects` with authentication and two seeded tenants. [Prisma 7 setup](/guide/prisma-7)

### Step 2: Enable RLS

The example below uses handwritten SQL. To [generate RLS policies from your Prisma schema](/packages/tenancy/installation#_1-enable-rls-on-your-postgresql-tables), run `npx @nestarc/tenancy init` in an interactive terminal. In CI, run `npx @nestarc/tenancy check` from the project directory containing the reviewed `tenancy-setup.sql` and Prisma schema.

This example assumes an existing, empty `users` table that matches the model below except for `tenant_id`. Add the tenant column, index, and Row Level Security as the schema owner:

```sql
ALTER TABLE users ADD COLUMN tenant_id TEXT NOT NULL;
CREATE INDEX users_tenant_id_idx ON users (tenant_id);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE users FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON users
  USING (tenant_id = current_setting('app.current_tenant', true)::text);

CREATE POLICY tenant_context_guard_users ON users
  AS RESTRICTIVE
  USING (NULLIF(current_setting('app.current_tenant', true), '') IS NOT NULL)
  WITH CHECK (NULLIF(current_setting('app.current_tenant', true), '') IS NOT NULL);
```

Expose the same table in your Prisma schema, then regenerate the client:

```prisma
model User {
  id       String @id @default(uuid())
  name     String
  tenantId String @map("tenant_id")

  @@index([tenantId], map: "users_tenant_id_idx")
  @@map("users")
}
```

```bash
npx prisma generate
```

If you use Prisma Migrate, put the column, index, and RLS statements in the same migration instead of applying them as ad-hoc SQL.

::: warning Existing production rows
`ADD COLUMN ... NOT NULL` only succeeds on an empty table. For an existing table, add a nullable column, backfill every row from a trusted tenant-ownership source, verify the mapping, and only then apply `NOT NULL`. Do not assign unrelated rows to a single fallback tenant.
:::

::: warning
Both `ENABLE` and `FORCE` are required. Without `FORCE`, the table owner role bypasses RLS entirely. See [5 Common Multi-Tenancy Pitfalls](/blog/nestjs-multi-tenancy-pitfalls) for details.
:::

### Step 3: Register the Module

```typescript
// app.module.ts
import { Module } from '@nestjs/common';
import { TenancyModule } from '@nestarc/tenancy';
import { PrismaService } from './prisma.service';
import { UsersController } from './users/users.controller';
import { UsersService } from './users/users.service';

@Module({
  imports: [
    TenancyModule.forRoot({
      tenantExtractor: 'X-Tenant-Id',
    }),
  ],
  controllers: [UsersController],
  providers: [PrismaService, UsersService],
})
export class AppModule {}
```

::: warning Authenticate tenant selection in production
This local example trusts the `X-Tenant-Id` header. In production, register authentication middleware with `app.use()` before `app.init()` or `app.listen()`. Verify the caller’s credentials and check their membership in the selected tenant before allowing tenant-scoped work. [Authentication and tenant selection](/packages/tenancy/extractors#authentication-before-tenant-extraction)
:::

### Step 4: Extend Prisma

```typescript
// prisma.service.ts
import 'dotenv/config';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';
import { TenancyService, createPrismaTenancyExtension } from '@nestarc/tenancy';

@Injectable()
export class PrismaService implements OnModuleInit {
  public readonly client;

  constructor(private readonly tenancyService: TenancyService) {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL!,
    });
    const basePrisma = new PrismaClient({ adapter });
    this.client = basePrisma.$extends(
      createPrismaTenancyExtension(tenancyService, {
        autoInjectTenantId: true,
        // Use the Prisma field name; @map("tenant_id") handles the SQL column.
        tenantIdField: 'tenantId',
      }),
    );
  }

  async onModuleInit() {
    await this.client.$connect();
  }
}
```

Run migrations and RLS setup with a schema-owner credential, but connect the application through a separate non-owner, non-superuser role. Have a database administrator or provisioning process run `CREATE ROLE` (it requires PostgreSQL `CREATEROLE` or superuser privilege); the migration owner can then apply the grants:

```sql
CREATE ROLE app_user LOGIN PASSWORD 'replace-with-a-secret';
GRANT USAGE ON SCHEMA public TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE users TO app_user;
```

Set the runtime `DATABASE_URL` to that role (for example, `postgresql://app_user:...@localhost:5432/app`). Keep schema-owner credentials out of the running application.

For separate credentials, point `prisma.config.ts` at `env('MIGRATION_DATABASE_URL')` and keep the adapter above on `DATABASE_URL`. The former owns schema migrations; the latter is the restricted runtime connection.

### Step 5: Create an API Endpoint

```typescript
// users/users.service.ts
import { Injectable } from '@nestjs/common';
import { TenancyService } from '@nestarc/tenancy';
import { PrismaService } from '../prisma.service';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenancy: TenancyService,
  ) {}

  findAll() {
    // RLS automatically filters by tenant — no manual WHERE clause needed
    return this.prisma.client.user.findMany();
  }

  create(name: string) {
    const tenantId = this.tenancy.getCurrentTenantOrThrow();
    return this.prisma.client.user.create({ data: { name, tenantId } });
  }
}
```

Prisma's generated `UserCreateInput` still requires `tenantId` at compile time, so the service supplies the resolved tenant context rather than accepting it from the request body. The extension overwrites the same field at runtime to prevent body-level spoofing and also covers bulk write paths. In production, authenticate or cross-check that resolved context as described above.

```typescript
// users/users.controller.ts
import { Controller, Get, Post, Body } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Post()
  create(@Body('name') name: string) {
    return this.usersService.create(name);
  }
}
```

### Step 6: Test It

```bash
# Create a user as tenant A
curl -X POST http://localhost:3000/users \
  -H "X-Tenant-Id: 550e8400-e29b-41d4-a716-446655440000" \
  -H "Content-Type: application/json" \
  -d '{"name": "Alice"}'

# Create a user as tenant B
curl -X POST http://localhost:3000/users \
  -H "X-Tenant-Id: 123e4567-e89b-42d3-a456-426614174000" \
  -H "Content-Type: application/json" \
  -d '{"name": "Bob"}'

# Query as tenant A — only sees Alice
curl http://localhost:3000/users \
  -H "X-Tenant-Id: 550e8400-e29b-41d4-a716-446655440000"
# => [{"id":"<uuid>","name":"Alice","tenantId":"550e8400-e29b-41d4-a716-446655440000"}]

# Query as tenant B — only sees Bob
curl http://localhost:3000/users \
  -H "X-Tenant-Id: 123e4567-e89b-42d3-a456-426614174000"
# => [{"id":"<uuid>","name":"Bob","tenantId":"123e4567-e89b-42d3-a456-426614174000"}]
```

With the RLS policy and application role configured as above, PostgreSQL filters queries by the current tenant without a manual application-level `WHERE` clause. If either request returns both users or no rows, [check the database role, RLS policy, and tenant context](/guide/troubleshooting#tenant-isolation).

## What's Next?

### Let an agent propose a role change

If you combine Tenancy with [Actions 0.2.0](/packages/actions/), [test what happens when the reviewer loses and regains access](/blog/nestjs-ai-agent-human-approval). Keep the same business key across retries and use the returned `actionId` to look up a committed result after a lost response.

- In Tenancy 0.18.0, inject `TenancyContext` and `TenancyService` into the worker. Compare the authorized tenant with the stored task, then [bind the existing Prisma transaction](/packages/tenancy/installation#delegated-worker-transactions) with `tenancyTransactionCallback()`.
- The `/users` example uses `app.current_tenant`. The Actions Prisma example uses `nestarc.tenant_id`. When adapting that example, set Tenancy’s `dbSettingKey` and the RLS policies on your business tables to use `nestarc.tenant_id` too.
- [Idempotency 1.2.0](/packages/idempotency/how-it-works#delegated-seat-reservation) can replay an HTTP receipt. For PostgreSQL writes, [check the processing lease](/packages/idempotency/storage#guard-postgresql-writes) and keep a durable command record so a new HTTP key cannot repeat the change.
- [Audit Log 0.9.1](/packages/audit-log/) records who acted. [Outbox 0.5.0](/packages/outbox/) stores an event in the same transaction for delivery after commit.

Actions requires NestJS `^11.2.8` or `^12.0.1`. With Idempotency 1.2.0 the NestJS 12 minimum rises to **12.7.2**. The [Actions 0.2.0 consumer checks](https://github.com/nestarc/actions/blob/v0.2.0/test/consumers/README.md) use Tenancy 0.16.7 and Idempotency 1.1.0 on NestJS 11.2.8 and 12.7.2. Keep the Tenancy pin for the NestJS 11 recovery example because Inbox 0.2.0 requires `^0.16.2` when Tenancy is present.

### Other starting points

<div style="display: grid; grid-template-columns: 1fr; gap: 12px; margin: 24px 0;">

::: tip 5 min — Standardize your API responses
Add `@nestarc/safe-response` to auto-wrap all responses with consistent error codes, pagination metadata, and Swagger schemas. [Quick Start →](/packages/safe-response/installation)
:::

::: tip Add your first audit record
Start with one business event or one tracked Prisma model, then verify the actor, tenant, changed values, and rollback. Audit Log 0.9.1 supports [managed manual transactions](/packages/audit-log/manual-logging), opt-in input validation, diagnostics, and [SQL Server history queries](/packages/audit-log/sql-server). [Run the 0.9.1 example →](/packages/audit-log/quickstart) · [Add to an existing app →](/packages/audit-log/adoption). For durable audit delivery after commit, see [Atomic Outbox Delivery](/packages/audit-log/atomic-outbox).
:::

::: tip 30 min — Full tutorial
Build a complete multi-tenant task management API with tenancy + safe-response + testing. [Full Tutorial →](/guide/multi-tenant-saas)
:::

</div>

See the [package comparison](/packages/) and [Adoption Roadmap](/guide/adoption-roadmap) for the recommended adoption path.

## Stack Overview

nestarc packages compose through NestJS modules, Prisma integrations, and explicit transport boundaries:

```
Your NestJS App
|-- Request/API layer: safe-response, pagination, idempotency, api-keys
|-- Delegated actions: actions
|-- Domain/data layer: tenancy, audit-log, soft-delete, feature-flag, rbac
|-- Events/workers: outbox, inbox, webhook, data-subject, jobs
|-- Knowledge retrieval: rag (PostgreSQL + pgvector)
`-- PostgreSQL + Prisma
```

| Package | Role |
|---------|------|
| [@nestarc/tenancy](/packages/tenancy/) | Row-level tenant isolation via PostgreSQL RLS |
| [@nestarc/actions](/packages/actions/) | Human approval for agent actions, optional permission binding and PostgreSQL receipts |
| [@nestarc/safe-response](/packages/safe-response/) | Standardized API response wrapping + Swagger |
| [@nestarc/audit-log](/packages/audit-log/) | PostgreSQL automatic tracking and PostgreSQL/SQL Server transactional manual events |
| [@nestarc/feature-flag](/packages/feature-flag/) | DB-based feature flags with tenant overrides |
| [@nestarc/soft-delete](/packages/soft-delete/) | Prisma soft-delete with cascade and restore |
| [@nestarc/pagination](/packages/pagination/) | Cursor and offset pagination for Prisma queries, including [extended clients](/packages/pagination/installation#upgrading-to-0-4-0) |
| [@nestarc/idempotency](/packages/idempotency/) | HTTP response replay and optional PostgreSQL lease checks |
| [@nestarc/outbox](/packages/outbox/) | Transactional outbox for reliable domain events |
| [@nestarc/inbox](/packages/inbox/) | Durable incoming event deduplication with business writes and completion in one transaction |
| [@nestarc/webhook](/packages/webhook/) | Outbound webhook delivery with signing, retry, and logs |
| [@nestarc/api-keys](/packages/api-keys/) | Tenant-scoped machine authentication with scopes, rotation, IP policy, and lifecycle hooks |
| [@nestarc/rbac](/packages/rbac/) | Tenant-aware roles, permissions, and resource-scoped guards |
| [@nestarc/data-subject](/packages/data-subject/) | GDPR/CCPA export and erase workflows |
| [@nestarc/jobs](/packages/jobs/) | Tenant-aware jobs with in-memory fairness, durable BullMQ retry/dedupe, and first-party outbox publishing |
| [@nestarc/rag](/packages/rag/) | Search authorized knowledge bases and return passages with source revisions and citation offsets |

For inbound webhooks or broker consumers, start with [Inbox installation](/packages/inbox/installation). Inbox 0.2.2 requires NestJS `^11.2.8` and Prisma `^7.10.1`. Authenticate the sender and acknowledge only after durable acceptance. Its [processing contract](/packages/inbox/processing) explains how retained message identities protect committed database work independently of an HTTP response-cache TTL.

### Tooling

`@nestarc/mcp-guard` is published under the same npm scope, but is separate from the NestJS SaaS module stack. It statically scans MCP servers and client configuration files before you connect them to AI coding tools. See [mcp-guard](/tools/mcp-guard/).

### Prisma Extension Chaining

Use tenancy **0.18.0**, audit-log **0.9.1**, and soft-delete **0.7.7** for tenant-scoped, audited deletes and restores. This combination requires Node.js `^22.23.4 || ^24.22.1`, NestJS 10/11 and Prisma 6/7. Soft-delete 0.7.7 excludes NestJS 12, Tenancy 0.17.x and Audit Log 0.9.0. If you use the previous combination, [upgrade in stages](/guide/prisma-extension-chaining#interactive-transactions-with-tenancy).

Keep the queries in the quick start on the tenancy-extended client. Build a second client from the same base for lifecycle writes, applying audit-log first and soft-delete second. Configure audit-log with `consistency: 'atomic-required'`, `tenantRequired: true`, and a tenant resolver reading the authorized context. Configure soft-delete with `auditLifecycle: 'atomic-required'`. The [extension chaining guide](/guide/prisma-extension-chaining) shows the complete client setup and Nest provider registration.

Inside an authorized request, pass the tenancy callback directly to the lifecycle client's transaction owner:

```typescript
import { tenancyTransactionCallback } from '@nestarc/tenancy';
import type { AuditTransactionMethods } from '@nestarc/audit-log';
import type { Prisma } from './generated/prisma/client';

const owner = lifecycleClient as unknown as Pick<
  AuditTransactionMethods<Prisma.TransactionClient>, 'withAuditTransaction'
>;
await owner.withAuditTransaction(tenancyTransactionCallback(
  tenancyService,
  async (tx: Prisma.TransactionClient) => tx.user.delete({ where: { id: userId } }),
));
```

The callback binds the tenant to the same PostgreSQL transaction that owns the deletion and its audit record. Supply required tenant fields explicitly on inserts and use the callback's `tx` for model operations. Keep the application's RLS policies and restricted runtime role in place. The [release integration test](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.7/test/consumer-audit-lifecycle/verify.mjs) exercises concurrent tenants, restore, permanent deletion, and rollback after an audit insert fails, including when the callback catches that failure.
