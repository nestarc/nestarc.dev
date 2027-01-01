---
description: "Version-scoped @nestarc/tenancy guidance for coding agents: confirm package versions, configure authenticated tenant context and PostgreSQL RLS, and validate isolation."
---

# Agent Usage Guide

If transaction binding already works, consider a [standalone Prisma RLS check](/guide/prisma-rls-check) first. See `doctorOnly` in the [decision data](/adoption/v1/tenancy/0.18.0.json) for the tested manifest and command. Check the policy contract, table coverage and exit codes before proposing a runtime migration.

Before adding a dependency, [compare existing controls, direct RLS and Tenancy](/guide/nestjs-prisma-tenant-isolation). Apply the same [acceptance tests](/guide/nestjs-prisma-tenant-isolation#verify) to each candidate. The [versioned decision data](/adoption/v1/tenancy/0.18.0.json) lists peer constraints, tested combinations and checks the host must run.

This consumer guide covers **@nestarc/tenancy 0.18.0**, Node.js `^22.23.4 || ^24.22.1`, NestJS 10, 11 or `^12.0.1`, and Prisma 6/7. Use TypeScript [NodeNext for NestJS 12](./migration#verified-package-combinations).

**Before upgrading**, check [optional peer ranges](./migration#check-optional-integrations). Search shared configuration for `interactiveTransactionSupport` and review each `$transaction` call. If automatic detection was enabled, [migrate the calls on 0.16.7](./migration#upgrade-to-0-17-0) before deleting the flag.

For an offline evaluation, follow [plan and render](./cli#evaluate-and-render-offline). Confirm the target version and the process exit code. An existing 0.18.0 install also needs a reviewed `releaseIntegrity` value. To run doctor alone, choose the manifest or `--from-prisma`. Keep `Country` explicitly shared and verify its effective grants separately.

## Confirm the installed version

```bash
node --version
node -p process.execPath
npm ls @nestarc/tenancy @prisma/client prisma @nestjs/common @nestjs/core
npm ls body-parser --all
```

Use the installed package declarations and matching release notes when they differ from a source checkout. GitHub `main` and source examples can contain unreleased changes; the generated API records its immutable release source. [Migration](./migration) lists version-specific requirements.

The security requirements introduced in 0.16.2 still apply. Patch the actual Node binary in every service, worker, CI job, and container. Update each application-owned `body-parser` copy to at least 1.20.9 on 1.x or 2.4.0 on 2.x, preserving caller compatibility. Check `TenantResourceKey` configuration before upgrading. Empty and ASCII-digit-only separators throw at construction. [Key migration](./non-http-resources#migrating-tenant-resource-key-separators) · [Deployment sequence](./migration#upgrade-to-0-16-2)

## Integration sequence

1. Follow the installation steps for an existing NestJS app. To run the seeded HTTP example with Docker, clone the tag matching the installed version and run the setup and start scripts from the repository root. [Installation](./installation) · [0.18.0 example](https://github.com/nestarc/nestjs-tenancy/tree/v0.18.0/examples/quickstart)
2. Add a required tenant column to each tenant-scoped model. Run `init` in a terminal and review both `tenancy-setup.sql` and `tenancy.module-setup.ts`. In CI, run `npx @nestarc/tenancy check` against the reviewed SQL and matching schema. Both `init` and `init --dry-run` exit with code 1 without interactive standard input. Apply the validated SQL through the migration connection. Use a separate non-owner runtime role with `NOSUPERUSER` and `NOBYPASSRLS`. [CLI](./cli)
3. Register authentication with `app.use()` before `app.init()` or `app.listen()`. All generated HTTP extractors include an `onTenantResolved` hook that checks `request.user.allowedTenantIds`. Have the middleware populate memberships from the authenticated principal, verifying the same token for JWT extraction. A Guard runs after tenant middleware. [Extraction examples](./extractors)
4. Register `TenancyModule` and create a Prisma client extension. Keep the raw client private to the provider and expose the extended model operations to request handlers. Align the Prisma tenant field name, SQL column mapping, and canonical `dbSettingKey`.
5. For interactive transactions, use `tenancyTransaction(baseClient, tenancyService, work)` to open a transaction or pass `tenancyTransactionCallback(tenancyService, work)` to its owner. Both paths use a client without the per-query extension. Use only the supplied `tx`, include required tenant fields, and bind raw SQL values.
6. For audited deletes and restores, pin tenancy 0.18.0, audit-log 0.9.1 and soft-delete 0.7.7 on NestJS 10/11 and Prisma 6/7. Soft-delete excludes NestJS 12, tenancy 0.17.x and audit-log 0.9.0. Build a dedicated client from the same base with audit first and soft-delete second. Pass `tenancyTransactionCallback(tenancyService, work)` directly to that client's `withAuditTransaction()`. The ordinary client retains the per-query tenancy extension. [Integration guide](/guide/prisma-extension-chaining)
7. Skip response caching on personalized routes, or include the verified user and the permissions that affect the response in the route's base key. Scope Redis keys per tenant and authorize incoming messages independently. [Response caching](./caching#responses-that-vary-by-user) · [Message validation and authorization](./microservice)

## Delegated tasks

Register `TenancyModule.forRoot()` or `TenancyModule.forRootAsync()` once. In 0.18.0 workers in other modules can inject both `TenancyContext` and `TenancyService`. For each attempt, verify the principal, agent and current grant on the server. Pass the authorized tenant to `TenancyContext.run()`. Compare it to the tenant stored on the task and reject missing, mismatched or bypassed contexts before writing. If [Actions](/packages/actions/) already owns the transaction through its store, apply `tenancyTransactionCallback()` on that client. [Worker code and PostgreSQL verification](./installation#delegated-worker-transactions)

## Behaviors to preserve

| API | Contract |
| --- | --- |
| `failClosed` | Defaults to `true` for model operations. Raw SQL is outside the model hook. |
| `sharedModels` | Skips extension checks, context setup, and injection for listed models; database RLS still applies. |
| `withoutTenant()` | Clears context and skips extension checks inside its callback; it does not grant database privileges. |
| `autoInjectTenantId` | Overwrites supported top-level create data, injects `upsert.create`, and removes the tenant field from `upsert.update`. It does not traverse nested writes or change generated Prisma input types. |
| `@BypassTenancy()` | Skips the Guard's tenant-required check; it does not clear existing context or authorize access. |
| `tenancyTransactionCallback()` | Binds the invocation's tenant on the owner's transaction. Forward the numeric result of `$executeRaw`: `1` runs the callback, `0` reports a conflicting tenant, and other values raise `Invalid tenant binding row count`. Binding query errors propagate to the owner, which controls commit and rollback. |
| `interactiveTransactionSupport` | Removed in 0.17.0. TypeScript rejects either value in option literals. At runtime, `true` throws when creating the extension and `false` is ignored. |
| Cache TTL | Nest/cache-manager values are milliseconds: `60_000` is one minute. |
| `TenantResourceKey` separator | Must contain at least one non-digit character. Empty and ASCII-digit-only values throw even with missing-context policy `ignore` or `warn`; default `:` keys are unchanged. |

The root and `@nestarc/tenancy/testing` exports compile with `skipLibCheck: false` without the optional cache, event or OpenTelemetry peers. Install compatible cache peers for `@nestarc/tenancy/cache`. See [public modules](/api/tenancy/modules) for declarations.

## Validate the integration

```bash
npx @nestarc/tenancy check
npx @nestarc/tenancy doctor --json --table=public.users --role=app_user
```

Run `check` from the directory containing `tenancy-setup.sql` and either `schema.prisma` or `prisma/schema.prisma`. If you generated SQL with a custom setting key, pass the same `--db-setting-key` to both commands. After applying the SQL, set `DATABASE_URL` to the application's runtime connection for `doctor`. Replace the sample table and role with the names from your deployment. [CLI options and two-tenant probe](./cli#audit-the-live-database)

Compile your application and exercise authenticated tenant A/B requests, a mismatched principal, missing context, failed writes, raw transactions, and any non-HTTP consumers. For an audit-owned transaction, check that a failed audit insert rolls back earlier business changes and audit rows. Verify that one tenant cannot delete or restore another tenant's row and that rejected attempts leave its audit history unchanged. [PostgreSQL integration checks](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.7/test/consumer-audit-lifecycle/verify.mjs)

Verify separate resource values for two tenants using the same logical key, personalized responses for two users within one tenant, and accepted compressed requests if the application supports them. [Testing guide](./testing)
