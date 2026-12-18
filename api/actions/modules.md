# @nestarc/actions

<!-- api-context:start -->
API reference for `@nestarc/actions` **0.1.0-alpha.0**. Let agents propose changes, check the current grant at execution and return a durable receipt for each approved write.

## Start here

Install the documented release with `npm install @nestarc/actions@0.1.0-alpha.0`. Follow [Installation](/packages/actions/installation) for peer dependencies and application setup, then read [Approval and recovery](/packages/actions/approval) for usage decisions and examples.

Choose an import path below to find its exported signatures and types. The root package contains the main application APIs; named subpaths group the additional integrations and utilities. The reference is generated from the published release, with source links pinned to its commit.
<!-- api-context:end -->

## Modules

- [`@nestarc/actions`](index.md) — Register handlers and check the caller’s grant. Use ActionsService to propose a write, record a human decision and inspect its receipt.
- [`@nestarc/actions/postgres`](postgres.md) — Connect PostgresActionStore to a host-supplied pool. Apply the SQL migrations before using the ledger.
