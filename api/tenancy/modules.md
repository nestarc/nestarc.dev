# @nestarc/tenancy

<!-- api-context:start -->
API reference for `@nestarc/tenancy` **0.18.0**. Isolate tenant data with PostgreSQL RLS and bind Prisma transactions to the authorized tenant in requests and workers.

## Start here

Install the documented release with `npm install @nestarc/tenancy@0.18.0`. Follow [Installation](/packages/tenancy/installation) for peer dependencies and application setup, then read [Agent guide](/packages/tenancy/agent-guide) for usage decisions and examples.

Choose an import path below to find its exported signatures and types. The root package contains the main application APIs; named subpaths group the additional integrations and utilities. The reference is generated from the published release, with source links pinned to its commit.
<!-- api-context:end -->

## Modules

- [`@nestarc/tenancy/cache`](cache.md) — Configure TenantCacheInterceptor and SharedTenantCache for cache behavior that accounts for tenant context. Read the [caching guide](/packages/tenancy/caching) before sharing entries across tenants.
- [`@nestarc/tenancy`](index.md) — Configure tenant extraction, context, guards, Prisma isolation and tenant propagation. Use tenancyTransaction to open a transaction or tenancyTransactionCallback to bind an existing one. [Migrate from automatic transaction detection](/packages/tenancy/migration#upgrade-to-0-17-0) before upgrading. The [audit and soft-delete integration](/guide/prisma-extension-chaining) uses Tenancy 0.18.0, Audit Log 0.9.1 and Soft Delete 0.7.7.
- [`@nestarc/tenancy/testing`](testing.md) — Use TestTenancyModule, withTenant, and expectTenantIsolation to supply tenant context and verify isolation in application tests.
