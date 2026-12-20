---
description: "Run AI agent actions safely in NestJS with @nestarc/actions. Check permissions, require human approval and recover results. Explore independent SaaS packages."
layout: home
pageClass: actions-home

hero:
  name: nestarc
  text: Safe execution for AI agent actions.
  tagline: Use @nestarc/actions in NestJS to check delegated permissions, require human approval and save changes with a receipt in PostgreSQL.
  actions:
    - theme: brand
      text: Try Actions
      link: /getting-started#agent-actions
    - theme: alt
      text: Browse Packages
      link: /packages/
    - theme: alt
      text: SaaS Quickstart
      link: /getting-started#saas-api

features:
  - title: Review the proposal
    details: An agent proposes promoting a member to admin. A human reviews the tenant, member and current role before approving the change.
    link: /packages/actions/approval
    linkText: Approve a role change
  - title: Recheck before execution
    details: Your worker rechecks the delegation, the reviewer’s permissions and the member’s record. A changed plan needs fresh approval.
    link: /packages/actions/approval#approval-binding
    linkText: Configure Actions 0.2.0 (Preview)
  - title: Recover the result
    details: Save the role change and its receipt in one PostgreSQL transaction. If the response gets lost, look up the receipt by actionId.
    link: /packages/actions/approval#recover-a-lost-response
    linkText: Handle a timeout
---

<script setup>
import './.vitepress/theme/home.css'
import HomeToolCard from './.vitepress/theme/components/HomeToolCard.vue'
import PackageCards from './.vitepress/theme/components/PackageCards.vue'
</script>

## How SaaS packages work with Actions {#why-nestarc}

Use Actions on its own or add open-source NestJS packages where your backend needs them.

- Scope queries to the right customer with [Tenancy](/packages/tenancy/) and check who can approve a role change with [RBAC](/packages/rbac/).
- Handle duplicate HTTP requests with [Idempotency](/packages/idempotency/) and record who changed what with [Audit Log](/packages/audit-log/).
- Queue events alongside the update with [Outbox](/packages/outbox/). Use [Inbox](/packages/inbox/) to deduplicate deliveries and [Outbox Console](/products/outbox-console/) to investigate failures.

## SaaS package lineup {#package-lineup}

You can also build a multi-tenant service without Actions. **Supported** packages have maintained compatibility guides. **Preview** packages have evolving APIs or operating requirements.

<div class="package-actions">
  <a href="/packages/">Compare all packages</a>
  <a href="/guide/adoption-roadmap">Adoption roadmap</a>
  <a href="/llms.txt">Package index for agents</a>
</div>

<PackageCards locale="en" />

## Multi-tenant SaaS guides {#evidence-over-slogans}

[Build a multi-tenant NestJS API](/guide/multi-tenant-saas) or start with [PostgreSQL row-level security](/getting-started#saas-api). For Prisma, [check compatibility](/guide/prisma-7) and [combine tenant isolation with auditing](/guide/prisma-extension-chaining).

## Tooling

<HomeToolCard locale="en" />
