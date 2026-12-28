---
title: "NestJS Guides for AI Agent Actions and SaaS APIs"
description: "Use @nestarc/actions to check permissions, approve a role change and recover a lost response. Explore NestJS guides for tenant isolation, auditing and delivery."
pageClass: actions-guide
outline: [2, 3]
---

# NestJS guides for AI agents and SaaS {#nestjs-saas-backend-guides}

Use [`@nestarc/actions`](/packages/actions/) (**Preview**) to control what an AI agent can read or change in your NestJS backend.

**[Try Actions](/getting-started#agent-actions)** · [Adoption roadmap](/guide/adoption-roadmap) · [SaaS guides](#saas-guides)

## Run an agent action {#agent-actions}

[Follow one role change from proposal to recovery](/guide/actions-role-change) or jump to a specific step below.

1. [Read one report](/packages/actions/installation#first-read) without a database or model API key. The grant allows `report-1`. Request `report-2` to see `FORBIDDEN`.
2. [Approve a role change](/packages/actions/approval). The agent proposes promoting a member to admin. A person reviews the change, then a trusted worker rechecks the delegation, reviewer permissions and member record before writing.
3. [Test what happens when a reviewer loses access](/packages/actions/#approval-example). To invalidate old approvals after access is restored, [bind each approval to the original permission](/packages/actions/approval#approval-binding) with `bindApproval`.
4. [Recover a lost response](/packages/actions/approval#recover-a-lost-response). Look up the receipt by `actionId` to see whether PostgreSQL committed the role change.

For a failed delivery, check the receiver's records separately. If the attempt rolled back and the receiver deduplicates retries, [retry only the failure a person approved](/guide/retry-failed-outbox-events#approved-retry).

## SaaS guides {#saas-guides}

You can use each SaaS package independently of Actions. [Compare packages](/packages/) or [test tenant isolation in a small API](/getting-started#saas-api).

### Build an API

- [Build a multi-tenant task API with PostgreSQL RLS](/guide/multi-tenant-saas)
- [Run a Prisma RLS check in CI without changing your NestJS app](/guide/prisma-rls-check)
- [Set up Prisma 7 and check package compatibility](/guide/prisma-7)
- [Standardize API responses](/guide/safe-response-quick-start) · [Add filters and pagination](/guide/pagination-quick-start)
- [Explore a seven-package SaaS API example](/guide/example-saas-api) · [Source on GitHub](https://github.com/nestarc/example-saas-api)

### Access and audit logs

- [Check tenant and resource permissions with RBAC](/guide/rbac-access-control)
- [Audit a role change](/guide/audit-trail) · [Combine Prisma extensions for audited deletes and restores](/guide/prisma-extension-chaining)
- [Roll out a feature gradually](/guide/feature-flags-rollout)

### Delivery and recovery

- [Trace an order from the outbox through BullMQ to a signed webhook](/guide/async-delivery-workflow)
- [Investigate a failed outbox event and choose a retry method](/guide/retry-failed-outbox-events)
- [Troubleshoot tenant isolation, audit logs, delegated requests and Prisma extensions](/guide/troubleshooting)
