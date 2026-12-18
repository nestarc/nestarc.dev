---
title: "Human approval and recovery for NestJS actions"
description: "Store a role-change proposal in PostgreSQL, recheck delegated permissions before committing, and inspect the original receipt after a timeout."
---

# Approve a role change and recover its result

A ticket asks to change `member-1` from `member` to `admin`. The agent can propose the change. The human sees the tenant, member, current role and new role. The worker can apply only the reviewed plan while the grant, approval and member revision are still valid.

## Prepare PostgreSQL

After [installing Actions](./installation), install the driver in the host and locate the migration.

```sh
npm install pg
node -p "require.resolve('@nestarc/actions/sql/001-actions.sql')"
```

Apply [001-actions.sql](https://github.com/nestarc/actions/blob/v0.1.0-alpha.0/sql/001-actions.sql) once as the migration owner in a dedicated schema on the application's trusted `search_path`. The optional `002-expiry-index.sql` adds an index. Its `002-expiry-index.down.sql` reverses that change and preserves the ledger.

Give the runtime role schema usage, the necessary business privileges and these ledger grants. Replace `actions_app` with your runtime role. Keep ownership, superuser and `BYPASSRLS` privileges separate.

```sql
GRANT SELECT, INSERT ON nestarc_actions, nestarc_action_events TO actions_app;
GRANT UPDATE (state, approver_id, result, expires_at_ms) ON nestarc_actions TO actions_app;
```

Both ledger tables enforce row-level security using the transaction-local `nestarc.tenant_id`. Scope business rows independently. Restrict SQL to trusted handlers and parameterize tenant and member IDs.

## Bind the handler and policy

Import the following dynamic module into your Nest application. The host supplies a `pg.Pool`, a [RoleChange handler](https://github.com/nestarc/actions/blob/v0.1.0-alpha.0/examples/role-change.cjs) and an [ActionPolicy](/api/actions/#api-actionpolicy) named `authorize`.

```ts
import { ActionsModule } from '@nestarc/actions'
import { PostgresActionStore } from '@nestarc/actions/postgres'

const memberActions = ActionsModule.register({
  actions: [RoleChange],
  store: new PostgresActionStore(pool),
  authorize,
  ttlMs: 300_000,
})
```

**Handler.** Register `members.changeRole` with `mode: 'write'`. Accept only `memberId` and a permitted `role`. Implement both methods on the [WriteAction](/api/actions/#api-writeaction) class.

- `preview({ actor, input }, tx)` reads the tenant's member and returns `{ version, summary }`. Include the resource revision in `version` and show the target and before/after roles in `summary`. Preview can run repeatedly, including in read-only transactions. Keep it free of mutations.
- `execute(context, tx)` checks the reviewed revision under a lock or through a conditional update. Verify exactly one intended row changed and return a small JSON receipt. Await every query on `tx`. Throw on failure and let the store own commit, rollback and connection release.

**Policy.** For each phase, verify the current grant, tenant, principal, agent, action and target. Check the human's authority at review, decision and execution. Require `inspect` separately, including when a proposal returns a receipt. Deny with `false`. On success return `{ allowed: true, version }` with a stable revision of the applicable grant and policy. Change it on revocation, reissue or changes to handler semantics. Lock relevant authorization rows through commit when revocation can race execution.

The default lifetime is five minutes. A policy can shorten it with `expiresAt` in Unix milliseconds. The store derives expiry for pending and approved rows using the database clock.

## Separate the callers

These snippets belong in separate requests. Inject `ActionsService` as `actions`. Resolve `actor` from verified `tenantId`, `principalId`, `agentId` and `grantId`. Bind a stable business key to this ticket on the server.

**1. Agent-facing proposal.** Return the action ID and permitted status fields to the caller. Keep the key across retries.

```ts
const proposal = await actions.propose(actor, 'members.changeRole', 'ticket-1', {
  memberId: 'member-1',
  role: 'admin',
})
```

**2. Human review.** Authenticate the reviewer independently. Resolve `reviewer` as `{ tenantId, approverId }` and display the stored summary and deadline.

```ts
const review = await actions.review(reviewer, actionId)
```

**3. Explicit decision.** Only the human endpoint handling the reviewer's confirmed approval calls the following method. An eligible reviewer can also `'reject'` a pending proposal or `'revoke'` before execution. Keep this endpoint inaccessible to the agent.

```ts
await actions.decide(reviewer, actionId, 'approve')
```

**4. Trusted worker.** Resolve the original delegation again. Supply only the verified actor and the stored ID. Actions locks the row, revalidates the plan and checks the deadline before recording the result.

```ts
const receipt = await actions.execute(actor, actionId)
```

The mutation, ledger transition and any audit or Outbox writes made on the same transaction commit together. An authorized repeat for an executed action returns the stored receipt. Separate database clients and network calls fall outside this guarantee. To use an existing Prisma transaction, follow the [transaction binding example](https://github.com/nestarc/actions/blob/v0.1.0-alpha.0/examples/prisma/README.md).

## Recover a lost response

If the proposal response was lost, repeat `propose` with the same actor, tenant, action name, business key and normalized input. Within a tenant and action name, that key identifies one intent even after expiry. A different actor or payload cannot reuse it.

If the ID is known, use `describeActionFailure(actionId, error)` to return safe guidance. For `OUTCOME_UNKNOWN` or `CHECK_STATUS`, inspect the original receipt before deciding whether any work remains.

```ts
const status = await actions.get(actor, actionId)
```

| `state` | `next` | Host response |
|---|---|---|
| `pending` | `review` | Show the stored summary to an authorized reviewer. |
| `approved` | `execute` | Let the trusted worker recheck the grant and plan. |
| `executed` | `inspect_result` | Use `result`. Reconcile external delivery separately. |
| `rejected` or `revoked` | `stop` | Honor the decision. |
| `expired` | `new_proposal` | Obtain fresh intent, a new key and a new approval. |

`next` is guidance. Each call still needs authorization. Stop on `UNAVAILABLE`. A `STALE_PLAN` also requires a fresh review. Avoid automatic retries after ambiguous failures. Minimize stored input and results because expiry leaves the history and business key in place. Deleting a key also removes its duplicate protection.

## Retry one failed delivery

An approved retry should cover only the failed attempt the reviewer inspected. In [Outbox 0.5.0](/packages/outbox/retry-backoff#conditional-tenant-retry), enable `enable-failure-tokens.sql` first. Keep the failure token on the server. Use the tenant scope's `getFailure(tx, eventId)` and `retryIfUnchanged(tx, eventId, failureToken)` on the caller's transaction. If the attempt changed, tracking is absent or the receiver outcome is unclear, stop and investigate.

The [Outbox example](https://github.com/nestarc/actions/blob/v0.1.0-alpha.0/examples/outbox-retry.cjs) requires evidence of receiver rollback and downstream deduplication. A queued event or `SENT` alone cannot confirm receipt. Keep delegated retries disabled on Outbox 0.4.x.

## Verify the workflow

In a checkout of the [alpha tag](https://github.com/nestarc/actions/tree/v0.1.0-alpha.0) with Node.js 24.23.0, npm 11 and Docker available, run the PostgreSQL tests against a disposable container.

```sh
npm ci --strict-peer-deps --ignore-scripts
npm run test:postgres
```

Check that two tenants sharing a member ID remain isolated, concurrent executions return one receipt, and a failed ledger event rolls back the role change. For dependency combinations and worker recovery, see the [consumer tests](https://github.com/nestarc/actions/blob/v0.1.0-alpha.0/test/consumers/README.md).
