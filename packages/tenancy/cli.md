---
description: "Scaffold and validate RLS policies, then audit an applied PostgreSQL tenancy configuration with the @nestarc/tenancy CLI."
---

# CLI

For an existing app, [run a Prisma RLS check in CI using only `doctor`](/guide/prisma-rls-check). This path needs no `init`, generated SQL file, NestJS module registration or Prisma extension.

## Scaffold a new setup

From the application directory containing `schema.prisma` or `prisma/schema.prisma`, run the setup wizard in an interactive terminal.

For automated evaluation, [review prerequisites and acceptance tests](/guide/nestjs-prisma-tenant-isolation#verify). Tenancy 0.18.0 includes interactive `init` and four non-interactive commands, `plan`, `render`, `check` and `doctor`. Verify the installed binary and its output format before relying on an exit code.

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

## Evaluate and render offline

Use a pinned CLI outside the assessed npm project. Run `plan` first and review the missing evidence. Supply a project-relative [configuration](https://github.com/nestarc/nestjs-tenancy/blob/v0.18.0/adoption/README.md#inputs-and-limits) only for facts you have verified.

```sh
tools=$(mktemp -d)
npm install --prefix "$tools" --save-exact --strict-peer-deps @nestarc/tenancy@0.18.0
"$tools/node_modules/.bin/tenancy" plan --project ./api --json
```

For `nestarc.adoption-plan` schema version 1, match the package, version, scope and process status. A `candidate` (0) needs an integration test. Respect `skip` (10), resolve `blocked` (11) and investigate `review` (12). Invalid input or execution errors exit 2. When the app already locks 0.18.0, supply `releaseIntegrity` from the independently reviewed [npm release metadata](/adoption/v1/tenancy/0.18.0.json), not from the app's lockfile.

After reviewing the inputs, run these commands in the same shell. The preview returns SQL and NestJS setup in `files`. Neither command installs packages in the project, runs its scripts, writes files or connects to PostgreSQL.

```sh
"$tools/node_modules/.bin/tenancy" plan --project ./api --config tenancy.adoption.json --json
"$tools/node_modules/.bin/tenancy" render --project ./api --config tenancy.adoption.json --json
```

## Check for drift

For shared reference data, keep the generated `-- Country (shared model, read-only)` marker, table mapping and `GRANT SELECT` for the app role. In 0.18.0 the wizard preselects read-only access for shared models. To request the same behavior with `render`, include `"sharedModels": ["Country"]` and `"readOnlySharedModels": ["Country"]` in the config. A legacy shared marker allows either SELECT-only or the original CRUD grant. Use the read-only marker to reject added writes. Verify effective privileges on the database, including existing sequence grants. [Review a complete example](https://github.com/nestarc/nestjs-tenancy/blob/v0.18.0/adoption/README.md#read-only-shared-tables).

```bash
npx @nestarc/tenancy check
# With custom setting key:
npx @nestarc/tenancy check --db-setting-key=custom.tenant_key
```

`check` reads `tenancy-setup.sql` from the current directory and looks for `schema.prisma` there, then in `prisma/`. Its only CLI option is `--db-setting-key`. It validates the generated SQL for table coverage, FORCE ROW LEVEL SECURITY, isolation/insert policies, and setting key consistency. It exits with code 0 when the files are in sync and 1 when they are missing or show drift.

## Audit the live database

For multiple tables on 0.18.0, review this [sample inventory](/adoption/v1/tenancy/0.18.0-doctor.json) and save it as `doctor.json`. Set the role, tenant column, setting key and test IDs inside the file. Use the application role connection from your CI secret.

```sh
DATABASE_URL="${APP_DATABASE_URL:?}" ./node_modules/.bin/tenancy doctor --manifest=doctor.json --active --json
```

The JSON output contains `results` for each listed table. Add new scoped tables to the manifest when you change the schema. Audit shared lookup grants separately. Alternatively, [derive the inventory from a single Prisma schema](/guide/prisma-rls-check#prisma) using `--from-prisma`. Use one input mode per run. Replace the role and tenant IDs with your seeded values, and name only intentionally shared models.

```sh
DATABASE_URL="${APP_DATABASE_URL:?}" ./node_modules/.bin/tenancy doctor --from-prisma --shared-models=Country --role=app_user --active --tenant-a=A --tenant-b=B --json
```

To inspect a single table, connect as the same non-superuser role used by the application.

```bash
DATABASE_URL='postgresql://app_user:...@localhost/app' \
  npx @nestarc/tenancy doctor \
  --table=public.users \
  --role=app_user
```

The catalog audit covers the following items.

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
