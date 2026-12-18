---
description: "Query PostgreSQL and SQL Server audit history in audit-log 0.9.1 with tenant scope, opaque cursors, exact filters, and optional totals."
lastUpdated: 2026-12-18
---

# Query API

Use `AuditService.query()` for newest-first application views and investigations. Since 0.8.0,
`query()` and `getById()` support both PostgreSQL and [SQL Server](./sql-server). The configured
client needs audit-table SELECT permission; an INSERT-only logger does not gain read access.
For a forward, checkpointed PostgreSQL export, use [`scan()`](./streaming-export).

## Query a page

```typescript
const filters = {
  tenantId: 'tenant-1',
  actorId: 'user-123',
  actorType: 'user',
  action: 'Invoice.*',
  targetType: 'Invoice',
  source: 'manual' as const,
  result: 'success' as const,
  from: new Date('2026-08-01T00:00:00.000Z'),
  to: new Date('2026-09-01T00:00:00.000Z'),
  limit: 50,
  includeTotal: false,
};

let page = await auditService.query(filters);

while (page.hasMore) {
  page = await auditService.query({
    ...filters,
    cursor: page.nextCursor!,
  });
}
```

Rows are ordered newest-first by `(created_at, id)`. The cursor is opaque and records only that
ordering boundary; it does not contain the filters. Reuse the same filter set for every page.
Automatic actions preserve the Prisma model name: an `Invoice` model emits `Invoice.created`,
`Invoice.updated`, or `Invoice.deleted`. Matching is case-sensitive, so `invoice.*` does not match
those defaults. A custom `@AuditAction()` or manual event can deliberately use lowercase actions.

`includeTotal` defaults to `true`. Set it to `false` for feeds that do not need an exact count; this
skips the separate count query (`COUNT(*)` on PostgreSQL, `COUNT_BIG` on SQL Server) and omits
`total` from the result. When included, `total` counts
all rows matching the filters, not only rows below the cursor. The count and page are separate queries
and can reflect different concurrent database states.

### SQL Server cursor and filter behavior

SQL Server exact text filters use `Latin1_General_100_BIN2` comparisons plus equal byte lengths:
case, accents, and trailing spaces are significant regardless of the database's default collation.
Action wildcard matching also uses that binary collation. Stored identities are neither trimmed
nor truncated.

Cursor tokens retain `DATETIME2(7)` precision even though JavaScript `Date` exposes milliseconds.
Ordering uses the database's timestamp and native `UNIQUEIDENTIFIER` order. Keep tokens opaque and
never reuse a PostgreSQL cursor on SQL Server or vice versa. Results normalize JSON values and UTC
`createdAt` dates. A count beyond JavaScript's safe integer range rejects instead of losing precision.

These pages do not provide a stable export snapshot. SQL Server automatic tracking, `scan()`, and
`exportCsv()` remain unsupported. See [optional read indexes and inspection](./sql-server#inspect-storage-and-add-read-indexes)
for an explicit migration path when history queries need additional indexes.

## PostgreSQL time zones {#postgresql-time-zones}

Since 0.9.1, `query()` and `scan()` compare inclusive `from` and `to` boundaries as UTC instants.
The returned `createdAt` also represents the same instant in `query()`, `scan()` and `getById()`
regardless of the PostgreSQL session time zone. For example,
`2026-08-21T21:00:02+09:00` and `2026-08-21T12:00:02Z` select the same lower bound.
Pass dates with an explicit offset or `Z`. Keep cursor strings opaque to preserve precision.

## Query options

| Option | Type | Description |
|--------|------|-------------|
| `tenantId` | `string` | Explicitly scope the read to one tenant |
| `allTenants` | `boolean` | Deliberately omit tenant filtering for an authorized admin read |
| `actorId` | `string` | Filter by actor ID |
| `actorType` | `string` | Filter by actor type |
| `action` | `string` | Case-sensitive exact action or `*` wildcard pattern, such as `Invoice.*` |
| `targetType` | `string` | Filter by target type |
| `targetId` | `string` | Filter by target ID |
| `source` | `'auto' \| 'manual'` | Filter by audit source |
| `result` | `'success' \| 'failure'` | Filter by outcome |
| `from` | `Date` | Inclusive lower `created_at` bound |
| `to` | `Date` | Inclusive upper `created_at` bound |
| `limit` | `number` | Page size; defaults to `50` and must be a positive integer |
| `cursor` | `string` | Continue below the previous page's `nextCursor` |
| `offset` | `number` | Non-negative offset for non-cursor pagination |
| `includeTotal` | `boolean` | Include `total`; defaults to `true` |

`cursor` and `offset` are mutually exclusive. Prefer cursors for a changing or large table. Literal
SQL wildcard characters in an action filter are escaped; only `*` has wildcard meaning.

## Response

```typescript
interface AuditQueryResult {
  entries: AuditEntry[];
  nextCursor: string | null;
  hasMore: boolean;
  total?: number;
}
```

`nextCursor` is non-null only when another page exists. Treat it as an opaque token and do not parse,
edit, or manufacture one.

## Tenant boundary

`query()` can use ambient tenant context. An explicit `tenantId` overrides that ambient context;
`allTenants: true` is the intentional cross-tenant path. `tenantId` and `allTenants` are mutually
exclusive.

With `tenantRequired: true`, a call without explicit or ambient tenant scope fails. Without it, an
unscoped call is allowed and emits a one-time warning. The package does not authorize admin access,
so check cross-tenant permissions before calling `allTenants: true`.

The optional `actorRequired` policy in 0.7.0 applies to writes; it does not require an actor for
`query()` or `getById()` and does not authorize access to audit history. Check the caller's read
permissions in your application before invoking either API.

## Look up one entry

`getById()` follows the same tenant rules and returns `null` for an invalid or missing ID:

```typescript
const entry = await auditService.getById('12dc5b9e-8e3a-4ec1-b211-f728f924db0f', {
  tenantId: 'tenant-1',
});
```

Use `allTenants: true` only after an application-level authorization check.
