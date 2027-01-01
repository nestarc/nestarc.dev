---
description: "Build a trash bin for a NestJS API with Prisma soft delete. Hide deleted records, restore rows and check cascade limits before enabling permanent purge."
---

<script setup>
import PackageVersion from '../../.vitepress/theme/components/PackageVersion.vue'
</script>

# @nestarc/soft-delete

Use this Prisma extension when several NestJS models need a trash bin, restore and retention rules. On the extended client, deleting a configured record sets `deletedAt` and ordinary queries hide that row. Calling `delete()` on the base client permanently deletes it.

[Compare with a custom repository](./agent-guide#compare) · [Check installation](./installation) · [Test restore](./agent-guide#verify) · [한국어 도입 가이드](/ko/packages/soft-delete/agent-guide)

**Check before enabling cascade.** [Cascade restore](./cascade) matches children within ±1 second of the parent's deletion time. If a comment deleted 500 ms earlier must stay deleted, use operation IDs in your application instead. [Nested lists](./relation-filters) require explicit relation filters and Prisma schema metadata (DMMF). Protect trash and restore routes with your own authorization checks.

For the database rules and client boundary behind a production setup, read [Prisma Soft Delete: Why `deletedAt` Alone Is Not Enough](/blog/prisma-soft-delete-done-right).

::: tip Documented release
Documented package version: <PackageVersion slug="soft-delete" />

Version **0.7.6** adds audit-log 0.8.0 compatibility while retaining all previous peer ranges.
The current PostgreSQL lifecycle composition uses **tenancy 0.16.4, audit-log 0.8.0, and
soft-delete 0.7.6**. Its public `tenancyTransactionCallback()` binds the authorized tenant
inside audit-log's transaction on a dedicated audit-log → soft-delete client.

The release validates this composition with strict peer installation and packed PostgreSQL
consumers on Node.js 22.23.4 / 24.22.1 and Prisma 6.19.3 / 7.10.1. Coverage includes tenant
isolation under FORCE RLS, restore and permanent deletion, and rollback after user or audit-write failures.
The existing audit-log 0.4.1 / tenancy 0.15.0 development baseline remains in place.
[Release integration fixture](https://github.com/nestarc/nestjs-soft-delete/tree/v0.7.6/test/consumer-audit-lifecycle)

Version 0.7.5 introduced shared service tokens and context between root and `/testing`
imports within each module format, plus the configured cascade provider in
`TestSoftDeleteModule`. These fixes remain available in 0.7.6; see
[testing setup and the 0.7.4 migration boundary](./events#testing).

No soft-delete schema or lifecycle protocol migration is required from 0.7.5. NestJS 10/11,
Prisma 5/6/7, and tenancy `^0.15.0 || ^0.16.0` remain supported. This peer range excludes Tenancy 0.18.0. See the
[0.7.6 release source](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.6/CHANGELOG.md)
and [compatibility guide](./installation#compatibility) before upgrading a composed client.
:::

For transaction-bound audit evidence, follow the [atomic lifecycle setup](./installation#atomic-audit-lifecycle) with the documented version pairing.

---

::: info Audit-log 0.9.x boundary
Soft-delete 0.7.6 does not include audit-log 0.9.x in its optional peer range. Keep the
verified lifecycle combination on audit-log 0.8.0; do not bypass strict peer validation.
The new [audit-to-Outbox path](/packages/audit-log/atomic-outbox) has a separate scope.
:::

## Features

- Automatic soft-delete: `delete` and `deleteMany` become `update`/`updateMany` setting `deletedAt`
- Transparent query filtering: `findMany`, `findFirst`, `findUnique`, `count`, `aggregate`, `groupBy` all exclude soft-deleted rows by default
- Opt-in relation filtering for to-many Prisma `include` and `select` trees
- Cascade soft-delete and restore across related models
- `restore()`, `restoreMany()`, `forceDelete()`, and `purge()` operations on `SoftDeleteService`
- Route-decorator control: `@WithDeleted()`, `@OnlyDeleted()`, `@SkipSoftDelete()`, `@WithDeletedRelations()`
- Optional actor tracking via `deletedByField` and `actorExtractor`
- [Lifecycle events](./events) (`SoftDeletedEvent`, `RestoredEvent`, `PurgedEvent`) via `@nestjs/event-emitter` for notifications, with listener examples and testing helpers
- Opt-in atomic lifecycle evidence for soft-delete, restore, purge, cascade, and bounded bulk work
  through `@nestarc/audit-log`
- Fail-closed `auditMaxBatchRecords` guard for record-level `deleteMany` and `restoreMany` evidence
- Testing utilities: `TestSoftDeleteModule`, `expectSoftDeleted`, `expectNotSoftDeleted`, `expectCascadeSoftDeleted`
- Standalone Prisma extension (`createPrismaSoftDeleteExtension`) for use without NestJS
- Global module — register once, use everywhere

The [benchmark guide](./benchmark) covers filtered reads, delete operations, and a small cascade
workload. Its read scenarios return different row counts; use the methodology and interpretation
notes to design a comparison for your own data before drawing performance conclusions.

---

## Start Here

- [Agent Guide](./agent-guide) — compare options, test a trash bin and plan rollback
- [Installation & Quick Start](./installation) — supported versions and module setup
- [Relation Filters](./relation-filters) — filter soft-deleted children in nested reads
- [Cascade & Unique Constraints](./cascade) — cascade behavior and active-row uniqueness
- [Restore, Force Delete & Purge](./restore-purge) — single and bulk recovery operations
- [Upgrade to 0.6](./release-0.6) — Prisma 7 and explicit DMMF migration notes
- [v0.5 Upgrade & Resolved Issues](./release-0.5) — changes, fixes, and adoption checklist
- [API Reference](/api/soft-delete/) — generated TypeScript documentation

---

## Installation

In an existing NestJS 10/11 app with Prisma 5/6/7, keep the installed framework versions. NestJS 12 falls outside this release's peer range.

```bash
npm install --save-exact --strict-peer-deps @nestarc/soft-delete@0.7.6
npm ls @nestarc/soft-delete @nestjs/common @nestjs/core @prisma/client
```

Starting from scratch? Use the [pinned NestJS 11 and Prisma 7 dependencies](./installation#new-project). Review [Node.js and optional peer requirements](./installation#compatibility) before adding integrations.
