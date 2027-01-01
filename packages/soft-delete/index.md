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

Version **0.7.7** adds optional support for Tenancy `^0.18.0` and Audit Log `^0.9.1`.
It keeps the earlier peer ranges and requires no soft-delete schema changes.
Standalone soft-delete supports NestJS 10/11 and Prisma 5/6/7.

For [tenant-scoped audit records](./installation#atomic-audit-lifecycle), use **tenancy 0.18.0,
audit-log 0.9.1 and soft-delete 0.7.7** on Node.js `^22.23.4 || ^24.22.1`, NestJS 10/11
and Prisma 6/7. Apply audit-log before soft-delete on a dedicated client and pass
`tenancyTransactionCallback()` to `withAuditTransaction()` to bind the authorized tenant
inside the transaction.

[Upgrade from 0.7.6](./installation#upgrade-to-0-7-7) · [PostgreSQL integration checks](./events#release-compatibility-checks) · [Release notes](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.7/CHANGELOG.md)
:::

NestJS 12, Tenancy 0.17.x and Audit Log 0.9.0 remain outside the supported ranges. Check
[compatibility](./installation#compatibility) before upgrading. The [audit-to-Outbox guide](/packages/audit-log/atomic-outbox)
covers delivery separately.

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
- [Testing and migration from 0.7.4](./events#testing) — shared service tokens and cascade restore in `TestSoftDeleteModule` since 0.7.5
- [Upgrade to 0.6](./release-0.6) — Prisma 7 and explicit DMMF migration notes
- [v0.5 Upgrade & Resolved Issues](./release-0.5) — changes, fixes, and adoption checklist
- [API Reference](/api/soft-delete/) — generated TypeScript documentation

---

## Installation

In an existing NestJS 10/11 app with Prisma 5/6/7, keep the installed framework versions. NestJS 12 falls outside this release's peer range.

```bash
npm install --save-exact --strict-peer-deps @nestarc/soft-delete@0.7.7
npm ls @nestarc/soft-delete @nestjs/common @nestjs/core @prisma/client
```

Starting from scratch? Use the [pinned NestJS 11 and Prisma 7 dependencies](./installation#new-project). Review [Node.js and optional peer requirements](./installation#compatibility) before adding integrations.
