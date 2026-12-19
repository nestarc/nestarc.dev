---
description: "Open-source NestJS packages for multi-tenant SaaS. Isolate tenants, require human approval for AI agent actions, audit changes and deliver events."
layout: home

hero:
  name: nestarc
  text: Build reliable NestJS SaaS backends.
  tagline: Compose tenant isolation, audit logging, background jobs, and webhook delivery in your own application.
  actions:
    - theme: brand
      text: Start with Open Source
      link: /getting-started
    - theme: alt
      text: Browse Packages
      link: /packages/

features:
  - title: Review AI agent actions
    details: Let an agent propose a role change. See when a worker must ask for fresh approval before granting admin access.
    link: /packages/actions/
    linkText: Try Actions 0.2.0
  - title: Establish safe boundaries
    details: Enforce tenant isolation, predictable API contracts, authorization, and auditability inside your application.
    link: /getting-started
    linkText: Start with tenancy
  - title: Deliver async work reliably
    details: Make retries, incoming events, background jobs, and outbound webhooks explicit and recoverable.
    link: /packages/
    linkText: Explore delivery packages
---

<script setup>
import HomeToolCard from './.vitepress/theme/components/HomeToolCard.vue'
import PackageCards from './.vitepress/theme/components/PackageCards.vue'
</script>

<style>
.why-section {
  max-width: 960px;
  margin: 0 auto;
  padding: 64px 24px;
}
.why-section h2 {
  font-size: 1.75rem;
  font-weight: 700;
  margin-bottom: 12px;
  letter-spacing: 0;
}
.package-section {
  margin-bottom: 56px;
}
.package-section h2 {
  margin-bottom: 12px;
}
.package-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  margin: 24px 0;
}
@media (min-width: 720px) {
  .package-grid { grid-template-columns: 1fr 1fr; }
}
@media (min-width: 960px) {
  .package-grid { grid-template-columns: 1fr 1fr 1fr; }
}
.package-card {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  color: var(--vp-c-text-1);
  display: block;
  min-height: 170px;
  padding: 16px;
  text-decoration: none;
}
.vp-doc a.package-card,
.vp-doc a.package-card:hover {
  text-decoration: none;
}
.package-card:hover {
  border-color: var(--vp-c-brand-1);
}
.package-card .status {
  color: var(--vp-c-brand-1);
  font-size: 0.8rem;
  font-weight: 700;
  margin-bottom: 8px;
  text-transform: uppercase;
}
.package-card .title {
  color: var(--vp-c-text-1);
  display: block;
  font-weight: 700;
  margin-bottom: 8px;
}
.package-card p {
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
  line-height: 1.5;
  margin: 0;
}
.package-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 20px;
}
.package-actions a {
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  color: var(--vp-c-text-1);
  display: inline-block;
  font-weight: 600;
  padding: 10px 14px;
  text-decoration: none;
}
.package-actions a.primary {
  background: var(--vp-c-brand-3);
  border-color: var(--vp-c-brand-3);
  color: #fff;
}
.status-note {
  color: var(--vp-c-text-2);
  font-size: 0.92rem;
  line-height: 1.6;
}
.why-section .subtitle {
  color: var(--vp-c-text-2);
  font-size: 1.1rem;
  margin-bottom: 40px;
  line-height: 1.6;
}
.pain-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  margin-bottom: 48px;
}
@media (min-width: 640px) {
  .pain-grid { grid-template-columns: 1fr 1fr; }
}
@media (min-width: 960px) {
  .pain-grid { grid-template-columns: 1fr 1fr 1fr; }
}
.pain-card {
  background: var(--vp-c-bg-soft);
  border-radius: 8px;
  padding: 24px;
}
.pain-card .label {
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--vp-c-text-3);
  margin-bottom: 8px;
}
.pain-card .problem {
  color: var(--vp-c-text-2);
  font-size: 0.95rem;
  line-height: 1.5;
  margin-bottom: 8px;
}
.pain-card .solution {
  color: var(--vp-c-brand-1);
  font-weight: 500;
  font-size: 0.9rem;
}
.before-after {
  margin-bottom: 48px;
}
.before-after h3 {
  font-size: 1.25rem;
  font-weight: 600;
  margin-bottom: 16px;
}
.cta-box {
  background: var(--vp-c-brand-soft);
  border-radius: 8px;
  padding: 32px;
  text-align: center;
}
.cta-box p {
  margin-bottom: 16px;
  font-size: 1.05rem;
}
.cta-box a {
  display: inline-block;
  padding: 10px 24px;
  border-radius: 8px;
  font-weight: 600;
  text-decoration: none;
  margin: 0 8px;
}
.cta-box .primary {
  background: var(--vp-c-brand-3);
  color: #fff;
}
.cta-box .secondary {
  border: 1px solid var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}
.tooling-section {
  margin-bottom: 48px;
}
.tooling-section h3 {
  font-size: 1.25rem;
  font-weight: 600;
  margin-bottom: 8px;
}
.tooling-card {
  background: var(--vp-c-bg-soft);
  border-radius: 8px;
  padding: 24px;
}
.tooling-card .label {
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--vp-c-text-3);
  margin-bottom: 8px;
}
.tooling-card p {
  color: var(--vp-c-text-2);
  line-height: 1.6;
  margin: 0 0 12px;
}
.tooling-card a {
  color: var(--vp-c-brand-1);
  font-weight: 600;
}
</style>

<div class="why-section">

<div class="package-section">

## Package lineup

<p class="subtitle">
  <strong>Supported</strong> packages have active compatibility coverage and maintained documentation. <strong>Preview</strong> packages are usable, but their APIs and operating contracts are still evolving. Status does not replace the version number or changelog when assessing upgrade risk.
</p>

<PackageCards locale="en" />

<div class="package-actions">
  <a class="primary" href="/packages/">Compare all packages</a>
  <a href="/guide/adoption-roadmap">Read the adoption roadmap</a>
  <a href="/llms.txt">Package index for agents</a>
</div>

</div>

## Why nestarc?

<p class="subtitle">
  Multi-tenant SaaS teams repeatedly implement the same high-risk infrastructure. nestarc provides tested building blocks with explicit compatibility ranges, operational contracts, and documented limitations.
</p>

<div class="pain-grid">
  <div class="pain-card">
    <div class="label">Tenant Isolation</div>
    <div class="problem">One misconfigured query leaks customer data across tenants.</div>
    <div class="solution">PostgreSQL RLS enforces isolation at the database level.</div>
  </div>
  <div class="pain-card">
    <div class="label">Audit Trail</div>
    <div class="problem">Manually logging every write is tedious and easy to forget.</div>
    <div class="solution">Prisma extension auto-tracks CUD with before/after diffs.</div>
  </div>
  <div class="pain-card">
    <div class="label">Feature Flags</div>
    <div class="problem">External flag services add latency, cost, and a new dependency.</div>
    <div class="solution">DB-backed flags with tenant overrides and percentage rollouts.</div>
  </div>
  <div class="pain-card">
    <div class="label">Soft Delete</div>
    <div class="problem">deletedAt alone breaks unique constraints and leaks deleted records.</div>
    <div class="solution">Prisma extension with cascade, restore, and query filtering.</div>
  </div>
  <div class="pain-card">
    <div class="label">Pagination</div>
    <div class="problem">Implementing cursor + offset with filters is boilerplate-heavy.</div>
    <div class="solution">12 filter operators, sorting, and Swagger docs out of the box.</div>
  </div>
  <div class="pain-card">
    <div class="label">Response Format</div>
    <div class="problem">Inconsistent API envelopes across endpoints frustrate frontend teams.</div>
    <div class="solution">Auto-wrapped responses with error codes, pagination, and i18n.</div>
  </div>
  <div class="pain-card">
    <div class="label">Idempotency</div>
    <div class="problem">Network retries cause double charges, duplicate orders, and corrupt state.</div>
    <div class="solution">IETF draft-07 Idempotency-Key handling with fingerprint validation and response replay.</div>
  </div>
  <div class="pain-card">
    <div class="label">Transactional Outbox</div>
    <div class="problem">DB writes and event emission can get out of sync, causing lost or duplicate events.</div>
    <div class="solution">Use the <a href="/packages/outbox/">transactional outbox</a> for delivery and <a href="/products/outbox-console/">Outbox Console</a> to investigate failed events by tenant.</div>
  </div>
  <div class="pain-card">
    <div class="label">Transactional Inbox</div>
    <div class="problem">Webhook retries and broker redeliveries can repeat committed business changes.</div>
    <div class="solution"><a href="/packages/inbox/">Durable event receipts</a> with business writes and completion in one PostgreSQL transaction.</div>
  </div>
  <div class="pain-card">
    <div class="label">Webhook Delivery</div>
    <div class="problem">Reliable outbound webhooks require retry, signing, circuit breaking, and audit trails.</div>
    <div class="solution">HMAC-signed delivery with exponential backoff, circuit breaker, and full delivery logs.</div>
  </div>
  <div class="pain-card">
    <div class="label">API Keys</div>
    <div class="problem">Rolling your own key hashing, prefixing, and rotation is one bug away from a credential leak.</div>
    <div class="solution">Timing-safe verification, zero-downtime rotation, fail-closed IP allowlists, and test/live isolation.</div>
  </div>
  <div class="pain-card">
    <div class="label">Access Control</div>
    <div class="problem">Ad hoc role checks drift across controllers, services, tenants, and resource scopes.</div>
    <div class="solution">Tenant-aware RBAC keeps roles, permissions, and guards consistent.</div>
  </div>
  <div class="pain-card">
    <div class="label">Data Subject Rights</div>
    <div class="problem">GDPR/CCPA export and erase requests collide with legal retention on invoices, audits, and tax records.</div>
    <div class="solution">Per-entity policies with delete/anonymize/retain, legal basis tracking, and outbox fan-out.</div>
  </div>
  <div class="pain-card">
    <div class="label">Background Jobs</div>
    <div class="problem">One noisy tenant's backlog starves every other tenant's jobs in a plain FIFO queue.</div>
    <div class="solution">Weighted in-memory fairness plus durable BullMQ retry, Redis-backed dedupe, restart-safe status, and first-party outbox delivery.</div>
  </div>
  <div class="pain-card">
    <div class="label">Knowledge Retrieval</div>
    <div class="problem">Two tenants can have different answers to the same question in their support manuals.</div>
    <div class="solution"><a href="/packages/rag/">Search the reader’s authorized knowledge bases</a> and cite the exact passage and document revision in each answer.</div>
  </div>
  <div class="pain-card">
    <div class="label">Delegated Actions</div>
    <div class="problem">A reviewer loses approval rights and gets them back before the worker runs. Is the old approval still valid?</div>
    <div class="solution"><a href="/blog/nestjs-ai-agent-human-approval">Walk through a role change</a> and see why the worker can reject the old approval.</div>
  </div>
</div>

<div class="before-after">

### Without nestarc

```typescript
// Scattered across 50+ services, easy to forget, hard to audit
async updateUser(id: string, dto: UpdateUserDto) {
  const before = await this.prisma.user.findUnique({ where: { id } });
  await this.prisma.$executeRaw`SELECT set_config('app.current_tenant', ${tenantId}, true)`;
  const after = await this.prisma.user.update({ where: { id, deletedAt: null }, data: dto });
  await this.auditService.log({
    action: 'user.update',
    targetType: 'User',
    targetId: id,
    metadata: { before, after },
  });
  return { success: true, data: after, timestamp: new Date() };
}
```

### With nestarc

```typescript
// PrismaService binds the tenant inside the audit transaction.
async updateUser(id: string, dto: UpdateUserDto) {
  return this.prisma.withTenantAuditTransaction((tx) =>
    tx.user.update({ where: { id, deletedAt: null }, data: dto }),
  );
}
```

[Configure the lifecycle client](/guide/prisma-extension-chaining)

</div>

### Evidence over slogans

<div class="tooling-card">
  <p>Package documentation publishes benchmark setup, compatibility ranges, and known limitations alongside the feature guide. Benchmark results describe specific code paths under documented conditions; they are not universal latency promises or cross-package comparisons.</p>
  <div class="package-actions">
    <a href="/packages/">Review package evidence</a>
    <a href="/guide/prisma-7">Check compatibility</a>
  </div>
</div>

<div class="tooling-section">

### Tooling

<HomeToolCard locale="en" />

</div>

<div class="cta-box">
  <p><strong>Build a complete multi-tenant API in 30 minutes.</strong></p>
  <a class="primary" href="/guide/multi-tenant-saas">Full Tutorial</a>
  <a class="secondary" href="/getting-started">Quick Start (5 min)</a>
</div>

</div>
