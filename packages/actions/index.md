---
title: "Delegated actions and human approval for NestJS"
description: "Let an agent propose a role change, require human approval, and recover the result from a PostgreSQL receipt after a lost response."
---

<script setup>
import PackageVersion from '../../.vitepress/theme/components/PackageVersion.vue'
</script>

# Delegated actions for NestJS

A support agent needs to promote a member to admin. Who granted it access? Which tenant and member will change? If the worker loses its connection after committing the change, how can the agent tell what happened?

`@nestarc/actions` gives each proposed write an `actionId`. A person reviews the proposed change, a trusted worker executes it, and the application can look up the result by ID. The application authenticates each caller, checks permissions and implements the business operation.

**Preview** · <PackageVersion slug="actions" /> · [npm](https://www.npmjs.com/package/@nestarc/actions/v/0.1.0-alpha.0) · [Tagged source](https://github.com/nestarc/actions/tree/v0.1.0-alpha.0) · [한국어](/ko/packages/actions/)

This is an alpha release. Pin the version while evaluating it in a NestJS 11 or 12 application.

```sh
npm install --strict-peer-deps --save-exact @nestarc/actions@0.1.0-alpha.0
```

## Choose the first operation

| Goal | What to implement | What to verify |
|---|---|---|
| Check a report's status | [Register a read handler](./installation) and restrict it to a specific report. | An unauthorized report ID fails before the handler runs. No database or model key is needed. |
| Promote a tenant member | [Propose a write](./approval) with a stable business key and a PostgreSQL store. | The member keeps their role until approval and execution. A changed plan needs fresh approval. |
| Recover a lost response | [Inspect the receipt](./approval#recover-a-lost-response) with the original delegation. | The committed result is available without reapplying the role change. |

Publish only the tools the agent needs. In the [NestJS 12 AI and MCP example](https://github.com/nestarc/actions/blob/v0.1.0-alpha.0/examples/nest12/README.md), a fake model can propose a change and check its status. A separate authenticated human decides, and a trusted worker executes. Keep credentials, grant IDs, approval and execution outside model input.

## How the packages fit together

The core can run independently. The [published-package checks](https://github.com/nestarc/actions/blob/v0.1.0-alpha.0/test/consumers/README.md#verify-published-packages) cover the following versions on NestJS 11 and 12.

| Package | Responsibility in a delegated write |
|---|---|
| [Tenancy 0.16.7](/packages/tenancy/) | Establish the verified tenant for each request and background job. Scope business queries as well as the action ledger. |
| [Idempotency 1.1.0](/packages/idempotency/) | Deduplicate HTTP requests after authorization. Keep the intent's business key durable across cache loss. |
| [Audit Log 0.9.1](/packages/audit-log/) | Record the domain change and accountable identities in the same transaction as the write. |
| [Outbox 0.5.0](/packages/outbox/) | Stage external delivery at commit. A conditional retry can target the specific failed attempt a person reviewed. |

The [NestJS 11 Prisma example](https://github.com/nestarc/actions/blob/v0.1.0-alpha.0/examples/prisma/README.md) binds the ledger, business update, audit and Outbox to one transaction. A receipt confirms that transaction. Check the receiver separately for effects outside PostgreSQL.

[API overview](/api/actions/modules) · [Core API](/api/actions/) · [PostgreSQL adapter](/api/actions/postgres)
