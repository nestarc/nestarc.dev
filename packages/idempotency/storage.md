---
title: "Redis vs PostgreSQL for Idempotency Keys"
description: "Compare Redis and PostgreSQL for NestJS idempotency keys. Configure @nestarc/idempotency 1.2.0 adapters, lease expiry, response storage, and connection cleanup."
---

# Storage Adapters

Use `MemoryStorage` for local development and tests. Redis and Postgres coordinate application replicas through one shared store. Storage durability follows the backend's configuration; it does not establish atomicity with business operations.

Version 1.2.0 adds [PostgreSQL lease checks for business writes](#guard-postgresql-writes) while preserving the 1.0 storage contract and replay format. Keep the command history in a durable business table even if you choose PostgreSQL for the HTTP cache. The [delegated reservation example](./how-it-works#delegated-seat-reservation) deliberately discards its memory cache and recovers the original receipt from that table.

::: warning Upgrades from 0.4
1.0 changes both storage addresses and replay bodies. Use a separate verified empty namespace and the coordinated [migration procedure](./migration#migration-to-1-0); sharing the old store or merely waiting for cache expiry is unsupported.
:::

## Adapter comparison

| Property | MemoryStorage | [RedisStorage](/api/idempotency/redis#redisstorage) | [PostgresStorage](/api/idempotency/postgres#postgresstorage) |
| --- | --- | --- | --- |
| Import | Package root | `/redis` | `/postgres` |
| Visibility | One process | Shared Redis | Shared Postgres |
| Expiration | Deadline-aware timers and logical expiry | Redis server TTL | SQL deadline checks; optional physical sweep |
| Atomic acquisition | In-process | Lua script | `INSERT ... ON CONFLICT` with expiry check |
| Completion | Live `PROCESSING` owner once | Same, via CAS and server TTL | Same, via state/token/expiry predicates |
| Guard SQL with the processing lease | Unavailable | Unavailable | `withLease()` or `withLeaseInTransaction()` |
| Extra peers | None | `ioredis ^5` | `pg ^8.11`; TypeScript also `@types/pg ^8.11` |

All three accept integer TTL seconds from **1 through 2,147,483,647**. Memory splits long timer waits, so a 30-day TTL is valid. Redis payload `expiresAt` is client-clock metadata; its server TTL determines whether the lease is live.

[Benchmark](/packages/idempotency/benchmark) explains how to measure first-request and replay round trips against your deployment topology.

## MemoryStorage

```typescript
import { IdempotencyModule, MemoryStorage } from '@nestarc/idempotency';

IdempotencyModule.forRoot({
  storage: new MemoryStorage(),
  ttl: 86400,
});
```

The adapter holds a `Map` and timers. Nest shutdown clears them. Restart loses records; separate processes can each acquire the same key. Durable business deduplication must survive outside the process even for a single-instance deployment.

## RedisStorage

```typescript
import { IdempotencyModule } from '@nestarc/idempotency';
import { RedisStorage } from '@nestarc/idempotency/redis';
import Redis from 'ioredis';

const client = new Redis({ host: '127.0.0.1', port: 6379 });
IdempotencyModule.forRoot({
  storage: new RedisStorage({ client }),
  ttl: 86400,
  processingTtl: 120,
});
```

Each record is a Redis hash. Lua scripts make acquisition, token-owned completion, and deletion atomic. Only an unexpired processing owner can complete; a second completion cannot replace the response or refresh its TTL.

| Option | Default | Meaning |
| --- | --- | --- |
| `client` | none | Existing ioredis client; application owns shutdown. |
| `connection` | none | Options for an adapter-owned client. |
| `clientFactory` | internal constructor | Optional client construction seam. |
| `keyPrefix` | `'idempotency:'` | Physical prefix added to the encoded storage address. |

Pass the chosen client or connection configuration. The application closes an injected `client` with `quit()` after all users stop. With `connection`, the adapter closes its client in `onModuleDestroy()`.

An upgrade from 0.4 needs a **verified unused and isolated** prefix or separate store, not just a new-looking prefix. Legacy global keys were arbitrary and may overlap new addresses. See the [namespace checks in the release runbook](https://github.com/nestarc/idempotency/blob/v1.0.0/docs/migration-1.0.md).

## PostgresStorage

```typescript
import { IdempotencyModule } from '@nestarc/idempotency';
import { PostgresStorage } from '@nestarc/idempotency/postgres';
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
IdempotencyModule.forRoot({
  storage: new PostgresStorage({ pool }),
  ttl: 86400,
  processingTtl: 120,
});
```

Create the schema before startup. The application owns an injected pool and ends it with `pool.end()` after all users have stopped. A pool created through `connection` belongs to the adapter and closes on Nest shutdown.

| Option | Default | Meaning |
| --- | --- | --- |
| `pool` | none | Existing `pg` pool; caller owns shutdown. |
| `connection` | none | Configuration for an adapter-owned pool. |
| `poolFactory` | internal constructor | Optional pool construction seam. |
| `tableName` | `'idempotency_records'` | One quoted table identifier, not a `schema.table` expression. |
| `autoCreateSchema` | `false` | Create schema at module initialization; use explicit production migrations. |

Acquisition replaces an expired record atomically. Reads require `expires_at > now()`; completion additionally requires the matching token and `PROCESSING` state. An expired row is logically absent even if physical cleanup has not run.

### Schema

For the default table, apply the exported SQL asset:

```bash
psql "$DATABASE_URL" -f "$(node -p "require.resolve('@nestarc/idempotency/sql/init.sql')")"
```

The schema includes:

```sql
CREATE TABLE IF NOT EXISTS idempotency_records (
  key              TEXT        PRIMARY KEY,
  token            UUID        NOT NULL,
  fingerprint      TEXT,
  status           TEXT        NOT NULL CHECK (status IN ('PROCESSING', 'COMPLETED')),
  response_code    INT,
  response_body    TEXT,
  response_headers JSONB,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at       TIMESTAMPTZ NOT NULL
);
```

The exported SQL also creates the expiry index. Use `PostgresStorage.createSchema(pool, tableName)` or matching migration SQL for a custom table. Runtime and migration must use the same table and database search path.

**The 1.2.0 lease helpers use the existing 1.x schema.** The response body remains `TEXT`, containing an opaque versioned string. An upgrade from 0.4 requires a separate empty table or store. The old pre-0.3 `response_headers JSONB` addition is historical and is covered in [Migration](/packages/idempotency/migration#postgres-schema-history); `CREATE TABLE IF NOT EXISTS` does not alter an existing table.

### Guard PostgreSQL writes

Use this pattern when the HTTP processing record and business writes live in the same PostgreSQL database. Two requests with different HTTP keys can both reach the handler. A durable order row with a unique `(tenant_id, command_id)` key lets both requests return the same receipt without creating two orders.

Create the application table separately from the package's HTTP cache. Retain the command, original inputs and receipt for the full retry and recovery window, even if an order is cancelled.

```sql
CREATE TABLE orders (
  tenant_id UUID NOT NULL,
  command_id UUID NOT NULL,
  principal_id UUID NOT NULL,
  sku TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  order_id UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  PRIMARY KEY (tenant_id, command_id)
);
```

This example assumes a global guard authenticates the principal, authorizes the order and receipt, and sets `request.user` **before every lookup**, including replay. Validate the command ID, SKU and quantity before accepting a write. The request body contains all business inputs, so the default body fingerprint covers the command.

```typescript
import {
  Controller, Inject, Module, Post, Req, UnprocessableEntityException, UseInterceptors,
} from '@nestjs/common';
import {
  IDEMPOTENCY_STORAGE, IdempotencyInterceptor, IdempotencyModule,
  Idempotent, requireIdempotencyLease,
} from '@nestarc/idempotency';
import { PostgresStorage } from '@nestarc/idempotency/postgres';

type OrderRequest = {
  user: { tenantId: string; id: string };
  body: { commandId: string; sku: string; quantity: number };
};

@Controller('orders')
@UseInterceptors(IdempotencyInterceptor)
class Orders {
  constructor(@Inject(IDEMPOTENCY_STORAGE) private readonly storage: PostgresStorage) {}

  @Post()
  @Idempotent({ required: true, processingTtl: 30 })
  create(@Req() request: OrderRequest) {
    const { user, body } = request;
    const values = [user.tenantId, body.commandId, user.id, body.sku, body.quantity];
    return this.storage.withLease(requireIdempotencyLease(request), async (tx) => {
      const inserted = await tx.query<{ order_id: string }>(
        `INSERT INTO orders (tenant_id, command_id, principal_id, sku, quantity)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (tenant_id, command_id) DO NOTHING RETURNING order_id`,
        values,
      );
      if (inserted.rows.length) return inserted.rows[0];

      const prior = await tx.query<{ order_id: string }>(
        `SELECT order_id FROM orders
         WHERE tenant_id=$1 AND command_id=$2 AND principal_id=$3
           AND sku=$4 AND quantity=$5`,
        values,
      );
      if (!prior.rows.length) throw new UnprocessableEntityException('Command conflict');
      return prior.rows[0];
    });
  }
}

@Module({
  imports: [IdempotencyModule.forRoot({
    storage: new PostgresStorage({
      connection: { connectionString: process.env.DATABASE_URL },
    }),
    scope: (ctx) => {
      const { user } = ctx.switchToHttp().getRequest<OrderRequest>();
      return [user.tenantId, user.id];
    },
  })],
  controllers: [Orders],
})
export class OrdersModule {}
```

Inject the same storage instance that the interceptor uses through `IDEMPOTENCY_STORAGE`. Pass the original `@Req()` object to `requireIdempotencyLease()`. The resulting handle is single-use. Keep the key required so the handler always runs under an acquired lease.

- [`withLease(lease, work)`](/api/idempotency/postgres#api-withlease) checks out a connection, begins a `READ COMMITTED` transaction and returns after commit. A callback or ownership failure before commit rolls back the transaction.
- [`withLeaseInTransaction(lease, client, work)`](/api/idempotency/postgres#api-withleaseintransaction) protects the callback with a savepoint. Pass a checked-out `pg` client after `BEGIN` or a compatible Actions `ActionTransaction` on the same database, search path and pinned session. A pool or autocommit session fails. Propagate errors and roll back the outer transaction. On success, commit **before** returning the HTTP result. With `pg`, verify `(await client.query('COMMIT')).command === 'COMMIT'`. Treat rollback or an unknown outcome as an error.

Await the helper and every query. Use only the supplied `PostgresLeaseTransaction` for parameterized application SQL. Each call accepts one trusted statement beginning with `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `WITH` or `MERGE`. Omit embedded semicolons. Keep transaction control, session changes, lease-table writes and external calls outside the callback. For external delivery, write an [Outbox](/packages/outbox/) event in the same transaction.

The helpers [check ownership](./how-it-works#postgresql-lease-checks) before and after the callback. A lost lease raises `IdempotencyLeaseLostError` (`409`). After a helper claims a lease, the interceptor skips error cleanup even if the transaction rolls back. Reconcile by the durable command ID because the HTTP replay write is separate from the business commit. [Executable example and rollback checks](https://github.com/nestarc/idempotency/blob/v1.2.0/test/consumers/postgres/lease.ts)

### Optional sweep service

Logical expiry provides correctness without a sweep. Sweeping bounds disk usage:

```typescript
import { Module } from '@nestjs/common';
import { Pool } from 'pg';
import { IdempotencyModule, IDEMPOTENCY_SWEEP_OPTIONS } from '@nestarc/idempotency';
import { PostgresStorage, PostgresSweepService } from '@nestarc/idempotency/postgres';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

@Module({
  imports: [IdempotencyModule.forRoot({ storage: new PostgresStorage({ pool }) })],
  providers: [
    PostgresSweepService,
    { provide: IDEMPOTENCY_SWEEP_OPTIONS, useValue: { enabled: true, intervalMs: 60_000 } },
  ],
})
export class AppModule {}
```

The service injects `IDEMPOTENCY_STORAGE` and uses the exact adapter registered by the module. Register it only with Postgres. A manual provider graph must provide that token too; registering only `PostgresStorage` by class is insufficient.

Each sweep takes a session advisory lock in the same PostgreSQL database. Overlapping service sweeps skip while the lock is held; this is not a permanent leader election and does not coordinate an independent external cleanup job. Its timer stops on Nest close; the external pool remains application-owned.

## Custom storage adapters

Implement the public `IdempotencyStorage` interface. Version 1.2.0 preserves the 1.0 interface. The PostgreSQL transaction helpers are specific to `PostgresStorage`.

| Operation | Required contract |
| --- | --- |
| `get(key)` | Return the live record or `null`. Logical expiry applies before physical cleanup. |
| `create(key, fingerprint, ttlSeconds)` | Validate TTL before any access, then atomically acquire an absent/expired key. Return `{ acquired: true, token }` once; otherwise `{ acquired: false }`. |
| `complete(key, token, response, ttlSeconds)` | Validate TTL first. Only the matching live `PROCESSING` owner may complete once. Refresh the completed TTL and preserve `createdAt` on success. |
| `delete(key, token)` | Delete only the owned live record. Return `'ok'` for absent/expired records, `'stale'` for another live owner. Physical removal of an expired row is not required. |

Completion returns `'stale'` for missing, expired, replaced, or already completed records, including another call with the same token. It must leave response, token, `createdAt`, and expiry unchanged. Expiry alone is sufficient; a replacement need not exist.

Both direct `create()` and `complete()` reject invalid TTLs with `RangeError` **before storage access**, even on acquisition/ownership misses. The accepted range is integer seconds 1–2,147,483,647.

`CompleteResponse.body` is an **opaque replay payload**, currently prefixed `@nestarc/idempotency:replay:v1:`. Store and return it byte-for-byte; never parse, stringify, normalize, or infer a business response from it. Preserve lowercase string-valued response headers. Legacy/corrupt completed bodies cannot safely replay; the interceptor returns `409` without re-execution, unless a fingerprint mismatch takes priority with `422`.

Use the version-pinned [storage interface](https://github.com/nestarc/idempotency/blob/v1.2.0/src/interfaces/idempotency-storage.interface.ts) and [shared storage contract suite](https://github.com/nestarc/idempotency/blob/v1.2.0/test/support/shared-storage-contract.ts) to validate an adapter, including concurrent acquisition/completion, expiry boundaries, and invalid TTL ordering. Resource-owning adapters should implement `OnModuleDestroy`.
