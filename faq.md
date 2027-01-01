---
title: "FAQ for Nestarc Actions and NestJS SaaS packages"
pageClass: actions-guide
description: "Decide when to use @nestarc/actions, handle approvals and lost responses, and check NestJS and Prisma compatibility for Nestarc SaaS packages."
---

# Nestarc FAQ {#nestarc-nestjs-packages-faq-and-compatibility}

[Approvals and recovery](#nestarc-actions) · [Package compatibility](#general) · [SaaS quickstart](/getting-started#saas-api)

## Choosing Nestarc Actions {#choosing-actions}

### When should I use `@nestarc/actions`?

Use [Actions](/packages/actions/) when an AI agent can request a change that needs human approval. For example, a reviewer approves promoting a member to admin. If the member's role changes before the worker runs, the worker detects the stale plan and stops. A new proposal needs fresh approval.

For tenant isolation, request deduplication or event delivery alone, [choose the SaaS package you need](/packages/). Each works independently of Actions.

### Can I keep my agent framework or MCP server?

Yes. The [NestJS 12 example](https://github.com/nestarc/actions/blob/v0.2.0/examples/nest12/README.md) exposes proposal and status tools to an agent. Your NestJS backend handles authorization, approval and execution. The model only supplies allowed inputs such as the member ID and requested role.

### What does my application need to enforce?

Verify identities and tenant membership on the server. Issue a stable business key for each intended change. In [your handler and policy](/packages/actions/approval#bind-the-handler-and-policy), check the current delegation and permissions for the target, include its version in the preview and guard the write against concurrent changes using the supplied transaction.

### What does Preview mean for production use?

Actions 0.2.0 is published as **Preview**. Its API and operating requirements may change. Before rollout, [test the workflow](/packages/actions/approval#verify-the-workflow) with your own policies and database. Cover revoked permissions, changed targets, concurrent execution and lost responses.

## @nestarc/actions

### Can an agent approve its own change?

The [Actions 0.2.0 example](/packages/actions/) prevents this by authenticating the human reviewer separately and rejecting self-approval. Keep approval and execution endpoints out of the agent’s tools. A trusted worker rechecks the grant, policy, reviewer and preview before executing. [Approval flow](/packages/actions/approval)

### Does a reviewer getting access back restore their old approvals?

The example blocks execution with `FORBIDDEN` while permission is missing. If you enable [approval bindings](/packages/actions/approval#approval-binding) and issue a fresh `issuanceId` when you restore permission, the old approval now fails with `STALE_PLAN`. Confirm the intent, issue a new business key and ask for approval again. [Run the permission test](/blog/nestjs-ai-agent-human-approval#run-the-test)

### Do I need migration 003 to upgrade Actions?

Existing 0.1.0 policies can continue using 001 alone. Apply `003-approval-bindings.sql` if you use `bindApproval`, including the 0.2.0 role-change and Prisma examples. Enable it in both the approval and execution paths.

### Do I need a model provider or database?

You can [run the first read](/packages/actions/installation) without a model API key or database. For durable writes, supply a PostgreSQL pool and apply `001-actions.sql`. Prisma is optional.

### What does an execution receipt prove?

The worker commits the role change and its receipt in one PostgreSQL transaction when the handler writes through the supplied `tx`. The receipt confirms that database change. For an email or webhook, check the receiver’s records separately. A database rollback cannot undo an external call.

### The response was lost. Should I repeat the request?

- **Proposal** — Repeat it with the same verified actor, tenant, action name, business key and normalized input.
- **Execution** — Call `get(actor, actionId)` to [check the status](/packages/actions/approval#recover-a-lost-response). If it is `executed`, use the stored result. Stop on `rejected` or `revoked`. For `expired`, confirm the intent and request approval with a new key.
- **HTTP retry** — [Idempotency 1.2.0](/packages/idempotency/) can replay a stored response. Authorize every replay and scope the key to the verified tenant, principal and agent. Keep the same durable business key even if the HTTP key changes.

### How do I retry only the failure a reviewer approved?

Enable failure tokens in [Outbox 0.5.0](/packages/outbox/installation). Keep the tenant-scoped `getFailure()` snapshot on the server. Verify that the receiver rolled back the attempt and deduplicates retries. Call `retryIfUnchanged()` in the same transaction that consumes the approval and records the execution receipt. Stop on a missing token or conflict. A later failure needs a new review. [Retry an approved failure](/guide/retry-failed-outbox-events#approved-retry)

---

## General

### Do nestarc packages depend on each other?

Each package works on its own. When combining them, check the optional peer ranges.

- The [Jobs 0.4.2 bridge](/packages/jobs/outbox-bridge) accepts Outbox `^0.2.1 || ^0.3.0 || ^0.4.0`. Its shutdown example uses **0.4.1**. Keep that pairing separate from the **0.5.0** conditional retry example.
- The [soft-delete lifecycle recipe](/guide/prisma-extension-chaining) pins tenancy **0.18.0**, audit-log **0.9.1** and soft-delete **0.7.7**. Together they require Node.js `^22.23.4 || ^24.22.1`, NestJS 10/11 and Prisma 6/7.
- Inbox 0.2.0 still requires Tenancy `^0.16.2` when both packages are installed. [Check optional integrations](/packages/tenancy/migration#check-optional-integrations) before changing Tenancy. The [unreleased Inbox 0.2.2 candidate](/packages/inbox/operations#tenancy-018) supports Tenancy 0.18.0.

### Which NestJS versions are supported?

| Package | NestJS versions |
| --- | --- |
| [Actions](/packages/actions/) 0.2.0 | `^11.2.8` or `^12.0.1` |
| [Tenancy](/packages/tenancy/) 0.18.0 and [Audit Log](/packages/audit-log/) 0.9.1 | 10, 11 or `^12.0.1` |
| [Soft-delete](/packages/soft-delete/) 0.7.7 | 10 or 11 |
| [Pagination](/packages/pagination/) 0.4.0 | 10, 11 or `^12.0.1` |
| [Idempotency](/packages/idempotency/) 1.2.0 | 10, 11 or `^12.7.2` |
| [Outbox](/packages/outbox/) 0.5.0 | 10, 11 or 12 |
| [Inbox](/packages/inbox/) 0.2.0 | `^11.2.8` |
| Jobs and Webhook | 10 or 11 |

For NestJS 12, use TypeScript NodeNext and matching framework adapters. API Keys 0.4 and RBAC 0.2.2 also accept NestJS 12.

RAG 0.1.1 requires NestJS 11 and Node.js `^24.22.3 || >=26.13.1`. It uses the `pg` driver and PostgreSQL with pgvector. [RAG installation](/packages/rag/installation)

### Which Prisma versions are supported?

- **Prisma 5, 6 or 7** — Soft-delete, Audit Log, Pagination, API Keys, RBAC, Outbox and Webhook.
- **Prisma 6 or 7** — Tenancy.
- **Prisma 7** — Feature Flag 0.6 and Inbox 0.2.0. Inbox requires `^7.10.1`.
- **Prisma 5 or 7** — Data Subject 0.3.0 declares the optional peer range `^5.0.0 || ^7.10.0`.

Actions has no Prisma peer dependency. See the [compatibility matrix](/guide/prisma-7#compatibility-matrix) for tested combinations.

### Which licenses apply?

The SaaS backend packages and this documentation site use MIT. The Labs tool `@nestarc/mcp-guard` 0.2.0 uses Apache-2.0. Check the `license` field and bundled `LICENSE` in the version you install. The website footer describes the site's license.

### Do you support both Express and Fastify?

`@nestarc/safe-response` supports both Express and Fastify out of the box. For tenancy, core interfaces accept structural HTTP objects, but authentication, cookies, path extraction, and response handling need adapter-specific setup. See [HTTP adapter prerequisites](/packages/tenancy/installation#http-adapter-prerequisites).

---

## @nestarc/tenancy

### RLS does not seem to be working

Most common causes:

1. **Connected as superuser** — PostgreSQL superusers bypass RLS. Create a dedicated `app_user` role instead.
2. **Missing FORCE ROW LEVEL SECURITY** — Without it, table owners also bypass RLS. Run `ALTER TABLE ... FORCE ROW LEVEL SECURITY`.
3. **Missing tenant_id column** — The table must have a `tenant_id` column, and the `current_setting` key in the RLS policy must match the extension configuration.

Run `npx @nestarc/tenancy check` to compare your Prisma schema with the reviewed `tenancy-setup.sql`. After applying the SQL, use `doctor --active` with the runtime role and two tenant IDs that each have rows to verify live visibility. [CLI commands and required flags](/packages/tenancy/cli)

### set_config does not work inside interactive transactions

The Prisma extension sets the tenant for each ordinary model query in its own batch transaction. An interactive transaction needs the tenant set on its own connection. Tenancy 0.17.0 removed automatic detection. If you enabled `interactiveTransactionSupport`, [migrate the calls on 0.16.7](/packages/tenancy/migration#upgrade-to-0-17-0) before deleting the option. Passing `true` now throws when creating the extension.

Choose the helper that matches the transaction owner:

- To start a new transaction, call `tenancyTransaction(basePrisma, tenancyService, callback)` on the raw client.
- If your application opens the transaction, use `basePrisma.$transaction(tenancyTransactionCallback(tenancyService, callback))`.
- For an audit-owned transaction, pass `tenancyTransactionCallback(tenancyService, callback)` directly to `withAuditTransaction()`. Build the audited client from the base client and keep the per-query tenancy extension on a separate client. Use the supplied transaction client for model operations.

If the owner wraps the transaction client, return Prisma’s numeric row count from `$executeRaw`. A count of `1` runs the callback. A count of `0` means the transaction is already bound to another tenant. Since 0.16.6, any other value, including `undefined` or the string `"1"`, raises `Invalid tenant binding row count`. A database error propagates to the owner.

See [Installation](/packages/tenancy/installation#interactive-transactions) for details.

### How do I exempt shared models from tenancy extension behavior?

Use the `sharedModels` option:

```typescript
createPrismaTenancyExtension(tenancyService, {
  sharedModels: ['Country', 'Currency'],
})
```

Queries on shared models skip extension context checks, `set_config`, and `autoInjectTenantId`. They do not disable database RLS; configure shared-table database policies deliberately.

### How do I query without a tenant context?

Use `withoutTenant()` to clear context and skip extension checks within a callback. Database RLS still applies: the current tenant policies deny reads without context and reject inserts. Cross-tenant administration requires a separate, tightly authorized connection with deliberate database permissions and auditing. Setting a custom bypass flag alone does not satisfy the restrictive non-empty-context guard.

---

## @nestarc/safe-response

### How do I disable response wrapping for a specific route?

Use the `@RawResponse()` decorator:

```typescript
@Get('health')
@RawResponse()
healthCheck() {
  return { status: 'ok' };
}
```

Useful for file downloads, SSE, and health checks.

### Is it compatible with class-transformer's @Exclude()?

Yes. Safe-response 0.16.0 covers both module import orders with `ClassSerializerInterceptor` on Express and Fastify. Verify that your application's serializer removes sensitive fields before responses are sent. When using idempotency 1.0 as well, register its interceptor before response transformers so it captures the final serialized response for replay.

---

## @nestarc/soft-delete

### Unique constraint conflicts after soft-delete

A normal unique constraint still includes soft-deleted rows, while `@@unique([email, deletedAt])` can allow duplicate active values on databases that treat `NULL` values as distinct. Use a PostgreSQL/SQLite partial unique index or a MySQL generated-column index instead. See [Active-Row Unique Constraints](/packages/soft-delete/cascade#active-row-unique-constraints).

### What is the maximum cascade depth?

Default is 3. Adjust with the `maxCascadeDepth` option.

---

## @nestarc/feature-flag

### What is the flag evaluation priority?

Flags are evaluated through a four-layer cascade. The first matching layer wins:

1. Archived (always false)
2. Best matching attribute override
3. Percentage rollout
4. Global default

### How does percentage rollout work?

It hashes `flagKey + targetingKey` with murmurhash3 and takes the result modulo 100. In feature-flag 0.6, an explicit targeting key takes priority; otherwise the chosen `bucketBy` comes from invocation options, the module registry, or flag metadata, followed by the legacy user/tenant fallback. Typed clients forward their registry settings, and bulk evaluation uses the module registry. Review existing cohorts when upgrading from 0.5; see the [rollout guide](/guide/feature-flags-rollout#how-bucketing-works).

---

## @nestarc/audit-log

### Can I modify or delete audit_logs records?

The generated row triggers block normal `UPDATE` and `DELETE` operations, but they are not a privilege boundary: PostgreSQL `TRUNCATE` does not run row triggers, and a table owner or superuser can alter or bypass them. Use separate runtime and maintenance identities, keep table ownership out of the application role, and revoke `UPDATE`, `DELETE`, and `TRUNCATE` from that runtime role.

### What is the difference between automatic tracking and manual logging?

- **Automatic tracking**: The Prisma extension detects supported CUD operations and records before/after diffs. On PostgreSQL, `atomic-required` plus `withAuditTransaction()` is the Supported authoritative contract. Explicit `best-effort` remains non-atomic and can leave orphan success rows or stale transaction-local diffs after rollback
- **Manual logging**: `AuditService.log()` records business events (e.g., "invoice.approved") explicitly on PostgreSQL or SQL Server. In 0.8.0, `withManualTransaction()` binds a writer to the business transaction and prevents commit after caught audit failures

Both write to the same `audit_logs` table.

Start with [one manual business event or one tracked model](/packages/audit-log/adoption),
or [run the complete example](/packages/audit-log/quickstart) to verify the first record.

### What changed in audit-log 0.9?

- **0.9.1** fixes `excludeRoutes` types for NestJS 12 with strict NodeNext. PostgreSQL queries and scans preserve UTC ranges and timestamps across session time zones. [Run the example](/packages/audit-log/quickstart)
- **0.9.0** introduced [atomic PostgreSQL Outbox delivery](/packages/audit-log/atomic-outbox). Use the managed manual writer or `atomic-required` tracking. A failed enqueue prevents commit even if caught. Consumers deduplicate by tenant and audit ID.

SQL Server delivery and historical backfill remain unsupported. For audited deletes and restores, soft-delete 0.7.7 accepts audit-log `^0.9.1`. Version 0.9.0 falls outside that range.

### What changed in audit-log 0.8?

Version 0.8.0 adds `withManualTransaction()`, opt-in `strictManualValidation`, a final-redacted-metadata UTF-8 budget through `maxMetadataBytes`, structured `AuditInputError` diagnostics, `onAuditOperation` observers, and `getCapabilities()`. Existing `log(input, tx)` remains available for caller-owned transactions; those callers must still propagate audit failures. See [Manual Logging](/packages/audit-log/manual-logging).

SQL Server now supports tenant-scoped `query()` and `getById()`, optional additive read indexes, and read-only schema inspection. Automatic tracking, scan/export, retention, partitioning, GIN indexes, and rule enforcement remain PostgreSQL-only. See [SQL Server](/packages/audit-log/sql-server).

The required Node.js runtime is `^22.23.4 || ^24.22.1`, introduced in 0.7.1. Upgrade the deployed runtime as well as the npm dependency. Soft-delete 0.7.6 added support for audit-log 0.8.0 and verified the PostgreSQL lifecycle with Tenancy 0.16.4. Soft-delete 0.7.7 retains that combination for [staged upgrades](/guide/prisma-extension-chaining#interactive-transactions-with-tenancy). Read the [migration guide](/packages/audit-log/migration).

### What changed in audit-log 0.7?

`defineAuditConfig()` shares masking, actor/tenant policy and storage options across manual and
automatic logging. Opt-in `actorRequired: true` rejects atomic tracked writes and explicit manual
logs without an identifiable actor; best-effort preserves the business write and omits its audit
row. The default remains false. In atomic mode, tracked `createManyAndReturn` and
`updateManyAndReturn` now fail before mutation, including when their errors are caught inside
the helper. Read the [migration guide](/packages/audit-log/migration) before upgrading.

### What changed for audit-log 0.5?

Audit-log 0.5 requires Node.js `^22.13.0 || ^24.0.0`, adds NestJS 12.0.1+ support, and removes
`experimentalTxAudit`. Version 0.4.1 is the last release that accepts the removed option. Migrate
authoritative automatic tracking to `consistency: 'atomic-required'` plus
`withAuditTransaction()`, or remove the key and keep explicit `best-effort` when non-atomic behavior
is intentional. TypeScript rejects the old property; JavaScript or `any` objects that still own it,
including `experimentalTxAudit: false`, fail fast during the 0.5.x migration window.

### Can soft-delete lifecycle changes be audited atomically?

Yes. Use tenancy **0.18.0**, audit-log **0.9.1** and soft-delete **0.7.7**. Extend the base client with audit-log first and soft-delete second. Use `consistency: 'atomic-required'` for audit-log and `auditLifecycle: 'atomic-required'` for soft-delete. Pass the dedicated client to `SoftDeleteModule`, align tracked models, mappings and batch caps, and keep ordinary per-query tenancy on a separate client.

Pass `tenancyTransactionCallback(tenancyService, callback)` directly to `withAuditTransaction()` inside an authorized tenant context. The deletion or restore and its audit record then commit or roll back together. See the [complete lifecycle configuration](/guide/prisma-extension-chaining).

---

## @nestarc/inbox

### How do I stop NestJS from processing an order twice when a webhook is retried?

Pass the sender's original event ID to `InboxService.accept()` as `messageId` and keep the scope, source, and consumer the same on redelivery. Write the order through the handler's `context.tx` so that the order change and receipt completion commit together. While the receipt is retained, a retry of the same event cannot repeat that committed change. If the sender issues two different event IDs for the same order operation, enforce a business key for that operation as well. [See the test that sends one event twice and checks for one order row.](/blog/nestjs-inbox-duplicate-webhooks#_5-verify-two-deliveries-produce-one-database-effect)

### Does upgrading from 0.1.0 to 0.2.0 require a migration?

No. SQL schema v2 and the runtime processing contracts are unchanged. Version 0.2.0 adds application-testing helpers and operational recovery validation. Fresh installations still apply the packaged creation SQL; local schema v1 installations still need the [v1-to-v2 migration](/packages/inbox/installation#upgrade-a-local-schema-v1-installation).

### How do I test an Inbox handler?

Use `drainInbox()` from `@nestarc/inbox/testing` with the real service and a scoped admin view, or `waitForInboxRecord()` to observe an existing worker. Assert application database effects as well as receipt completion. Requested IDs restrict assertions, not the worker's claims; use an isolated test database or dedicated consumers. The [testing guide](/packages/inbox/testing) covers real timers, retry waits, diagnostics, and teardown after a timeout.

### How is Inbox different from idempotency, Outbox, and Jobs?

[Inbox](/packages/inbox/) handles incoming events: it stores a durable receipt and commits database effects with processing completion. [Idempotency](/packages/idempotency/) coordinates HTTP request handling and response replay; [Outbox](/packages/outbox/) records outgoing events with business writes; [Jobs](/packages/jobs/) schedules and executes background work. Their identities and retention windows protect different boundaries.

### Does accepting a message mean it has been processed exactly once?

No. `accept()` means the receipt was stored; both `accepted` and `duplicate` allow transport acknowledgment. Handlers can run again after a failure, but their writes through `context.tx` and inbox completion commit or roll back together. The guarantee lasts while the message identity is retained. External HTTP calls, email, and another database need their own idempotency or outbox contract, and Inbox does not guarantee ordering. Read [Processing](/packages/inbox/processing) and [Operations](/packages/inbox/operations) before choosing retention or replay policies.

---

## @nestarc/idempotency

### Does a processing lease prevent every duplicate write?

No. With Idempotency 1.2.0, [PostgreSQL can check the lease](/packages/idempotency/storage#guard-postgresql-writes) before and after your transaction callback. If ownership is lost, guarded changes roll back and the handler receives `IdempotencyLeaseLostError` (HTTP 409). A business commit can still succeed before the HTTP response is stored. Keep a unique business command ID and its receipt in the same transaction as the write. Check that receipt before retrying an uncertain outcome.

### Do I need a new request table for 1.2.0?

No. The [upgrade from 1.1](/packages/idempotency/migration#upgrade-to-1-2-0) preserves the storage schema. The lease helpers are optional and specific to `PostgresStorage`. Memory and Redis retain their existing replay behavior.

## @nestarc/pagination

### Can I paginate an extended Prisma client?

Yes. Pagination 0.4.0 accepts model delegates from `prisma.$extends(...)` in both `paginate()` and `PaginateService`. In a [custom count](/packages/pagination/installation#upgrading-to-0-4-0), use `delegate.count({ where })` to return the filtered total. The callback's delegate requires `where` and excludes `select`. For a field-level count, query your typed Prisma client directly and return one number.

### Should I use cursor or offset pagination?

- **Offset**: Page numbers, total count display, admin dashboards
- **Cursor**: Infinite scroll, large datasets, real-time data with consistent results

Cursor mode activates automatically when `after`/`before` parameters are present.

### What happens when a disallowed filter column is used?

When `filterableColumns` is configured, a disallowed column or operator throws `InvalidFilterColumnError` (400). If the option is omitted, request filters are ignored. Configure an explicit allowlist (including `{}` to reject every requested filter), and keep authorization and tenant predicates in the server-controlled `where` option.
