---
description: "Handle NestJS POST retries, replay JSON responses and guard PostgreSQL writes with the processing lease in @nestarc/idempotency 1.2.0."
---

# @nestarc/idempotency

`@nestarc/idempotency` **1.2.0** handles retries when a client loses the response to a NestJS write request. On Express or Fastify, the interceptor can replay a stored JSON response for the same `Idempotency-Key` without running the handler again.

In the [local NestJS example](./installation#_2-run-a-local-example), send this request twice. The demo echoes the payment details without moving money.

```bash
curl -i http://localhost:3000/payments \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: demo-command-1' \
  -d '{"commandId":"demo-command-1","amount":100}'
```

| Retry with the same key and scope | Response with the default fingerprint |
| --- | --- |
| Same body after successful capture, before expiry | Original `201` and JSON body with `Idempotency-Status: replayed` |
| Same body while the first request is processing under a live lease | `409 Conflict` |
| Change `amount` to `101` while the record exists | `422` for a fingerprint mismatch |

[Register the interceptor](./installation) on your HTTP routes. For multiple replicas, [compare Redis and PostgreSQL storage](./storage#adapter-comparison). Authorize every request, including replay.

HTTP replay does not guarantee exactly-once execution. A lease can expire while the first handler is still running. Enforce a durable business command ID to prevent duplicate writes and [reconcile uncertain outcomes](./how-it-works#failure-and-recovery). Background jobs and message consumers need their own deduplication.

## What changed in 1.2.0

A handler using `PostgresStorage` can now [guard database writes with the request's processing lease](./storage#guard-postgresql-writes). Call `requireIdempotencyLease(request)` inside the handler. Use `withLease()` to open a transaction or `withLeaseInTransaction()` to join one your application owns.

If an ownership check fails, PostgreSQL rolls back the guarded writes and the handler receives `IdempotencyLeaseLostError` (HTTP `409`). After a lease is claimed, errors leave the record in place for [reconciliation](./how-it-works#postgresql-lease-checks). The [upgrade from 1.1.0](./migration#upgrade-to-1-2-0) requires no storage migration. Handlers that skip these helpers retain their existing cleanup behavior.

## What changed in 1.1.0

NestJS `^12.7.2` joins NestJS 10 and 11 on Node 22 or 24. For NestJS 12, use TypeScript 5.9.3 with NodeNext. The [upgrade from 1.0](./migration#upgrade-from-1-0-to-1-1) preserves the response format, storage keys and adapter imports.

The [delegated seat reservation](./how-it-works#delegated-seat-reservation) demonstrates why two HTTP requests with different keys can return the same receipt. The application records the command and reserves one seat in PostgreSQL, even across a cache restart. For workflows that require a proposal, human approval and a durable execution record, pair the HTTP layer with [Actions](/packages/actions/).

::: warning Upgrading from 0.4
1.0 changes adapter imports, runtime support, storage addresses, response encoding, and observability. Deployment requires a **separate empty storage namespace**, durable deduplication covering previous commands, and a coordinated replacement of all writers. Follow [Migration to 1.0](./migration#migration-to-1-0) because changing only the dependency version can execute an old command again.
:::

## What changed in 1.0

| Area | Released contract |
| --- | --- |
| Runtime | Version 1.0.0 supported Node.js **22 or 24** and NestJS **10 or 11**. It tested consumers with TypeScript **5.7.3**. |
| Imports | Memory/common APIs stay at the root; Redis uses `/redis`, Postgres and the sweep service use `/postgres`. |
| Request isolation | Every mode uses a versioned SHA-256 storage address. Custom scopes add authenticated identity to the method and actual path. |
| Key input | One raw opaque header string, strict duplicate/invalid-value rejection, and a default limit of **255 UTF-8 bytes**. |
| Response replay | Capture the final supported plain JSON value after response transformers; store a versioned opaque payload, including empty responses. |
| Leases | Complete only an unexpired `PROCESSING` record once. Unsupported responses retain the lease; expiry never proves business work stopped. |
| Observability | Hashed `namespace` replaces `event.scope`; errors expose fixed `code`/`operation` classifications. |

See the [1.0.0 release changelog](https://github.com/nestarc/idempotency/blob/v1.0.0/CHANGELOG.md) for the full release, dated October 7, 2026.

## Use cases

| Workflow | Application responsibility alongside HTTP replay |
| --- | --- |
| Payments and refunds | Durable command ID, provider deduplication, and reconciliation after uncertain results. |
| Order creation | Unique business command row and the order change in one transaction. |
| Inbound webhooks | Signature verification in a guard, durable event inbox, and separate business deduplication. |
| Imports and commands | Stable command identity retained through the real redelivery window. |

Use [@nestarc/inbox](/packages/inbox/) for the durable event inbox in a NestJS + Prisma + PostgreSQL receiver. It retains event identity independently of this package's HTTP response cache and commits business writes with processing completion. Authenticate the sender first, preserve its event ID, and review the [Inbox processing contract](/packages/inbox/processing); receipt deletion or a new event ID changes the deduplication boundary.

## Features

- **Handler opt-in:** register `IdempotencyInterceptor` and decorate selected routes with `@Idempotent()`.
- **Response replay:** return the captured status, supported JSON body, and allowed headers without running the handler again.
- **Stable body fingerprint:** recursively sort object keys before SHA-256 hashing; retain array order.
- **Shared adapters:** Redis and Postgres coordinate replicas with atomic acquisition and token-based compare-and-set.
- **Identity-aware scoping:** add verified tenant/user components to endpoint identity without ambiguous string separators.
- **Processing leases:** configure `processingTtl` independently of completed-response `ttl`.
- **Custom resolvers:** derive keys and semantic fingerprints from validated request data.
- **Outcome diagnostics:** optional events and current-request status headers, with no raw keys or original error objects in package events.

The HTTP profile follows selected draft-07 behavior; it does **not** implement every IETF draft requirement. In particular, headers are raw opaque strings, not parsed Structured Field Strings. See the [HTTP contract](/packages/idempotency/how-it-works#http-contract).

## Start here

1. Check [runtime support and public imports](/packages/idempotency/installation).
2. Run the MemoryStorage quickstart locally; use shared Redis or Postgres in a multi-instance deployment.
3. Authenticate and authorize in guards before idempotency, and put idempotency before response transformers.
4. Choose a lease that covers the intended processing window and a replay TTL matching the client retry window.
5. Keep durable business deduplication beyond cache expiry, restarts, and upgrades.

[Installation](/packages/idempotency/installation) · [How It Works](/packages/idempotency/how-it-works) · [Storage Adapters](/packages/idempotency/storage) · [Migration guide](/packages/idempotency/migration) · [Benchmark](/packages/idempotency/benchmark)

Applications remaining on 0.4 can use the [version-pinned 0.4.0 documentation](https://github.com/nestarc/idempotency/blob/v0.4.0/README.md).
