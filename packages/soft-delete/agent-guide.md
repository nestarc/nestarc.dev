---
title: "NestJS soft delete with Prisma"
description: "Choose a trash bin for a NestJS API. Compare deletedAt with @nestarc/soft-delete, test admin restore and check which comments a cascade can bring back."
---

# NestJS soft delete with Prisma

Use `@nestarc/soft-delete@0.7.7` when several models need the same trash bin, restore and retention rules. If a restored post must never bring back a previously deleted comment, **leave cascade off**. Its ±1 second window can include an independent deletion.

[Versioned decision data (JSON)](/adoption/v1/soft-delete/0.7.7.json) · [Release manifest](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.7/package.json) · [한국어](/ko/packages/soft-delete/agent-guide)

## Try the trash bin {#try-it}

[Download the trash bin example](/examples/soft-delete-0.7.7.zip) and open a terminal in the download directory. Use Node.js 24.23.0 and npm 11.21.3 for this trial. Replace the sample URL with a disposable PostgreSQL database on `localhost` or `127.0.0.1`. Use a role with permission to create schemas and omit URL query parameters.

```sh
unzip soft-delete-0.7.7.zip
cd examples/trash-bin
export DATABASE_URL='postgresql://test:test@127.0.0.1:5432/soft_delete_test'
npm ci --strict-peer-deps
npm test
```

The three checks cover anonymous deletion (401), normal reads, `deletedBy`, member access (403), admin restore and the 30-day purge cutoff. The example uses one `Article` model with cascade disabled.

## Choose an implementation {#compare}

| Requirement | Decision |
| --- | --- |
| One table with a few controlled reads | Compare a repository that writes `deletedAt` and filters every ordinary read. Keep it if it already passes the checks below. |
| Shared filters, admin trash and restore across models | Pilot the extension on one model. The app owns authorization, scheduling and retention cutoffs. |
| Hide deleted comments in `include` or `select` | Set [`relationFilters: true`](./relation-filters) with full Prisma schema metadata (DMMF) for to-many reads. Handle to-one relations and nested writes separately. |
| Restore exactly the rows deleted in one operation | Use an application transaction with a persisted deletion ID. [Cascade restore](./cascade) can also revive a comment deleted 500 ms before its parent. |

## Check the app before installing {#install}

```sh
node --version
npm ls @nestjs/common @nestjs/core @prisma/client prisma
```

Soft-delete 0.7.7 supports NestJS 10/11 and Prisma 5/6/7. Stop on NestJS 12, Tenancy 0.17.x or Audit Log 0.9.0. Preserve the lockfile and keep peer checks enabled.

For [tenant-scoped audit records](./installation#atomic-audit-lifecycle), use Tenancy 0.18.0 and Audit Log 0.9.1 with Node.js `^22.23.4 || ^24.22.1`, NestJS 10/11 and Prisma 6/7. Both packages are optional. [Upgrade soft-delete first](./installation#upgrade-to-0-7-7) if you already use these integrations.

In a compatible existing app, add only the package. In a fresh project, [install the pinned NestJS 11 and Prisma 7 stack](./installation#new-project) instead.

```sh
npm install --save-exact --strict-peer-deps @nestarc/soft-delete@0.7.7
npm ls @nestarc/soft-delete @nestjs/common @nestjs/core @prisma/client
```

1. Follow the [single-model setup](./installation#quick-start) in a disposable database. Add nullable `deletedAt` and optional `deletedBy` columns. Check whether a deleted row must keep its unique email.
2. Inject the same extended client into readers, deleters and `SoftDeleteModule`. Calling `delete()` on the base Prisma client permanently removes the row. Review raw SQL and nested writes separately.
3. Authorize trash listing and restore in the app. `@OnlyDeleted()` changes filtering. It grants no permissions. If you use `actorExtractor`, authenticate before the package middleware. A guard that first sets `req.user` runs too late for that extractor. Restore clears `deletedBy`.

## Prisma trash and restore checks {#verify}

Start with cascade and audit integration disabled. In a NestJS integration test, seed one active `User` and use its ID with the quick start's `prisma` and `softDelete` services.

```ts
const where = { id: userId }
const count = () => prisma.client.user.count({ where })
expect(await count()).toBe(1)
await prisma.client.user.delete({ where })
expect(await count()).toBe(0)
expect(await softDelete.onlyDeleted(count)).toBe(1)
await softDelete.restore('User', where)
expect(await count()).toBe(1)
expect(await softDelete.onlyDeleted(count)).toBe(0)
```

Test non-admin denial through HTTP and inspect `deletedBy` before restore. For relations, seed comments deleted 500 ms and 3 seconds before their parent. Inspect the stored rows after restore and check nested reads separately. Before scheduling [purge](./restore-purge), test both sides of the retention cutoff and inspect foreign keys.

If you enable tenant-scoped auditing, pass `tenancyTransactionCallback()` to `withAuditTransaction()` on the lifecycle client. In a test database, try to delete a row owned by another tenant. Verify that the row and its audit history stay unchanged.

## Decide and roll back {#rollback}

Record the exact versions, observed counts, permission checks and any unsupported operations. Keep the existing implementation if a required check fails. To roll back, pause purge and writes, restore the previous lockfile and deploy a read path that still hides deleted rows. Keep deletion markers until recovery is complete. Purged rows require a backup.
