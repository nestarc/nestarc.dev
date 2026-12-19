# @nestarc/actions

<!-- api-context:start -->
API reference for `@nestarc/actions` **0.2.0**. Require human approval for agent actions. Block old approvals even if a reviewer loses and later regains permission.

## Start here

Install the documented release with `npm install @nestarc/actions@0.2.0`. Follow [Installation](/packages/actions/installation) for peer dependencies and application setup, then read [Approval and recovery](/packages/actions/approval) for usage decisions and examples.

Choose an import path below to find its exported signatures and types. The root package contains the main application APIs; named subpaths group the additional integrations and utilities. The reference is generated from the published release, with source links pinned to its commit.
<!-- api-context:end -->

## Modules

- [`@nestarc/actions`](index.md) — Register handlers and check the caller’s grant. Use ActionsService to propose a write, record a human decision and inspect its receipt.
- [`@nestarc/actions/postgres`](postgres.md) — Connect PostgresActionStore to a host-supplied pool after migration 001. With optional migration 003, use [`bindApproval`](postgres.md#api-bindapproval) and [`ApprovalBinding`](postgres.md#api-approvalbinding) to tie approvals to the reviewer’s original permission.
