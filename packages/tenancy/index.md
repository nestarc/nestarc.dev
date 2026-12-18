---
description: "Configure NestJS multi-tenancy with Prisma tenant context, PostgreSQL Row Level Security, restricted database roles, and isolation checks."
---

<script setup>
import PackageVersion from '../../.vitepress/theme/components/PackageVersion.vue'
</script>

# @nestarc/tenancy

Multi-tenancy module for NestJS with **PostgreSQL Row Level Security (RLS)** and **Prisma** support.

Configure the Nest module, Prisma extension, and database policies to apply tenant context to model queries. PostgreSQL enforces isolation through your RLS policies and runtime role.

Start with the [multi-tenant SaaS implementation guide](/guide/multi-tenant-saas), then compare [PostgreSQL RLS with application-level tenancy](/blog/rls-vs-application-level-tenancy) before choosing the enforcement boundary.

::: tip
Current package version: <PackageVersion slug="tenancy" />

**0.16.7** adds NestJS 12 support and tests two workers on separate PostgreSQL connections under forced RLS. [Upgrade from 0.16.6](./migration#upgrade-to-0-16-7)

**0.16.6** requires a terminal for `tenancy init`, including previews. Run `tenancy check` in CI with the reviewed SQL and Prisma schema. The generated HTTP setup now checks tenant membership, and `tenancyTransactionCallback()` reports when a transaction wrapper returns an invalid row count. [Upgrade from 0.16.5](./migration#upgrade-to-0-16-6)

The runtime and resource-key requirements introduced in 0.16.2 still apply. Use Node.js `^22.23.4 || ^24.22.1`, update the application's HTTP parser dependencies, and migrate empty or ASCII-digit-only `TenantResourceKey` separators. [Security upgrade guide](./migration#upgrade-to-0-16-2)

The earlier 0.16.0 changes add schema-derived TEXT/UUID policies, a restrictive non-empty tenant-context guard, validated RPC restoration, and one canonical database setting key, and remove raw request data from lifecycle events. Applications coming from 0.15 or earlier must also review and reapply generated RLS SQL; see [the 0.16 migration](./migration#upgrade-to-0-16).
:::

## Delegated work

Before a worker executes an approved [Action](/packages/actions/), the host must recheck who may act for the tenant. Compare the authorized tenant with the stored task, bind that tenant to the transaction, and execute every query on the callback client. [Worker example and isolation test](./installation#delegated-worker-transactions)

## Features

- **RLS-based isolation** — PostgreSQL enforces tenant boundaries at the database level
- **AsyncLocalStorage** — Tenant context without Nest `REQUEST`-scoped providers
- **Prisma Client Extensions** — Transaction-local `set_config()` for tenant-scoped model operations; raw SQL needs explicit transaction handling
- **5 built-in extractors** — Header, Subdomain, JWT Claim, Path, Composite (fallback chain)
- **Lifecycle hooks** — `onTenantResolved` / `onTenantNotFound` for logging, auditing, custom error handling
- **Auto-inject tenant ID** — Optionally inject `tenant_id` into `create` / `createMany` / `upsert` operations
- **Shared models** — Exempt selected models from extension checks, context setup, and injection; database RLS still applies
- **`withoutTenant()`** — Clear tenant context and skip extension checks within a callback; database RLS still applies
- **`tenancyTransaction()`** — public-API interactive transaction support with RLS, `maxWait`, `timeout`, and isolation-level forwarding
- **`tenancyTransactionCallback()`** — applies RLS context to the transaction opened by audit-log using public Prisma APIs
- **Fail-Closed mode** — `failClosed: true` blocks model queries without tenant context, preventing accidental data exposure
- **Testing utilities** — `TestTenancyModule`, `withTenant()`, `expectTenantIsolation()` via `@nestarc/tenancy/testing`
- **Event system** — optional `@nestjs/event-emitter` integration for `tenant.resolved`, `tenant.not_found`, etc.
- **Microservice propagation** — HTTP (`propagateTenantHeaders()`), Bull, Kafka, gRPC propagators with zero transport dependencies
- **Inbound context restoration** — `TenantContextInterceptor` auto-restores tenant context from incoming microservice messages
- **Non-HTTP fail-closed policy** — diagnose or reject missing tenant context across BullMQ, Kafka, gRPC, cache, Redis, and search paths
- **Tenant-scoped resources** — collision-safe `TenantResourceKey` identifiers and a vendor-neutral `TenantSearch` boundary
- **Tenant-aware caching** — `TenantCacheInterceptor` scopes Nest response cache keys by tenant, with explicit shared-cache opt-in
- **Error hierarchy** — `TenantContextMissingError` base class enables unified `instanceof` catch handling
- **CLI scaffolding** — `npx @nestarc/tenancy init` generates RLS policies and module config
- **CLI drift detection** — `npx @nestarc/tenancy check` validates SQL against Prisma schema
- **Live database doctor** — `npx @nestarc/tenancy doctor` audits the runtime role, RLS catalogs, policies, grants, indexes, and optional active isolation behavior
- **Multi-schema support** — `@@schema()` directives generate schema-qualified SQL (e.g., `"auth"."users"`)
- **ccTLD-aware subdomain extraction** — accurate parsing for `.co.uk`, `.co.jp`, `.com.au`, etc.
- **Bound setting parameters** — Extension-owned `set_config()` calls use bind parameters; application SQL requires its own parameterization
- **NestJS 10, 11 and `^12.0.1`** with Prisma 6 or 7. See the [verified combinations](./migration#upgrade-to-0-16-7) and [PgBouncer checks](./installation).

## Performance

In four warm, sequential benchmark runs for 0.16.6, the extension added an average of 0.022 ms to a primary-key read and 0.149 ms to a 402-row list compared with a hand-written Prisma transaction using the same RLS policies. [Measurement conditions, raw data, and reproduction steps](./benchmark)

## Prerequisites

- Node.js `^22.23.4 || ^24.22.1` for tenancy 0.16.7
- NestJS 10, 11 or `^12.0.1`. Use TypeScript NodeNext for NestJS 12.
- Prisma 7 (recommended) or Prisma 6
- PostgreSQL (with RLS support)

See the shared [Prisma 7 setup guide](/guide/prisma-7) for generated-client and driver-adapter configuration.

Start with [Installation](./installation). For automated coding tools, use the [version-scoped agent guide](./agent-guide).
