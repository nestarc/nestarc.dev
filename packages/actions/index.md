---
title: "Human Approval for AI Agent Actions in NestJS"
pageClass: actions-guide
description: "Try @nestarc/actions in NestJS. Let an AI agent propose a role change, require human approval and block old approvals when a reviewer regains access."
---

<script setup>
import ApprovalExample from '../../.vitepress/theme/components/ApprovalExample.vue'
import PackageVersion from '../../.vitepress/theme/components/PackageVersion.vue'
</script>

# Human approval for AI agents in NestJS

With `@nestarc/actions`, an agent proposes a role change, a person approves it and a trusted worker rechecks permissions before granting admin access. Look up the result by `actionId` if the response gets lost.

**Preview** · <PackageVersion slug="actions" /> · [npm](https://www.npmjs.com/package/@nestarc/actions/v/0.2.0) · [GitHub](https://github.com/nestarc/actions/tree/v0.2.0) · [한국어](/ko/packages/actions/)

**[Try a read without a DB](./installation)** · [Run the role change exercise](/guide/actions-role-change) · [Approve a write](./approval)

```sh
npm install --strict-peer-deps --save-exact @nestarc/actions@0.2.0
```

## Is the approval still valid? {#approval-example}

The reviewer approved the promotion under permission `p1`. With the optional `bindApproval` check enabled, see what happens if that permission changes before execution. All other checks pass in this example.

<ApprovalExample />

[Try the PostgreSQL test](/blog/nestjs-ai-agent-human-approval#run-the-test) or [enable approval bindings](./approval#approval-binding). Existing 0.1.0 policies can keep their ledger without migrating. The binding check requires migration 003 and a policy change.

## Choose the first operation

| Goal | What to implement | What to verify |
|---|---|---|
| Check a report's status | [Register a read handler](./installation) and restrict it to a specific report. | An unauthorized report ID fails before the handler runs. No database or model key is needed. |
| Promote a tenant member | [Propose a write](./approval) with a stable business key and a PostgreSQL store. | The member keeps their role until approval and execution. A changed plan needs fresh approval. |
| Recover a lost response | [Inspect the receipt](./approval#recover-a-lost-response) with the original delegation. | The committed result is available without reapplying the role change. |

Publish only the tools the agent needs. In the [NestJS 12 AI and MCP example](https://github.com/nestarc/actions/blob/v0.2.0/examples/nest12/README.md), a fake model can propose a change and check its status. A separate authenticated human decides, and a trusted worker executes. Keep credentials, grant IDs, approval and execution outside model input.

## How the packages fit together

The core can run independently. The [published-package checks](https://github.com/nestarc/actions/blob/v0.2.0/test/consumers/README.md#verify-published-packages) cover the following versions on NestJS 11 and 12.

| Package | Responsibility in a delegated write |
|---|---|
| [Tenancy 0.16.7](/packages/tenancy/) | Establish the verified tenant for each request and background job. Scope business queries as well as the action ledger. |
| [Idempotency 1.1.0](/packages/idempotency/) | Deduplicate HTTP requests after authorization. Keep the intent's business key durable across cache loss. |
| [Audit Log 0.9.1](/packages/audit-log/) | Record the domain change and accountable identities in the same transaction as the write. |
| [Outbox 0.5.0](/packages/outbox/) | Stage external delivery at commit. A conditional retry can target the specific failed attempt a person reviewed. |

For a new integration with [Tenancy 0.17.0](/packages/tenancy/), bind the authorized tenant to the worker’s existing Prisma transaction with `tenancyTransactionCallback()`. Keep every business query on the supplied `tx`. The [transaction migration guide](/packages/tenancy/migration#upgrade-to-0-17-0) explains how to replace automatic detection.

When an HTTP handler executes an action within the same request, [Idempotency 1.2.0](/packages/idempotency/) can [guard writes on the active PostgreSQL transaction](/packages/idempotency/storage#guard-postgresql-writes) with `withLeaseInTransaction()`. The handle expires when the handler ends. A later approval worker must use the durable action ID and business key.

The [NestJS 11 Prisma example](https://github.com/nestarc/actions/blob/v0.2.0/examples/prisma/README.md) binds the ledger, business update, audit and Outbox to one transaction. A receipt confirms that transaction. Check the receiver separately for effects outside PostgreSQL.

[API overview](/api/actions/modules) · [Core API](/api/actions/) · [PostgreSQL adapter](/api/actions/postgres)
