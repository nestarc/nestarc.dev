---
title: "When Should a NestJS AI Agent Ask for Approval Again?"
description: "A reviewer loses access and gets it back. Use @nestarc/actions in NestJS to block stale approvals and check PostgreSQL receipts after a timeout."
date: 2026-12-19
reviewed: 2026-12-19
author: nestarc
featured: true
pageClass: actions-guide
versionScope: "@nestarc/actions 0.2.0 with NestJS 11.2.8, Node.js 24.23.0, npm 11 and PostgreSQL 16"
---

# When Should a NestJS AI Agent Ask for Approval Again?

At 10:00, a support agent proposes promoting a member of Acme to admin. Maya reviews the member and the new role, then clicks **Approve**. At 10:01, an administrator removes Maya from the reviewers group. A minute later, the administrator adds her back.

At 10:03, the worker picks up the request. Maya can approve role changes. The member still has the same role. The request hasn't expired. Should it run?

If removing someone from the group should invalidate their outstanding approvals, the answer is **no**. Checking Maya's current access alone misses the interruption. The worker needs to know which grant Maya held when she clicked Approve.

[Compare the three outcomes in your browser](/packages/actions/#approval-example) or [run the PostgreSQL test](#run-the-test).

## Give the agent two tools

In a NestJS app, expose a tool to propose the change and a tool to look up the result. Keep the human decision and the worker's execution behind separate, authenticated entry points. The [NestJS 12 AI and MCP example](https://github.com/nestarc/actions/blob/v0.2.0/examples/nest12/README.md) demonstrates this split with a fake model.

The server verifies the tenant, principal, agent and delegation. It also assigns a business key to the request. The model supplies only the proposed change.

```ts
const proposal = await actions.propose(actor, 'members.changeRole', businessKey, {
  memberId: 'member-1',
  role: 'admin',
})
```

The role is still `member`. Show the reviewer the tenant and the stored preview for `proposal.actionId`. Call `actions.decide(reviewer, actionId, 'approve')` only after an explicit decision. The worker later calls `actions.execute(actor, actionId)` under the original delegation.

## Remember which permission authorized the decision

Give each grant of reviewer authority its own `issuanceId`. In the example, Maya approved under `p1` and came back under `p2`. The user ID and permission name stayed the same.

With [Actions 0.2.0](/packages/actions/), the host can call `bindApproval` inside its authorization policy. Check live permissions first and deny access if any required permission is missing. Hold the relevant rows locked through commit. Read the ID from the trusted reviewer row.

```ts
import { bindApproval } from '@nestarc/actions/postgres'

// Inside authorize(check, tx), after the host's permission checks.
if (check.phase === 'approve' || check.phase === 'execute') {
  await bindApproval(check, tx, { issuanceId: lockedReviewer.issuanceId })
}
```

Approval saves the ID in the same PostgreSQL transaction as the decision. At execution the helper compares it with the current ID. Assuming the other checks pass, the [role-change policy](https://github.com/nestarc/actions/blob/v0.2.0/examples/role-change.cjs) produces these outcomes.

| Maya's permission when the worker runs | Result | Member's role |
|---|---|---|
| Still `p1` | `executed` | `admin` |
| Withdrawn | `FORBIDDEN` | `member` |
| Reissued as `p2` | `STALE_PLAN` | `member` |

If your app grants access through groups, rotate the ID whenever the effective authority ends and returns. Reusing the ID of a permanent group would miss Maya's removal.

## Run the test {#run-the-test}

Use Node.js 24.23.0, npm 11 and Docker. Leave `ACTIONS_TEST_DATABASE_URL` unset so the suite starts its own disposable PostgreSQL 16 container. If you already ran the [database-free read example](/packages/actions/installation), run just the final command in that checkout.

```sh
git clone --depth 1 --branch v0.2.0 https://github.com/nestarc/actions.git
cd actions
npm ci --strict-peer-deps --ignore-scripts
npm run test:postgres
```

Look for the test named `rechecks reissued human permission even when all original columns are supplied after approval`. The [test](https://github.com/nestarc/actions/blob/v0.2.0/test/postgres/roles.test.cjs) removes the reviewer's permission and reinserts the row with all its original fields. The example's trigger assigns a new ID. The test checks for `STALE_PLAN`, zero role changes, zero Outbox events and zero recorded executions.

## Decide what to retry

For Maya's stale approval, confirm that the user still wants the promotion. Create a new proposal with a new business key and ask for a fresh review.

If the worker lost its connection after execution, first call `actions.get(actor, actionId)` under the original delegation. If the receipt says `executed`, return the stored result without asking Maya to approve again. In the [role change exercise](/guide/actions-role-change), check that PostgreSQL recorded just one promotion.

To adopt this policy, [apply migration 003 and update every writer](/packages/actions/approval#approval-binding). Existing 0.1.0 installations can keep their current policy and ledger. If you enable the check, revoke outstanding approvals that lack an issuance ID and ask for fresh proposals.
