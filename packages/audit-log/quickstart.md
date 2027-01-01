---
title: Run the Audit Log 0.9.1 Example
description: "Run a standalone NestJS + Prisma example using published @nestarc/audit-log 0.9.1. Verify a manual event, automatic role changes, actor, tenant, masking, and rollback."
---

# Run your first audit trail

Create a user, change their role from `member` to `admin`, and query who made the change. This standalone example installs published **`@nestarc/audit-log@0.9.1`** from npm and includes both manual and automatic adoption paths.

**[Download the 0.9.1 example](/examples/audit-log-0.9.1.zip)** · [Add it to an existing app](./adoption)

Use this archive for new installations. Earlier downloads preserve their original lockfiles and lack the current dependency fixes.

This download exercises the existing manual and automatic APIs with `delivery` omitted.
For the optional Outbox path and its separate runnable example, follow
[Atomic Outbox Delivery](./atomic-outbox).

## Before you start

- Node.js **22.23.4+ within 22.x, or 24.22.1+ within 24.x**, and npm.
- Docker Compose for the included disposable PostgreSQL database, or your own disposable PostgreSQL database/schema.
- Port **5433** available for the included database and **3000** for the HTTP example.

The example pins NestJS **12.8.0** and Prisma **7.10.1** with a generated CommonJS client. It includes source, migrations, configuration, and a lockfile; no library repository build is required.

## Download and run

Download and unzip the example into a new directory:

```sh
curl -fL https://nestarc.dev/examples/audit-log-0.9.1.zip \
  -o audit-log-0.9.1.zip
unzip audit-log-0.9.1.zip
cd audit-log-quick-start
```

Start the included database and install the pinned dependencies:

```sh
cp .env.example .env
docker compose up -d --wait
npm ci --strict-peer-deps
npm run check:routes
npm run db:setup
```

The default `.env` points to `audit_test` on `127.0.0.1:5433`, using the separate `audit_quickstart` schema. If using your own disposable PostgreSQL database, edit `DATABASE_URL` and skip the Docker command.

`check:routes` compiles the installed `excludeRoutes` declaration under strict NodeNext with
library checks enabled. It checks a valid GET route and rejects both a bare string and a
route missing its HTTP method.

`db:setup` applies the example migrations, generates Prisma, builds the application, and creates audit storage. It finishes with:

```text
Audit storage ready.
```

The example uses `defineAuditConfig()` for shared table, masking, actor, and tenant settings, including `actorRequired: true`. Setup uses the factory's schema options. Use a setup connection with schema permissions; see [storage and runtime privileges](./retention) when adapting it to an application.

## Verify both adoption paths

Run the manual-only check:

```sh
npm run smoke:manual
```

It uses a base Prisma client and the `AuditService.withManualTransaction()` helper,
changes a role, and writes one manual event through the bound `log` writer. Expected summary:

```json
{
  "mode": "manual-only",
  "action": "user.role.changed",
  "actorId": "demo-operator",
  "tenantId": "demo-tenant",
  "role": { "before": "member", "after": "admin" },
  "password": "[REDACTED]",
  "rollback": "passed"
}
```

This verifies the target, actor, tenant, application-supplied role metadata, and masking.
It also verifies that no automatic rows were created and demonstrates rollback in the
existing caller-owned `log(input, tx)` path. With the managed helper, every business write
must use its supplied `tx`; caught audit errors still prevent commit.

Then run the HTTP and automatic tracking check:

```sh
npm run smoke
```

It starts a temporary local server, sends creation and role-change requests, queries history, records a manual review, and verifies worker context and rollback. Expected summary:

```json
{
  "action": "User.created",
  "targetType": "User",
  "source": "auto",
  "actorId": "demo-user",
  "tenantId": "demo-tenant",
  "password": { "after": "[REDACTED]" },
  "role": { "before": "member", "after": "admin" },
  "manualAction": "user.reviewed",
  "backgroundActor": "worker-demo",
  "utc": "passed",
  "rollback": "passed"
}
```

The UTC check reads the role change in a UTC session, then switches the same PostgreSQL
transaction to `Asia/Seoul`. A narrow time range must return the same record via `query()`
and `scan()`. Both results and `getById()` must preserve the original instant.

This is a summary of several checked records: the role pair comes from the separate `User.updated` row. Automatic changes use `changes.role`; the manual role event uses `metadata.role`. The commands exit with an error if an assertion fails. They leave demonstration rows in the disposable schema and use unique emails for repeated runs.

## Verify the existing contracts on 0.9.1 {#verify-the-existing-contracts-on-0-9-1}

The download also includes `product-quality/consumer-smoke.ts`, compiled against the
published 0.9.1 declarations and generated Prisma client. It checks the contracts
introduced in 0.8.0: managed commit, rollback
after a caught `AuditInputError`, diagnostic observer failure isolation and privacy,
and `getCapabilities()`. The existing policy suite covers actor/tenant isolation and
automatic tracking failure boundaries.

Both suites require a local disposable `audit_test` database and a fresh isolated schema:

```sh
export DATABASE_URL="postgresql://test:test@127.0.0.1:5433/audit_test?schema=audit_docs_$(node -e 'process.stdout.write(require("node:crypto").randomBytes(16).toString("hex"))')"
npm run db:setup
npm run smoke:policies
npm run smoke:quality
unset DATABASE_URL
```

The final quality summary contains `mode: "product-quality-0.8.0"` and `result: "passed"`.
The mode identifies the contract baseline; the download installs and verifies 0.9.1.
These checks validate the standalone PostgreSQL example. For SQL Server manual logging
and history queries, use the [SQL Server guide and its separate example](./sql-server).

## Try the HTTP flow yourself

Start the server:

```sh
npm start
```

In a second terminal, create a user:

```sh
curl -sS http://127.0.0.1:3000/users \
  -H 'content-type: application/json' \
  -H 'x-request-id: example-request' \
  -d '{"name":"Alice","email":"alice@example.com","password":"secret"}'
```

Copy the returned `id` into `USER_ID`, then change the role and read the history:

```sh
USER_ID='paste-returned-id-here'
curl -sS "http://127.0.0.1:3000/users/$USER_ID/role" \
  -H 'content-type: application/json' \
  -d '{"role":"admin"}'
curl -sS "http://127.0.0.1:3000/users/$USER_ID/audit"
```

Find `User.updated` in `entries`. Its `actorId` is `demo-user`, `tenantId` is `demo-tenant`, `targetId` matches the returned ID, and `changes.role` contains `member → admin`. The creation record masks the password. Use a different email if you repeat the manual `curl` flow.

::: warning Demo identity is not authentication
`DemoIdentityGuard` supplies a fixed user and permissions; middleware supplies a fixed tenant. The controller checks these demo permissions and tenant before writes and history reads. Replace them with authenticated identity, trusted memberships, and application authorization before adopting the code. Do not accept arbitrary actor or tenant headers as proof of identity or access.
:::

## Take one path into your app

| Goal | Example file to inspect | Next guide |
| --- | --- | --- |
| Use a managed manual transaction or keep an existing transaction | `src/manual-role.ts` | [Log one business event](./adoption#log-one-business-event) |
| Capture field changes for one model | `src/prisma.service.ts`, `src/user.controller.ts` | [Track one Prisma model](./adoption#track-one-prisma-model) |
| Share actor, tenant, and masking policy | `src/audit-options.ts` | [Installation](./installation) |
| Repeat the checks in your own tests | `src/manual-smoke.ts`, `src/smoke.ts` | [Verify the first record](./adoption#verify-the-first-record) |
| Check managed rollback, validation, and diagnostics | `product-quality/consumer-smoke.ts` | [Manual logging](./manual-logging) |

Automatic tracking covers supported writes through the audited transaction. Review [nested/bulk writes and coverage limits](./auto-tracking) before expanding it to other paths. Passing this example confirms these scenarios, not every write in your application.

## Stop the example

Press **Ctrl-C** to stop the HTTP server. If you started the included disposable database, stop and remove its container from the example directory:

```sh
docker compose down
```

The included database has no persistent volume; its demonstration data is discarded when the container is removed. A separately supplied PostgreSQL database is unaffected by this Docker command.
