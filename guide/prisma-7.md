---
description: "Configure Prisma 7 with nestarc packages using Prisma Config, generated client output, PostgreSQL driver adapters, and package-specific migration notes."
---

<script setup>
import PrismaCompatibilityTable from '../.vitepress/theme/components/PrismaCompatibilityTable.vue'
</script>

# Prisma 7 Setup

Check your package and Prisma versions in the [compatibility matrix](#compatibility-matrix). For a NestJS app that connects directly to PostgreSQL, [install the driver adapter](#install-the-postgresql-adapter) and [generate the Prisma client](#generate-the-client) before registering it with NestJS.

## Compatibility Matrix

<PrismaCompatibilityTable />

Prisma 7 requires Node.js `^20.19.0`, `^22.12.0`, or `>=24.0.0`. Choose a runtime supported by every package you install. Tenancy 0.18.0 and Audit Log 0.9.1 require Node.js `^22.23.4 || ^24.22.1`. API Keys 0.4 declares Node.js 22.13+ within the 22.x line or Node.js 24.x. Outbox 0.5.0 requires Node 22+, while Jobs 0.4 and Idempotency 1.2.0 support Node 22/24.

For [Actions 0.2.0 with Tenancy, Idempotency, Audit Log and Outbox](/packages/actions/#how-the-packages-fit-together), the [published-package checks](https://github.com/nestarc/actions/blob/v0.2.0/test/consumers/README.md#verify-published-packages) cover NestJS 11.2.8 and 12.7.2 with Prisma 7.10.1. Use TypeScript `NodeNext` on NestJS 12. Both the tested Idempotency 1.1.0 and the current 1.2.0 require NestJS 12.7.2 or later within 12.x. The PostgreSQL recovery example with Inbox runs on NestJS 11.

## Install the PostgreSQL Adapter

The current PostgreSQL examples use Prisma 7.10.1. Before installing with npm,
merge these entries into the root `package.json` of your app, keeping any
existing overrides. They select patched versions of dependencies used by the
Prisma CLI and its configuration loader. Installing a Nestarc package does
not apply its repository's overrides to your project.

```json
{
  "overrides": {
    "prisma@7.10.1": { "mysql2": "3.27.0" },
    "@prisma/config@7.10.1": { "effect": "3.22.6" }
  }
}
```

Install the CLI, client and PostgreSQL adapter together. Check the resolved
versions and audit the lockfile including development dependencies.

```bash
npm install --save-exact --strict-peer-deps @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 pg@8.23.1 dotenv@17.4.1
npm install --save-dev --save-exact --strict-peer-deps prisma@7.10.1
npm ls prisma @prisma/client @prisma/adapter-pg mysql2 effect
npm audit --include=dev
```

Commit `package-lock.json` with the manifest. Recheck the two version-specific
overrides when upgrading Prisma. If you use a different release, review its
own dependency tree before deciding which pins to keep.

### Existing Prisma 6 projects {#existing-prisma-6-projects}

The [asynchronous delivery example](/guide/async-delivery-workflow) uses the
Prisma 6 client. If you need to keep **6.19.3**, merge this entry into the
root npm overrides before installing the CLI. It addresses the advisories
for [deepmerge-ts](https://github.com/advisories/GHSA-ggr8-5vv4-36mx)
and [effect](https://github.com/advisories/GHSA-7589-6fvf-x4pw).

```json
{
  "overrides": {
    "@prisma/config@6.19.3": { "deepmerge-ts": "8.0.0", "effect": "3.22.6" }
  }
}
```

`deepmerge-ts` crosses a major version here. The reference schema passed
validation, generation and PostgreSQL writes on Node 22 and 24. Run
`npx prisma validate`, `npx prisma generate` and your migration checks against
a disposable database using your own config. Keep the CLI and client on
6.19.3 until you can review and test their next upgrade together.

## Generate the Client

Use the `prisma-client` generator with an explicit output path. Keep the connection URL out of `schema.prisma`:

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

Move the CLI datasource URL into Prisma Config:

```typescript
// prisma.config.ts
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: env('DATABASE_URL') },
});
```

Generate the client after changing the schema:

```bash
npx prisma generate
```

## Create the Runtime Client

Import `PrismaClient` from the configured output instead of the `@prisma/client` root:

```typescript
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

export const prisma = new PrismaClient({ adapter });
```

Pass this client or one of its model delegates to nestarc exactly as you did with Prisma 6.

## Package-Specific Steps

### tenancy

Apply `createPrismaTenancyExtension()` to the generated base client for ordinary model queries. Tenancy 0.18.0 supports Prisma 6/7 and NestJS 10, 11 and `^12.0.1`. Prisma 6 applications can keep their current client construction.

Tenancy 0.17.0 removes `interactiveTransactionSupport`. For interactive transactions or raw SQL, use `tenancyTransaction()` on the raw base client or pass `tenancyTransactionCallback()` to the transaction owner. Use the supplied `tx` for every statement and set required tenant fields on writes. [Migrate existing transactions on 0.16.7](/packages/tenancy/migration#upgrade-to-0-17-0) before upgrading.

In a [delegated worker transaction](/packages/tenancy/installation#delegated-worker-transactions), verify the task's tenant and bind it on the connection performing the write.

### soft-delete

Cascade and relation filters require explicit DMMF metadata. Install `@prisma/internals` at exactly the same version as `prisma`, load the schema with `getDMMF()`, and copy its model, field and relation-key arrays into the `PrismaDmmfLike` shape. Pass this metadata as `dmmf` to both the extension and the module. Basic soft-delete filtering without cascade or relation filters does not need DMMF.

See [soft-delete installation](/packages/soft-delete/installation#dmmf-for-cascade-and-relation-filters).

### audit-log

For a complete 0.9.1 application using shared audit settings and Guard-time actor extraction,
[run the example](/packages/audit-log/quickstart) or follow [Installation](/packages/audit-log/installation).

Import the Prisma namespace from the generated client. Audit Log 0.9.1 requires an explicit consistency mode for automatic tracking. Use `atomic-required` with `withAuditTransaction()` for authoritative records. Pass the generated namespace to both the audited client and module.

```typescript
import { Prisma, PrismaClient } from './generated/prisma/client';
import { createAuditedClient } from '@nestarc/audit-log';

export const prismaModule = { Prisma };

const client = createAuditedClient(basePrisma, {
  consistency: 'atomic-required',
  trackedModels: ['User'],
  prismaModule,
});

await client.withAuditTransaction((tx) =>
  tx.user.update({ where: { id }, data: { name: 'After' } }),
);
```

Also pass `prismaModule` to `AuditLogModule.forRoot()` or `forRootAsync()`.

Audit Log 0.9.1 supports NestJS 10, 11 and `^12.0.1`. It fixes `excludeRoutes` declarations for strict NodeNext consumers and preserves UTC timestamps in PostgreSQL history queries and scans across session time zones.

For manual events on SQL Server, follow its separate [provider setup](/packages/audit-log/sql-server). SQL Server automatic tracking remains unsupported in 0.9.1.

::: info Audit soft deletes and restores in one transaction
Use tenancy 0.18.0, audit-log 0.9.1, and soft-delete 0.7.7 with NestJS 10/11, Prisma 6/7 and Node.js `^22.23.4 || ^24.22.1`. The [release checks](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.7/.github/workflows/tenancy-candidate.yml) cover Prisma 6.19.3 and 7.10.1 on Node.js 22.23.4 and 24.22.1.

If you use soft-delete 0.7.6, [upgrade it first](/guide/prisma-extension-chaining#interactive-transactions-with-tenancy). Soft-delete 0.7.7 excludes NestJS 12, Tenancy 0.17.x and Audit Log 0.9.0.

Configure ordinary per-query tenancy on a separate client derived from the same `basePrisma`. For audited lifecycle writes, build the client below from the base, using the generated `Prisma` namespace and deployed table mappings:

```typescript
import { createAuditExtension, type AuditTransactionMethods } from '@nestarc/audit-log';
import { createPrismaSoftDeleteExtension } from '@nestarc/soft-delete';
import { tenancyTransactionCallback } from '@nestarc/tenancy';
import { Prisma } from './generated/prisma/client';

const lifecycleModels = ['User', 'Post'];
const lifecycleBatchCap = 1000;
const client = basePrisma
  .$extends(createAuditExtension({
    consistency: 'atomic-required',
    trackedModels: lifecycleModels,
    maxBatchRecords: lifecycleBatchCap,
    tenantRequired: true,
    tenantResolver: () => tenancyService.getCurrentTenantOrThrow(),
    databaseMapping: {
      User: { tableName: 'users' },
      Post: { tableName: 'posts' },
    },
    prismaModule: { Prisma },
  }))
  .$extends(createPrismaSoftDeleteExtension({
    softDeleteModels: lifecycleModels,
    auditLifecycle: 'atomic-required',
    auditMaxBatchRecords: lifecycleBatchCap,
    cascade: { User: ['Post'] },
    dmmf: prismaDmmf,
  }));

// The second extension preserves the audit method at runtime.
const lifecycle = client as unknown as Pick<
  AuditTransactionMethods<Prisma.TransactionClient>, 'withAuditTransaction'
>;
await lifecycle.withAuditTransaction(tenancyTransactionCallback(
  tenancyService,
  async (tx: Prisma.TransactionClient) => tx.user.delete({ where: { id } }),
));
```

Inject the same lifecycle client into `SoftDeleteModule` and match its model list, cascade graph, DMMF, and batch cap. Include each cascade child in audit tracking and configure deployed table and primary-key mappings where needed. Run restore and purge service operations inside the wrapped callback. Keep a single authorized tenant for the transaction and pass required tenant fields explicitly on inserts. See [Prisma Extension Chaining](/guide/prisma-extension-chaining) for the complete NestJS wiring.

:::

### feature-flag

feature-flag 0.6 uses Prisma 7 for its default PostgreSQL repository. Create the generated client with a driver adapter, then pass it through the `prisma` module option. Versions 0.4 → 0.5 require this client setup; 0.5 → 0.6 requires no database migration. Version 0.6 also accepts a custom `repository` instance without a Prisma instance, but the published npm peer declarations still apply. Review partial-rollout cohorts because explicit `targetingKey` and registry `bucketBy` now take effect consistently.

### pagination

[Pagination 0.4.0](/packages/pagination/installation#upgrading-to-0-4-0) accepts both generated and `$extends` model delegates in `paginate()` and `PaginateService`. Pass the model delegate, such as `extended.user`. In a custom `countQuery`, use `delegate.count({ where })` for a numeric total. For field-level counts, use the typed Prisma model directly and return one number. The package supports NestJS 10, 11 and `^12.0.1`.

### inbox

Inbox 0.2.2 requires Prisma `^7.10.1` and NestJS `^11.2.8`. Pass your application's generated Prisma client with a matching PostgreSQL adapter to `InboxModule`. Perform handler writes through `context.tx` so they commit with inbox completion. For a new installation, apply the packaged schema v2 SQL before startup. Existing schema v2 installations require no migration. PostgreSQL 16 and 18 are the recorded integration-test targets. Follow [Inbox installation](/packages/inbox/installation) for the schema and client setup.

### data-subject

Data-subject 0.3.0 has a narrower optional Prisma peer range: `^5.0.0 || ^7.10.0`; Prisma 6 is excluded. Its published compatibility record covers NestJS 10.4.22 / Prisma 5.22.0 and NestJS 11.2.7 / Prisma 7.10.0 against PostgreSQL 16.15. For the Prisma 7 lane, use a generated CommonJS client and matching PostgreSQL adapter, and bind business delegates to the execution transaction. See [data-subject installation](/packages/data-subject/installation) and the [release compatibility record](https://github.com/nestarc/data-subject/blob/v0.3.0/docs/compatibility.md).

## Upgrade Checklist

1. Upgrade to the package releases in the compatibility matrix.
2. Use a Prisma 7-compatible Node.js version.
3. Move the datasource URL into `prisma.config.ts`.
4. Switch to `provider = "prisma-client"` and set an explicit output.
5. Install the adapter for your database and pass it to `PrismaClient`.
6. Update imports to the generated client path.
7. Apply the soft-delete or audit-log package-specific configuration above. For the combined lifecycle bridge, preserve the extension order and align model, mapping, batch-cap, and DMMF configuration.
8. Regenerate the client and run type, integration, and migration checks before deployment.

Prisma 6 consumers of tenancy, soft-delete, audit-log, and pagination do not need to adopt the Prisma 7 client layout until they upgrade Prisma itself.

## Additional Prisma 7 packages

API Keys 0.4, RBAC 0.2.2, Outbox 0.5.0 and Webhook 0.13.3 support Prisma 5/6/7. Pass the generated adapter-backed client into their existing storage or module integrations.

- **API Keys:** use the shipped Prisma 7 schema/config examples; review request authorization, safe list projections, and custom rotation changes in [the 0.4 checklist](/packages/api-keys/installation#upgrade-to-0-4). TypeScript 5.3+ is required.
- **RBAC:** the role/binding schema is unchanged. Both CLI and client peers accept `>=5 <8`; Prisma 8 is unsupported. Keep authenticated identity sources consistent.
- **Outbox 0.5.0** retains the 0.3 base schema, requires periodic polling and rejects v1 admin cursors. From 0.1/0.2, drain old pollers before the [unified schema upgrade](/packages/outbox/installation). For a [retry approved for one failure](/guide/retry-failed-outbox-events#approved-retry), install the separate [failure-tracking migration](/packages/outbox/installation#failure-tracking). The [Jobs 0.4.2 workflow](/guide/async-delivery-workflow#compatibility-contract) stays on Outbox 0.4.1 with explicit stop-before-close ordering. Its peer range excludes Outbox 0.5.0.
- **Webhook:** use 0.13.3 for the encrypting-vault provisioning fix, retaining the Prisma 7 retention cutoff, correlation, replay-limit, and retry/purge locking fixes; an existing 0.13.0 schema needs no new patch migration.

The [access-control packages](/guide/rbac-access-control) share Prisma 6/7 and NestJS 10, 11 and `^12.0.1`. Adding Jobs 0.4.2 or Webhook 0.13.3 limits the application to NestJS 10/11.
