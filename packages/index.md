---
title: "NestJS Packages for AI Agent Actions and SaaS"
description: "Start with @nestarc/actions for human approval in NestJS. Compare independent SaaS packages for tenant isolation, audit logs and delivery by version and support status."
outline: [2, 3]
---

<script setup>
import AdoptionPathTable from '../.vitepress/theme/components/AdoptionPathTable.vue'
import CatalogScopeSummary from '../.vitepress/theme/components/CatalogScopeSummary.vue'
import ToolCatalogTable from '../.vitepress/theme/components/ToolCatalogTable.vue'
</script>

# NestJS packages for AI agent actions and SaaS {#nestjs-saas-packages}

Use [`@nestarc/actions`](/packages/actions/) (**Preview**) to check what an AI agent can do on a user's behalf. For a multi-tenant backend, [choose a SaaS package](#recommended-adoption-path) independently of Actions.

Use the [build-vs-buy guide](/blog/build-vs-buy-saas-backend-modules) to decide which backend capabilities should stay custom and which are better adopted as maintained modules.

The [plain-text package index for agents](/llms.txt) lists each package by use case and links to its documentation.

::: info Current scope
<CatalogScopeSummary />
:::

## Status model

| Status | Meaning |
|--------|---------|
| Supported | Actively maintained package with documented compatibility coverage and operating guidance. |
| Preview | Published package with an evolving API or operating contract; validate it against your production requirements. |
| Labs | Experimental or developer tooling outside the SaaS backend package lineup. |

::: warning Version and status are different signals
Many packages, including Inbox, are pre-1.0. `Supported` describes active maintenance and compatibility coverage; it does not promise a frozen API. Review the [package changelog](/changelog) and migration notes before upgrading.
:::

## Adoption paths {#recommended-adoption-path}

Start with [Actions](/packages/actions/) for agent permissions and human approval. The numbered SaaS stages below are independent of Actions.

<AdoptionPathTable />

See the [Adoption Roadmap](/guide/adoption-roadmap) for the checks to run before enabling writes and the installation steps for each SaaS package group.

## Package matrix

<!-- package-matrix:start -->
### Foundation

| Package | Status | Version | Solves | Start here |
| --- | --- | --- | --- | --- |
| <span data-catalog-surface="package-matrix" data-catalog-package="tenancy" data-version="0.17.0" data-status="Supported"><a href="/packages/tenancy/"><code>@nestarc/tenancy</code></a></span> | Supported | `0.17.0` | Tenant context, PostgreSQL TEXT/UUID RLS, explicit Prisma 6/7 transaction helpers, worker injection and opt-in RPC tenant ID validation. | You need tenant data isolation enforced below application code. |
| <span data-catalog-surface="package-matrix" data-catalog-package="safe-response" data-version="0.16.0" data-status="Supported"><a href="/packages/safe-response/"><code>@nestarc/safe-response</code></a></span> | Supported | `0.16.0` | Consistent API envelopes, errors, field selection, pagination, Swagger helpers. | Frontend teams need predictable responses across controllers. |
| <span data-catalog-surface="package-matrix" data-catalog-package="pagination" data-version="0.4.0" data-status="Supported"><a href="/packages/pagination/"><code>@nestarc/pagination</code></a></span> | Supported | `0.4.0` | Offset, cursor and keyset pagination with Prisma $extends delegates, custom counts, filtering, sorting and Swagger. | List endpoints are gaining custom query parsing and repeated DTOs. |

### Data safety

| Package | Status | Version | Solves | Start here |
| --- | --- | --- | --- | --- |
| <span data-catalog-surface="package-matrix" data-catalog-package="soft-delete" data-version="0.7.6" data-status="Supported"><a href="/packages/soft-delete/"><code>@nestarc/soft-delete</code></a></span> | Supported | `0.7.6` | Prisma 5/6/7 soft delete, relation filters, cascade, bulk restore, purge, and optional atomic audit lifecycles. | Deleting records must preserve auditability and avoid accidental reads. |
| <span data-catalog-surface="package-matrix" data-catalog-package="idempotency" data-version="1.2.0" data-status="Preview"><a href="/packages/idempotency/"><code>@nestarc/idempotency</code></a></span> | Preview | `1.2.0` | HTTP request deduplication, bounded response replay and processing lease checks for PostgreSQL writes. | Retries can duplicate payments, orders, refunds, imports, or webhook receivers. |

### Operations and auth

| Package | Status | Version | Solves | Start here |
| --- | --- | --- | --- | --- |
| <span data-catalog-surface="package-matrix" data-catalog-package="audit-log" data-version="0.9.1" data-status="Supported"><a href="/packages/audit-log/"><code>@nestarc/audit-log</code></a></span> | Supported | `0.9.1` | Managed manual events, PostgreSQL atomic-required Prisma tracking with optional transactional Outbox delivery, and tenant-scoped PostgreSQL/SQL Server history. | You need to answer who changed what, when, and from where. |
| <span data-catalog-surface="package-matrix" data-catalog-package="api-keys" data-version="0.4.0" data-status="Preview"><a href="/packages/api-keys/"><code>@nestarc/api-keys</code></a></span> | Preview | `0.4.0` | Tenant-scoped API keys, Prisma 5/6/7 storage, request authorization, atomic rotation, IP policy, and safe management APIs. | Customers or integrations need scoped machine access with enforceable origin and lifecycle policy. |
| <span data-catalog-surface="package-matrix" data-catalog-package="feature-flag" data-version="0.6.0" data-status="Supported"><a href="/packages/feature-flag/"><code>@nestarc/feature-flag</code></a></span> | Supported | `0.6.0` | Prisma 7 DB-backed flags, typed evaluation, cache adapters, rollout, tenant overrides, Admin API. | You want gradual rollout without external flag-service dependency. |
| <span data-catalog-surface="package-matrix" data-catalog-package="rbac" data-version="0.2.2" data-status="Supported"><a href="/packages/rbac/"><code>@nestarc/rbac</code></a></span> | Supported | `0.2.2` | Typed tenant-aware roles, reconciled identities, HTTP guards, resource scopes, Prisma storage, and committed-change hooks. | Controllers and services have ad hoc role checks that are starting to drift. |
| <span data-catalog-surface="package-matrix" data-catalog-package="actions" data-version="0.2.0" data-status="Preview"><a href="/packages/actions/"><code>@nestarc/actions</code></a></span> | Preview | `0.2.0` | Scoped reads, human approval of agent actions, optional approval bindings and PostgreSQL receipts for safe retries. | An agent needs to change a role or retry a failed delivery on behalf of a user. |

### Async and integration

| Package | Status | Version | Solves | Start here |
| --- | --- | --- | --- | --- |
| <span data-catalog-surface="package-matrix" data-catalog-package="outbox" data-version="0.5.0" data-status="Preview"><a href="/packages/outbox/"><code>@nestarc/outbox</code></a></span> | Preview | `0.5.0` | Transactional outbox, renewable fenced claims, persisted retries, conditional tenant retries, cursor pages and publisher delivery. | Database writes and event emission must succeed or recover together. |
| <span data-catalog-surface="package-matrix" data-catalog-package="inbox" data-version="0.2.0" data-status="Preview"><a href="/packages/inbox/"><code>@nestarc/inbox</code></a></span> | Preview | `0.2.0` | Durable webhook and broker receipts, retained-identity deduplication, transactional processing, fenced workers, retries, and scoped recovery. | Incoming event redeliveries must not repeat committed database work. |
| <span data-catalog-surface="package-matrix" data-catalog-package="jobs" data-version="0.4.2" data-status="Preview"><a href="/packages/jobs/"><code>@nestarc/jobs</code></a></span> | Preview | `0.4.2` | Typed jobs, bounded local concurrency, BullMQ roles, Redis identities, portable JSON, explicit shutdown errors, retention, and outbox publishing. | You need shared job handlers across local tests and Redis-backed production workers. |
| <span data-catalog-surface="package-matrix" data-catalog-package="webhook" data-version="0.13.3" data-status="Supported"><a href="/packages/webhook/"><code>@nestarc/webhook</code></a></span> | Supported | `0.13.3` | Idempotent HMAC-signed delivery, retry/replay operations, worker observability, and data retention. | Your app sends events to customer endpoints. |

### Privacy and compliance

| Package | Status | Version | Solves | Start here |
| --- | --- | --- | --- | --- |
| <span data-catalog-surface="package-matrix" data-catalog-package="data-subject" data-version="0.3.0" data-status="Preview"><a href="/packages/data-subject/"><code>@nestarc/data-subject</code></a></span> | Preview | `0.3.0` | Allowlisted export, verified erasure, retention, signed previews, and durable completion recovery. | Privacy requests touch invoices, audit logs, tax records, and tenant data. |

### Knowledge retrieval

| Package | Status | Version | Solves | Start here |
| --- | --- | --- | --- | --- |
| <span data-catalog-surface="package-matrix" data-catalog-package="rag" data-version="0.1.1" data-status="Preview"><a href="/packages/rag/"><code>@nestarc/rag</code></a></span> | Preview | `0.1.1` | Versioned document indexing and tenant-scoped retrieval with citations to the original passages. | Your search or RAG application needs to cite documents the current user can read. |
<!-- package-matrix:end -->

## Tooling

<ToolCatalogTable view="packages" />

## Install pattern

Each package can be installed by name:

```bash
npm install @nestarc/tenancy
```

Replace `tenancy` with the package you want to adopt. Package-specific peer dependencies and setup steps are listed in each package's Installation page.
