---
description: "Scaffold and validate RLS policies, then audit an applied PostgreSQL tenancy configuration with the @nestarc/tenancy CLI."
---

# CLI

From the application directory containing `schema.prisma` or `prisma/schema.prisma`, run the setup wizard in an interactive terminal.

```bash
npx @nestarc/tenancy init
test -s tenancy-setup.sql && test -s tenancy.module-setup.ts
```

Review both generated files before integrating them.

- `tenancy-setup.sql` — PostgreSQL RLS policies, tenant indexes, roles, and grants
- `tenancy.module-setup.ts` — NestJS module registration code

Since 0.16.6, both `init` and `init --dry-run` exit with code 1 if standard input is not attached to a terminal (TTY). In CI, run `npx @nestarc/tenancy check` from the project directory with the reviewed SQL and the matching Prisma schema.

Every generated HTTP extractor configuration includes an `onTenantResolved` hook. It throws `ForbiddenException` unless `request.user.allowedTenantIds` is an array containing the selected tenant. Register your authentication middleware with `app.use(authenticate)` before `app.init()` or `app.listen()` and populate that array from the verified user's memberships. For **JWT Claim**, verify the signature, issuer, audience, and lifetime of the same token the extractor reads. [Authentication and authorization example](./extractors#authentication-before-tenant-extraction)

## Preview without writing files

The preview also prompts for setup choices. It prints both generated files to the terminal.

```bash
npx @nestarc/tenancy init --dry-run
```

## Check for drift

```bash
npx @nestarc/tenancy check
# With custom setting key:
npx @nestarc/tenancy check --db-setting-key=custom.tenant_key
```

`check` reads `tenancy-setup.sql` from the current directory and looks for `schema.prisma` there, then in `prisma/`. Its only CLI option is `--db-setting-key`. It validates the generated SQL for table coverage, FORCE ROW LEVEL SECURITY, isolation/insert policies, and setting key consistency. It exits with code 0 when the files are in sync and 1 when they are missing or show drift.

## Audit the live database

Version 0.15 adds `doctor` for checking the applied database through the same non-superuser role used by the application:

```bash
DATABASE_URL='postgresql://app_user:...@localhost/app' \
  npx @nestarc/tenancy doctor \
  --table=public.users \
  --role=app_user
```

Run it once for every tenant-scoped table. The catalog audit checks:

- the current/login roles and reachable `SUPERUSER` or `BYPASSRLS` risks;
- table ownership plus enabled, forced, and active RLS state;
- the tenant column and supporting index;
- grants, including forbidden `TRUNCATE` access;
- the exact generated `USING` and `WITH CHECK` policy contract.

Add a read-only behavior probe using two tenant IDs that already have fixture rows:

```bash
DATABASE_URL='postgresql://app_user:...@localhost/app' \
  npx @nestarc/tenancy doctor \
  --table=public.users \
  --role=app_user \
  --active \
  --tenant-a=11111111-1111-1111-1111-111111111111 \
  --tenant-b=22222222-2222-2222-2222-222222222222
```

The active probe verifies no-context fail-closed behavior, tenant A/B isolation, and setting cleanup after both commit and rollback. It never writes data. A tenant with no visible fixture row makes the result inconclusive rather than passing falsely.

Use `--db-setting-key` and `--tenant-column` when your schema differs from the defaults. Add `--json` for one machine-readable result. Exit codes are `0` for healthy, `1` for a finding or inconclusive probe, and `2` for usage, connection, or query errors. Prefer `DATABASE_URL` over `--url` so credentials do not enter shell history or the process list.

## 0.16 schema and SQL checks

`init`, `check`, and `doctor` now agree on TEXT versus native UUID tenant predicates and a restrictive non-empty-context guard. Scaffolding rejects an invalid tenant-column mapping before writing files. Generated SQL uses an explicit transaction, qualifies default-schema tables as `public`, and derives collision-resistant names within PostgreSQL's 63-byte limit.

Run `psql -v ON_ERROR_STOP=1 "$MIGRATION_DATABASE_URL" -f tenancy-setup.sql` with the migration connection to apply the reviewed SQL. Sequential reapplication is supported, but existing same-name policies are preserved for drift review. An intentional replacement needs an explicit drop in a reviewed transaction. Inspect the [0.16 migration](./migration#upgrade-to-0-16) before regenerating an existing deployment; both old policy names and missing restrictive guards can require action.
