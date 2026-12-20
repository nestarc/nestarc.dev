---
title: "NestJS Actions Lab: Approve a Role Change and Recover the Result"
description: "Run @nestarc/actions 0.2.0 with PostgreSQL. Approve a promotion, lose the worker’s response and use the original action ID to verify that the role changed once."
pageClass: actions-guide
---

<script setup>
import RoleChangeLab from '../.vitepress/theme/components/RoleChangeLab.vue'
</script>

# Did the role change go through? {#try-it}

A reviewer approved making `member-1` an admin. The worker went silent. Follow the ticket with [`@nestarc/actions`](/packages/actions/) **0.2.0 · Preview** to find out what happened.

Leave the permission unchanged first, then reset and try the other two options. [Run the PostgreSQL test](#run-the-test)

<RoleChangeLab />

## 1. Check the read permission {#first-read}

Use Git, Node.js 24.23.0 and npm 11. This first step needs no database, NestJS app or model API key. If you finished [Getting Started](/getting-started#agent-actions), reuse your `actions` directory.

```sh
git clone --depth 1 --branch v0.2.0 https://github.com/nestarc/actions.git
cd actions
npm ci --strict-peer-deps --ignore-scripts
npm run example
```

Expect `{ reportId: 'report-1', status: 'ready' }`. In [examples/read.cjs](https://github.com/nestarc/actions/blob/v0.2.0/examples/read.cjs), change only the ID passed to `service.read` to `report-2`. Run `npm run example` again. The unchanged grant blocks the request with `FORBIDDEN`. Restore `report-1`.

The write below has its own delegation in `tenant-a`. Permission to read a report grants no authority to change roles.

## 2. Run the PostgreSQL lab {#run-the-test}

Start Docker. In the **v0.2.0 checkout** from step 1, save <a href="/examples/actions-role-change-0.2.0.cjs" download="role-change-lab.test.cjs">the lab test file</a> as `test/postgres/role-change-lab.test.cjs`. You can also copy its contents below. It uses the tag's [fixture](https://github.com/nestarc/actions/blob/v0.2.0/test/postgres/fixture.cjs) and [role change handler](https://github.com/nestarc/actions/blob/v0.2.0/examples/role-change.cjs).

::: details View or copy the complete test file
<<< @/public/examples/actions-role-change-0.2.0.cjs{js}
:::

Run these commands from the checkout root in a POSIX shell. Removing `ACTIONS_TEST_DATABASE_URL` for this command makes the runner start a disposable PostgreSQL 16 container. The fixture applies migrations 001 and 003 in a fresh schema per scenario. The runner removes the container on exit.

```sh
node --check test/postgres/role-change-lab.test.cjs &&
  env -u ACTIONS_TEST_DATABASE_URL npm run test:postgres
```

The command runs the full PostgreSQL suite. Look for **three** tests named `role-change lab`. If they're missing, check the file path and the `.test.cjs` suffix. Each scenario prints a different UUID. Track the same ID within each run.

## 3. Review and approve {#review}

Find `role-change lab / unchanged`. The server binds `ticket-1` to the request. The agent can propose the change and inspect its status. The test supplies separate identities for the agent and reviewer.

```js
const { actionId } = await service.propose(actor, 'members.changeRole', 'ticket-1', {
  memberId: 'member-1', role: 'admin',
})
```

If the proposal response disappears, repeating the same proposal with the same actor, key and input returns the original `actionId`. Trying to execute before approval fails with `APPROVAL_REQUIRED`.

In your app, sign the reviewer in separately. Use `service.review(reviewer, actionId)` to show `member-1`, `member → admin` and the deadline. Call `service.decide(reviewer, actionId, 'approve')` only when the reviewer confirms. The test checks the member row after both steps.

```text
pending role=member changes=0 outbox=0 executions=0
approved role=member changes=0 outbox=0 executions=0
```

## 4. Recover the result {#recover}

A [separate worker](https://github.com/nestarc/actions/blob/v0.2.0/test/postgres/process.cjs) calls `service.execute(actor, actionId)`. It rechecks the delegation, reviewer permission, deadline and member revision. The handler uses the supplied `tx` for the member update and Outbox row. PostgreSQL commits both with the execution record. The worker exits with code **42** before returning a receipt to the caller. That exit is intentional in this test.

Use the original delegation and the same ID. The caller still needs `inspect` permission.

```js
const receipt = await service.get(actor, actionId)
if (receipt.state === 'executed') {
  console.log(receipt.result)
}
```

```text
worker exit=42
executed role=admin changes=1 outbox=1 executions=1
{"memberId":"member-1","role":"admin"}
executed role=admin changes=1 outbox=1 executions=1
```

The first `executed` line follows the lookup. Only the test calls `execute` again to check duplicate handling. The second line shows **one role revision, one queued event and one executed ledger event** across both calls. The earlier proposal and approval have their own ledger events.

In your app, **return the stored result** for `executed`. An `approved` receipt means the decision is recorded and execution still needs a trusted worker. For `rejected` or `revoked`, stop. If you cannot inspect the action, [resolve the uncertainty before retrying](/packages/actions/approval#recover-a-lost-response).

The Outbox row proves local staging. [Check the receiver](/guide/retry-failed-outbox-events) to confirm delivery.

## 5. Withdraw permission {#failures}

The other two runs change the reviewer's authority **after** approval. Compare the errors and counts.

| Run | Worker outcome | Role changes |
|---|---|---|
| `unchanged` | Original permission still valid. The caller recovers `executed`. | 1 |
| `withdrawn` | The permission is gone. Execution fails with `FORBIDDEN`. | 0 |
| `reissued` | A new issuance ID fails the binding check with `STALE_PLAN`. | 0 |

In both blocked runs, the member is still `member` and all three counts are zero. The old decision still reads `approved` in the fixture. Withdrawing a permission differs from explicitly revoking the decision with `decide(..., 'revoke')`.

The reissue check requires the optional [`bindApproval` policy and migration 003](/packages/actions/approval#approval-binding). Stop on denial. For a stale plan, confirm the intent, create a fresh proposal with a new key and obtain a new approval.

## Next steps {#next-steps}

- [Separate the agent, reviewer and worker in your app](/packages/actions/approval#separate-the-callers) and [audit delegated role changes](/guide/audit-trail#delegated-role-changes).
- [Test how a restored permission invalidates a previous approval](/blog/nestjs-ai-agent-human-approval#run-the-test).
- [Build a multi-tenant SaaS API](/getting-started#saas-api) or [choose an independent package](/packages/).
