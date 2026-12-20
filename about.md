---
title: About Nestarc
pageClass: actions-guide
description: "Learn how Nestarc helps teams run AI agent actions safely in NestJS, use its open-source SaaS packages independently and verify published releases."
---

# About Nestarc

Nestarc builds open-source tools for running AI agent actions safely in your own NestJS backend. Our main project, [`@nestarc/actions`](/packages/actions/) (**Preview**), helps you check delegated permissions, require human approval and verify what changed.

## What happens after approval?

An agent proposes making a member an admin. A reviewer approves, then loses the right to approve role changes. Should the worker still grant admin access?

Before the write, the worker rechecks the delegation, the reviewer's authority and the proposed change against your application's policy. If the reviewer no longer has permission, the member keeps their role. If you give each new grant a unique ID, `bindApproval` lets you [require a new approval when access is restored](/packages/actions/approval#approval-binding).

When the checks pass, the worker saves the role change and its receipt in one PostgreSQL transaction. If the response gets lost, [look up the result by `actionId`](/packages/actions/approval#recover-a-lost-response).

[Compare approval outcomes](/packages/actions/#approval-example) · [Try a read without a database](/packages/actions/installation#first-read) · [Approve a role change](/packages/actions/approval)

## SaaS packages and developer tools

Use Actions on its own or [compare the SaaS packages](/packages/) to choose what your application needs. Each package can also run independently of Actions.

- [Build a multi-tenant API](/getting-started#saas-api) with Tenancy and manage role permissions with [RBAC](/packages/rbac/).
- Handle duplicate requests with [Idempotency](/packages/idempotency/) and record who changed what with [Audit Log](/packages/audit-log/).
- Queue outgoing events with [Outbox](/packages/outbox/) and deduplicate incoming events with [Inbox](/packages/inbox/).

The separate Labs tool [mcp-guard](/tools/mcp-guard/) scans MCP configurations for risky permissions before you connect a server.

## Maintainers and authorship

To distinguish this project from others with a similar name, use the official [nestarc.dev](https://nestarc.dev/) site, the [nestarc GitHub organization](https://github.com/nestarc) and [@nestarc releases on npm](https://www.npmjs.com/org/nestarc).

The **nestarc** organization maintains the documentation and package references. We name individual authors and reviewers only when their roles are public. Issues, pull requests, release commits and repository history document the work on each package.

## Editorial and technical review

Technical articles list their publication date, latest review date and applicable versions. We check examples and claims against the referenced release, generated API documentation and compatibility information. We also review how to reproduce benchmarks. Results may vary in your application.

- We actively maintain **Supported** packages and document their compatibility and operating requirements.
- **Preview** packages are published, but their APIs or operating requirements may change. Test them against your production requirements before adoption.

For every package, plan for application-specific testing, security and legal review, and production operations.

## Corrections and verification

To report an inaccurate example or stale compatibility claim, open an issue in the relevant [GitHub repository](https://github.com/nestarc). To verify a feature, check the package documentation and [API reference](/api/) for your version, then compare them with the linked source and release on npm.

For general project questions, see the [Community page](/community/) and [FAQ](/faq).
