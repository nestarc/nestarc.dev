import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import { contentDependencyDates, prepareContentHistory } from '../.vitepress/content-history.mjs'
import { renderForSearch, splitGeneratedApiForSearch } from '../.vitepress/local-search.mjs'
import { localeSwitchLink, translatedRoutes } from '../.vitepress/translated-routes.mjs'
import { buildAdoptionInstallCommand } from '../data/adoption-install.mjs'
import {
  packageCatalog,
} from '../data/package-catalog.mjs'
import {
  packageMatrixEnd,
  packageMatrixStart,
  renderPackageMatrixMarkdown,
} from '../scripts/render-package-matrix.mjs'

const rootDir = path.resolve(import.meta.dirname, '..')
const read = (relativePath) => readFile(path.join(rootDir, relativePath), 'utf8')

test('Actions separates existing ledger users from opt-in approval bindings', async () => {
  // A change to the public upgrade contract needs an explicit bilingual review.
  // Ignore Markdown line wrapping. Keep each rule scoped to the Actions guidance.
  const [approval, korean, agents] = await Promise.all([
    'packages/actions/approval.md', 'ko/packages/actions/index.md', 'public/llms.txt',
  ].map(read))
  const text = value => value.replace(/\s+/gu, ' ').trim()
  const upgrade = text(approval.split(/\r?\n\r?\n/u).find(p => p.startsWith('**Upgrading from 0.1.0?**')) ?? '')
  const guidance = text(korean.split('## DB 없이 첫 조회 실행하기')[0])
  const agentSection = text(agents.split(/^## @nestarc\/actions /mu)[1]?.split(/^## /mu)[0] ?? '')

  assert.match(upgrade, /Existing policies can continue with 001 alone\. Migration 003 is optional unless you enable \[approval bindings\]/u)
  assert.match(guidance, /기존 0\.1\.0 정책을 유지한다면 추가 마이그레이션 없이 업그레이드할 수 있습니다\./u)
  assert.match(agentSection, /Existing 0\.1\.0 policies can keep the v1 ledger with migration 001 alone\./u)

  assert.match(text(approval), /GRANT SELECT, INSERT ON nestarc_approval_bindings TO actions_app;/u)
  assert.match(text(korean), /001 적용 후 \[003-approval-bindings\.sql\]/u)
  assert.match(agentSection, /Apply 003-approval-bindings\.sql after 001 and grant runtime SELECT, INSERT on nestarc_approval_bindings\./u)
  assert.match(text(approval), /Revoke unbound approvals and confirm the intent again with a new business key, proposal and approval\./u)
  assert.match(text(korean), /기존 승인을 철회하고 새 업무 키로 다시 제안해 승인을 받으세요\./u)
})

test('Actions guides, companion versions and generated modules agree on the published release', async () => {
  const actions = packageCatalog.find(pkg => pkg.slug === 'actions')
  const [guide, install, approval, korean, agents, history, metadata, modules, core, postgres] =
    await Promise.all([
      'packages/actions/index.md', 'packages/actions/installation.md', 'packages/actions/approval.md',
      'ko/packages/actions/index.md', 'public/llms.txt', 'changelog.md', 'api/actions/.generated.json',
      'api/actions/modules.md', 'api/actions/index.md', 'api/actions/postgres.md',
    ].map(read))
  const { version, tag, commit } = JSON.parse(metadata)
  assert.equal(actions.version, version)
  assert.equal(actions.supportStatus, 'Preview')
  assert.equal(actions.apiStatus, 'Generated')
  assert.equal(tag, 'v' + version)
  for (const page of [guide, install, korean, agents]) {
    assert.ok(page.includes('--save-exact @nestarc/actions@' + version))
    assert.doesNotMatch(page, /0\.1\.0-alpha\.0/)
  }
  for (const slug of ['tenancy', 'idempotency', 'audit-log', 'outbox']) {
    const pkg = packageCatalog.find(item => item.slug === slug)
    for (const page of [guide, korean]) {
      assert.ok(page.includes(pkg.version + '](') && page.includes('/packages/' + slug + '/)'))
    }
  }
  assert.ok(history.includes('[actions](#nestarc-actions) | [' + version + ']'))
  assert.ok(modules.includes('/packages/actions/approval'))
  assert.ok(modules.includes('@nestarc/actions/postgres'))
  for (const page of [core, postgres]) assert.ok(page.includes('nestarc/actions/blob/' + commit))
  assert.match(core, /describeActionFailure/)
  assert.match(postgres, /PostgresActionStore/)
  for (const anchor of ['api-bindapproval', 'api-approvalbinding']) {
    assert.ok(modules.includes('postgres.md#' + anchor))
    assert.ok(postgres.includes('id="' + anchor + '"'))
  }
  for (const page of [approval, korean, agents]) {
    for (const term of ['bindApproval', 'issuanceId', 'generationId', '003-approval-bindings.sql', 'STALE_PLAN']) {
      assert.ok(page.includes(term), 'Missing approval binding guidance for ' + term)
    }
  }
  assert.match(approval, /actions\.get\(actor, actionId\)/)
  assert.match(approval, /retryIfUnchanged\(tx, eventId, failureToken\)/)
})

test('both role change labs use the same release, runnable file and translated checkpoints', async () => {
  const { version } = packageCatalog.find(pkg => pkg.slug === 'actions')
  const route = '/guide/actions-role-change'
  const file = `/examples/actions-role-change-${version}.cjs`
  const [en, ko, llms] = await Promise.all(['guide/actions-role-change.md', 'ko/guide/actions-role-change.md', 'public/llms.txt'].map(read))
  execFileSync(process.execPath, ['--check', path.join(rootDir, 'public' + file)])
  for (const [prefix, page] of [['', en], ['/ko', ko]]) {
    assert.ok(llms.includes('https://nestarc.dev' + prefix + route))
    assert.ok(page.includes('--branch v' + version))
    assert.ok(page.includes('href="' + file + '" download="role-change-lab.test.cjs"'))
    assert.ok(page.includes('<<< @/public' + file))
    assert.ok(page.includes('env -u ACTIONS_TEST_DATABASE_URL npm run test:postgres'))
    for (const term of ['APPROVAL_REQUIRED', 'FORBIDDEN', 'STALE_PLAN', 'service.get(actor, actionId)',
      'approved role=member changes=0 outbox=0 executions=0', 'executed role=admin changes=1 outbox=1 executions=1']) {
      assert.ok(page.includes(term), `${prefix}${route} is missing ${term}`)
    }
    for (const id of ['try-it', 'first-read', 'run-the-test', 'review', 'recover', 'failures', 'next-steps']) {
      assert.ok(page.includes('{#' + id + '}'))
      const other = prefix ? '' : '/ko'
      assert.equal(localeSwitchLink((prefix + route).slice(1) + '.md', prefix ? 'root' : 'ko', '#' + id),
        other + route + '#' + id)
    }
  }
})

test('both homepages lead with Actions and keep the SaaS package and quickstart links', async () => {
  const [home, koHome] = await Promise.all([read('index.md'), read('ko/index.md')])
  for (const [page, prefix] of [[home, ''], [koHome, '/ko']]) {
    const hero = page.split('hero:')[1].split('features:')[0]
    const links = [...hero.matchAll(/link: (\S+)/g)].map(match => match[1])
    assert.match(hero, /@nestarc\/actions/)
    assert.equal(links[0], prefix + '/getting-started#agent-actions')
    assert.ok(links.includes('/packages/'))
    assert.ok(links.includes(prefix + '/getting-started#saas-api'))
    for (const path of [prefix + '/guide/adoption-roadmap', '/guide/multi-tenant-saas', '/guide/prisma-extension-chaining']) {
      assert.ok(page.includes(path), 'Missing SaaS guide ' + path)
    }
  }
})

test('SaaS tutorials open the multi-tenant API section of Getting Started', async () => {
  const paths = [
    'blog/hello-nestarc.md', 'blog/nestjs-multi-tenancy-pitfalls.md', 'blog/rls-vs-application-level-tenancy.md',
    'guide/adoption-roadmap.md', 'guide/example-saas-api.md',
  ]
  const pages = await Promise.all(paths.map(read))
  for (const [i, page] of pages.entries()) {
    assert.ok(page.includes('](/getting-started#saas-api)'), paths[i])
    assert.ok(!page.includes('](/getting-started)'), paths[i])
  }
})

test('Korean adoption guidance links to the local PostgreSQL exercise and English verification details', async () => {
  const pages = await Promise.all([read('ko/faq.md'), read('ko/guide/adoption-roadmap.md')])
  for (const page of pages) {
    assert.ok(page.includes('](/ko/blog/nestjs-ai-agent-human-approval#run-the-test)'))
    assert.ok(page.includes('](/packages/actions/approval#verify-the-workflow)'))
  }
})

test('both roadmaps lead with the standalone Actions release and preserve SaaS entry points', async () => {
  const actions = packageCatalog.find(pkg => pkg.slug === 'actions')
  const [english, korean, installation] = await Promise.all([
    read('guide/adoption-roadmap.md'), read('ko/guide/adoption-roadmap.md'), read('packages/actions/installation.md'),
  ])
  const command = buildAdoptionInstallCommand([actions])
  assert.ok(installation.includes(command))
  assert.ok(korean.includes(command))
  assert.ok(english.includes(`<AdoptionStagePackages :step="${actions.adoptionStage}" />`))
  assert.ok(english.includes('id="step-8-delegated-actions"'))
  for (const page of [english, korean]) {
    const start = page.indexOf('{#agent-actions}')
    const saas = page.indexOf('{#recommended-adoption-path}')
    assert.ok(start >= 0 && saas > start)
    assert.ok(page.slice(start, saas).includes(actions.version))
    assert.ok(page.slice(saas).includes('/getting-started#saas-api'))
  }
})

test('both Actions home features and runnable examples point to the catalog release', async () => {
  const { version } = packageCatalog.find(pkg => pkg.slug === 'actions')
  const [home, koHome, install, koGuide, article, start, koStart] = await Promise.all([
    'index.md', 'ko/index.md', 'packages/actions/installation.md', 'ko/packages/actions/index.md',
    'blog/nestjs-ai-agent-human-approval.md', 'getting-started.md', 'ko/getting-started.md',
  ].map(read))
  for (const [page, prefix] of [[home, ''], [koHome, '/ko']]) {
    const features = page.split('features:')[1].split('---')[0]
    assert.ok(features.includes('link: ' + prefix + '/packages/actions/'))
    assert.ok(features.includes('Actions ' + version))
  }
  for (const page of [install, koGuide, article, start, koStart]) {
    assert.ok(page.includes('--branch v' + version + ' https://github.com/nestarc/actions.git'))
    assert.match(page, /npm ci --strict-peer-deps --ignore-scripts/)
  }
  for (const page of [install, koGuide, start, koStart]) {
    assert.match(page, /npm run example/)
    assert.match(page, /report-2.*FORBIDDEN/)
  }
  assert.match(article, /npm run test:postgres/)
  assert.match(article, /STALE_PLAN/)
})

test('RAG guides and generated API follow the same published release', async () => {
  const rag = packageCatalog.find(pkg => pkg.slug === 'rag')
  const [guide, installation, korean, roadmap, agents, changelog, api, metadata] = await Promise.all([
    read('packages/rag/index.md'),
    read('packages/rag/installation.md'),
    read('ko/packages/rag/index.md'),
    read('guide/adoption-roadmap.md'),
    read('public/llms.txt'),
    read('changelog.md'),
    read('api/rag/index.md'),
    read('api/rag/.generated.json'),
  ])
  const { version, tag, commit } = JSON.parse(metadata)
  assert.equal(rag.apiStatus, 'Generated')
  assert.equal(version, rag.version)
  assert.equal(tag, `v${version}`)
  assert.ok(guide.includes(`git clone --branch ${tag} `))
  assert.ok(agents.includes(`## @nestarc/rag ${version}\n`))
  assert.ok(changelog.includes(`| [rag](#nestarc-rag) | [${version}](https://www.npmjs.com/package/@nestarc/rag/v/${version})`))
  for (const page of [guide, korean, roadmap, agents]) {
    assert.ok(page.includes(`nestjs-rag/blob/${tag}/examples/quickstart.mjs`))
  }
  for (const page of [installation, korean]) {
    assert.ok(page.includes(`npm install @nestarc/rag@${version} `))
    assert.match(page, /PostgreSQL 14.*migrateRag/)
    assert.match(page, /rag\.indexing\.failed/)
  }
  assert.ok(api.includes(`/blob/${commit}/src/worker.ts#`))
  assert.match(api, /process\(job, willRetry\): Promise<void>/)
  assert.match(api, /process\(job\): Promise<void>/)
})

test('outbox examples preserve authoritative tenant and broker identities', async () => {
  const installation = await read('packages/outbox/installation.md')

  assert.doesNotMatch(installation, /tenantId:\s*dto\.tenantId/)
  assert.match(installation, /getCurrentTenantOrThrow\(\)/)
  assert.match(installation, /tenancyTransaction\(this\.prisma\.base, this\.tenancy/)
  assert.match(installation, /tenantProvider: OutboxTenantContextProvider/)
  assert.match(installation, /runWithTenant<T>\(tenantId: string/)
  assert.match(installation, /id:\s*record\.id/)
  assert.match(installation, /idempotencyKey:\s*record\.idempotencyKey/)
  assert.match(installation, /'outbox-event-id':\s*record\.id/)
})

test('production webhook and BullMQ examples enforce transport encryption', async () => {
  const asyncGuide = await read('guide/async-delivery-workflow.md')
  const webhookSecurity = await read('packages/webhook/security.md')
  const webhookEndpoints = await read('packages/webhook/endpoint-management.md')
  const jobsDocs = await Promise.all([
    read('packages/jobs/index.md'),
    read('packages/jobs/backends.md'),
    read('packages/jobs/installation.md'),
  ])

  assert.match(asyncGuide, /protocol === 'https:'/)
  assert.match(asyncGuide, /rejects every non-HTTPS URL/)
  assert.match(webhookSecurity, /requireHttpsWebhookUrl/)
  assert.match(webhookEndpoints, /url: requireHttpsWebhookUrl\(dto\.url\)/)
  for (const document of jobsDocs) {
    assert.match(document, /tls:\s*\{/)
    assert.match(document, /rejectUnauthorized:\s*true/)
    assert.match(document, /REDIS_CA_FILE/)
    assert.doesNotMatch(document, /await backend\.close\(\)/)
    assert.match(document, /(?:automatically[\s\S]{0,120}clos|clos[\s\S]{0,120}automatically)/)
    assert.match(document, /enableShutdownHooks\(\)/)
  }

  assert.match(asyncGuide, /ALTER TABLE webhook_endpoints ALTER COLUMN secret TYPE TEXT/)
  assert.match(asyncGuide, /requireWebhookHeader\('webhook-signature', 4096\)/)
})

test('integration examples include their required providers, schema, and imports', async () => {
  const chaining = await read('guide/prisma-extension-chaining.md')
  const exampleSaas = await read('guide/example-saas-api.md')
  const troubleshooting = await read('guide/troubleshooting.md')
  const dataSubject = await read('packages/data-subject/index.md')
  const outbox = await read('packages/outbox/installation.md')
  const asyncGuide = await read('guide/async-delivery-workflow.md')
  const jobsBridge = await read('packages/jobs/outbox-bridge.md')

  assert.match(chaining, /auditLifecycle:\s*'atomic-required'/)
  assert.match(chaining, /auditMaxBatchRecords:\s*(?:\d+|lifecycleBatchCap)/)
  assert.match(chaining, /failClosed:\s*true/)
  assert.match(chaining, /best-effort[\s\S]{0,200}(?:non-atomic|orphan|stale)/i)
  assert.match(chaining, /Background work must enter an authorized[\s\S]{0,100}`TenancyContext\.run\(\)`/)
  assert.doesNotMatch(chaining, /If your Prisma version is incompatible, extension creation throws immediately/)
  assert.doesNotMatch(chaining, /soft-delete` 0\.6\.0 does not expose/)
  assert.match(chaining, /prismaServiceToken: LIFECYCLE_PRISMA/)
  assert.match(chaining, /useFactory: \(prisma: PrismaService\) => prisma\.lifecycleClient/)
  assert.match(exampleSaas, /provide: EXTENDED_PRISMA/)
  assert.match(exampleSaas, /useFactory: \(prisma: PrismaService\) => prisma\.lifecycleClient/)
  assert.match(exampleSaas, /Import `PrismaModule` before registering `SoftDeleteModule`/)
  assert.ok(exampleSaas.indexOf('    PrismaModule,') < exampleSaas.indexOf('    SoftDeleteModule.forRoot({'))
  assert.match(troubleshooting, /withAuditTransaction\(\s*tenancyTransactionCallback\(/)
  assert.match(troubleshooting, /failClosed:\s*true/)
  assert.ok(dataSubject.indexOf('model DataSubjectRequest') < dataSubject.indexOf('new PrismaRequestStorage'))
  assert.match(dataSubject, /npx prisma generate/)
  assert.match(outbox, /constructor\(private readonly emailService: EmailService\)/)
  assert.match(outbox, /providers: \[OrderNotificationListener\]/)
  assert.match(
    asyncGuide,
    /import \{[^}]*OrderAcceptedOutboxEvent[^}]*OrderAcceptedWebhookEvent[^}]*\} from '\.\/order-events'/,
  )
  assert.match(asyncGuide, /const OrderJobsPublisher = createOutboxJobsPublisher\(\{/)
  assert.match(asyncGuide, /delivery: \{ mode: 'publisher' \}/)
  assert.match(asyncGuide, /import \{[\s\S]*?OutboxWorkerPrismaService[\s\S]*?WebhookPublisherPrismaService[\s\S]*?\} from '\.\/relay-data\.module'/)
  assert.match(jobsBridge, /createOutboxJobsPublisher\(\{/)
  assert.match(jobsBridge, /transport: JobsPublisher/)
  assert.match(jobsBridge, /uses the outbox record ID as both `jobId` and `idempotencyKey`/)
  assert.doesNotMatch(jobsBridge, /Direct package pairing is not included/)
})

test('the tenancy reference and audit lifecycle guide use the released callback', async () => {
  const [api, metadata, chaining, roadmap] = await Promise.all([
    read('api/tenancy/index.md'),
    read('api/tenancy/.generated.json'),
    read('guide/prisma-extension-chaining.md'),
    read('guide/adoption-roadmap.md'),
  ])
  const provenance = JSON.parse(metadata)
  assert.equal(provenance.version, packageCatalog.find(({ slug }) => slug === 'tenancy').version)
  assert.equal(provenance.tag, `v${provenance.version}`)
  const callback = api.split('<a id="api-tenancytransactioncallback"></a>')[1]?.split('\n<a id="api-')[0]
  assert.ok(callback, 'missing generated callback reference')
  assert.match(callback, /function tenancyTransactionCallback<TTx, TResult>\([\s\S]*?\(tx\) => Promise<TResult>/)
  assert.ok(callback.includes(`/blob/${provenance.commit}/src/prisma/tenancy-transaction.ts#`))
  assert.match(callback, /\$executeRaw[\s\S]*?1 runs the callback/)
  assert.match(callback, /0 reports a\s+conflicting tenant/)
  assert.match(callback, /any other result reports an invalid binding row count/)

  for (const guide of [chaining, roadmap]) {
    assert.match(guide, /\btenancy`?[@ ]0\.18\.0\b/i)
    assert.match(guide, /\baudit-log`?[@ ]0\.9\.1\b/i)
    assert.match(guide, /\bsoft-delete`?[@ ]0\.7\.7\b/i)
  }
  const application = Array.from(chaining.matchAll(/^```(?:ts|typescript)\n([\s\S]*?)^```/gm), match => match[1])
    .find(snippet => snippet.includes('class PrismaService'))
  assert.ok(application, 'missing PrismaService example')
  assert.match(application, /this\.tenantClient\s*=\s*this\.base\s*\.\$extends\(\s*createPrismaTenancyExtension\(/)
  const lifecycle = application.match(/this\.lifecycleClient\s*=\s*this\.base([\s\S]*?);/)?.[1]
  assert.ok(lifecycle, 'the lifecycle client must be built from the same base Prisma client')
  assert.deepEqual(Array.from(lifecycle.matchAll(/\.\$extends\(\s*(\w+)/g), match => match[1]), [
    'createAuditExtension', 'createPrismaSoftDeleteExtension',
  ])
  assert.match(application, /tenantResolver:\s*\(\)\s*=>\s*(?:this\.)?tenancyService\.getCurrentTenantOrThrow\(\)/)
  assert.match(application, /\.withAuditTransaction\(\s*tenancyTransactionCallback\(/)
  assert.doesNotMatch(application, /interactiveTransactionSupport:\s*true/)
})

test('jobs v0.3 documents restart-safe BullMQ delivery and explicit capability limits', async () => {
  const index = await read('packages/jobs/index.md')
  const backends = await read('packages/jobs/backends.md')
  const installation = await read('packages/jobs/installation.md')
  const testing = await read('packages/jobs/testing.md')
  const outboxBridge = await read('packages/jobs/outbox-bridge.md')
  const tenantFairness = await read('packages/jobs/tenant-fairness.md')
  const changelog = await read('changelog.md')
  const jobsDocs = `${index}\n${backends}\n${installation}`

  assert.doesNotMatch(jobsDocs, /queues opened by (?:this|the) (?:current )?producer instance only/i)
  assert.doesNotMatch(jobsDocs, /Arbitrary `metadata` is not stored in BullMQ job data/)
  assert.doesNotMatch(jobsDocs, /BullMQ failures normalize to `dead_letter`/)

  assert.match(index, /Declared job types are registered[\s\S]*?survive application restarts/)
  assert.match(
    backends,
    /Context, metadata, schedule, idempotency, dedupe, and backoff lineage are stored in a versioned job envelope and restored after restart/,
  )
  assert.match(
    installation,
    /\| `scheduledFor` \| `Date` \| Absolute target time on both backends; takes precedence over relative delay \|/,
  )
  assert.match(
    installation,
    /\| `metadata` \| `Record<string, unknown>` \| Stored with the job and included in lifecycle events on both backends \|/,
  )

  assert.match(backends, /\| Transition history \| Process lifetime \| — \|/)
  assert.match(backends, /\| Handler timeout \| Cooperative via `ctx\.signal` \| — \|/)
  assert.match(backends, /\| DLQ service helpers \| ✓ \| — \|/)
  assert.match(index, /pull\/manual-drain operations, and service-level DLQ helpers remain unavailable/)
  assert.match(index, /unsupported operations on BullMQ fails with `jobs_capability_unsupported`/)
  assert.match(index, /terminal failures have status `failed`/i)

  assert.match(index, /getRawQueue<import\('bullmq'\)\.Queue>\(jobType\)/)
  assert.match(index, /Explicit `jobId` values[\s\S]*?namespace-wide claim[\s\S]*?`jobs_identity_conflict`/)
  assert.match(index, /external producers are rejected with `jobs_backend_closed`/)

  assert.match(backends, /class ReportHandler[\s\S]*?@JobHandler\('sendReport'\)/)
  assert.match(backends, /providers: \[ReportHandler\]/)
  assert.match(backends, /enqueue from[\s\S]{0,100}external producers fails with `jobs_backend_closed`/)

  assert.match(testing, /`fake\.drain\(maxIterations\?\)` — alias of `drainUntilIdle\(\)`/)
  assert.match(testing, /Reaching the iteration cap with schedulable work rejects with `jobs_drain_limit_exceeded`/)
  assert.match(testing, /Future scheduled jobs and delayed retries remain queued/)
  assert.match(outboxBridge, /`PrismaService` is a class reference and must be exported by a `@Global\(\)` module/)
  assert.match(tenantFairness, /A weight of `0` receives no normal weighted-round credits/)
  assert.match(tenantFairness, /eligible for starvation\/minimum-share dispatch/)
  assert.match(outboxBridge, /durable only when `JobsService` uses the BullMQ backend/)
  assert.match(changelog, /BullMQ `\^5\.74\.1`/)
  assert.match(changelog, /`jobs_backend_closed`/)
  assert.match(changelog, /NestJS 10 or 11/)
  assert.match(index, /during Nest application bootstrap/)
  assert.match(index, /`onModuleInit\(\)` hook/)
  assert.match(index, /Request-scoped and transient handlers/)
  assert.match(index, /fail during bootstrap/)
  assert.match(installation, /`TestingModule\.compile\(\)` alone/)
  assert.match(installation, /does not begin job consumption/)
})

test('current releases retain tenancy safeguards and share Prisma 6/7 auth support', async () => {
  const tenancy = await Promise.all([
    read('packages/tenancy/index.md'),
    read('packages/tenancy/installation.md'),
    read('packages/tenancy/cli.md'),
    read('packages/tenancy/microservice.md'),
    read('packages/tenancy/non-http-resources.md'),
    read('packages/tenancy/migration.md'),
  ])
  const tenancyDocs = tenancy.join('\n')
  const apiKeysIndex = await read('packages/api-keys/index.md')
  const apiKeysInstallation = await read('packages/api-keys/installation.md')
  const rbacGuide = await read('guide/rbac-access-control.md')
  const changelog = await read('changelog.md')

  assert.equal(packageCatalog.find(({ slug }) => slug === 'tenancy')?.version, '0.18.0')
  assert.equal(packageCatalog.find(({ slug }) => slug === 'jobs')?.version, '0.4.2')
  assert.equal(packageCatalog.find(({ slug }) => slug === 'api-keys')?.version, '0.4.0')

  assert.match(tenancyDocs, /npx @nestarc\/tenancy doctor/)
  assert.match(tenancyDocs, /missingContext: \{ policy: 'warn' \}/)
  assert.match(tenancyDocs, /TenantResourceKey/)
  assert.match(tenancyDocs, /TenantSearch/)
  assert.match(tenancyDocs, /maxWait: 2_000/)
  assert.match(tenancyDocs, /0\.17\.0 removed `interactiveTransactionSupport`/)
  assert.match(tenancyDocs, /PgBouncer 1\.25\.2 transaction mode/)

  assert.match(apiKeysIndex, /Prisma 5\/6\/7/)
  assert.match(apiKeysInstallation, /\^5\.0\.0 \|\| \^6\.0\.0/)
  assert.doesNotMatch(apiKeysInstallation, /Prisma 7 is not yet in the supported range/)
  assert.match(rbacGuide, /cover NestJS 10, 11 and 12\.0\.1\+ within 12\.x, with Prisma 6\/7/)
  assert.doesNotMatch(rbacGuide, /No supported single-process four-package install yet/)

  assert.match(changelog, /### 0\.15\.0[\s\S]*?`tenancy doctor`/)
  assert.match(changelog, /## @nestarc\/api-keys[\s\S]*?### 0\.3\.1/)
  assert.match(changelog, /## @nestarc\/jobs[\s\S]*?### 0\.3\.1/)
})

test('async delivery guide documents the jobs 0.3 migration and shutdown boundaries', async () => {
  const asyncGuide = await read('guide/async-delivery-workflow.md')

  assert.match(asyncGuide, /compatibility covers the package envelope only/)
  assert.match(asyncGuide, /drain the old queue with the 0\.2 handler or deploy a temporary dual-read handler/)
  assert.match(asyncGuide, /context\.outboxEventId \?\? payload\.outboxEventId/)
  assert.match(asyncGuide, /adopted\/deduped v0\.2 BullMQ job[\s\S]*?keeps the attempts and backoff options/)
  assert.match(asyncGuide, /applies to newly created v0\.3 jobs/)
  assert.match(asyncGuide, /@nestjs\/schedule@\^5/)
  assert.match(asyncGuide, /dotted-namespace deployment[\s\S]*?dot-free namespace/)

  assert.match(asyncGuide, /`@nestarc\/jobs` 0\.4 starts backend close in `onModuleDestroy`/)
  assert.match(asyncGuide, /@nestarc\/outbox@0\.4\.1 @nestarc\/jobs@0\.4\.2/)
  const apiModule = asyncGuide.slice(asyncGuide.indexOf('class WebhookDeliveryShutdown'), asyncGuide.indexOf('export class OrdersApiModule'))
  assert.match(apiModule, /provide: OutboxEmitter/)
  assert.match(apiModule, /new OutboxEmitter\(\{/)
  assert.match(apiModule, /tenancy: \{ policy: 'required' \}/)
  assert.doesNotMatch(apiModule, /OutboxModule\.forRoot|polling:/)
  const relayBootstrap = asyncGuide.slice(asyncGuide.indexOf('// relay-jobs-process.module.ts'), asyncGuide.indexOf('void bootstrap();', asyncGuide.indexOf('// relay-jobs-process.module.ts')))
  const stop = relayBootstrap.indexOf('await app.get(OutboxPoller).stop({ timeoutMs: 30_000 })')
  const close = relayBootstrap.indexOf('await app.close()')
  const disconnect = relayBootstrap.indexOf('outboxPrisma.disconnect()')
  assert.ok(stop >= 0 && stop < close && close < disconnect)
  assert.doesNotMatch(relayBootstrap, /finally|enableShutdownHooks/)
  assert.match(relayBootstrap, /shutdownPromise = undefined/)
  assert.match(asyncGuide, /OUTBOX_SHUTDOWN_INCOMPLETE/)
  assert.match(asyncGuide, /keeps Jobs and Prisma open/)
  assert.match(asyncGuide, /disconnects its two Prisma clients only after all Nest lifecycle phases finish/)
  assert.match(asyncGuide, /publisher falls back to the event ID[\s\S]*?omitted `causationId` remains valid/)
  assert.match(asyncGuide, /Fairness controls fail with `jobs_fairness_misconfig`[\s\S]*?other unavailable BullMQ operations fail with `jobs_capability_unsupported`/)
  assert.match(asyncGuide, /v0\.2 did not persist arbitrary job metadata[\s\S]*?`metadata: undefined`/)
  assert.doesNotMatch(asyncGuide, /from the relay and handler fixtures/)
})

test('package matrix is static searchable Markdown generated from the catalog', async () => {
  const packagesIndex = await read('packages/index.md')
  const start = packagesIndex.indexOf(packageMatrixStart) + packageMatrixStart.length
  const end = packagesIndex.indexOf(packageMatrixEnd)
  const generated = packagesIndex.slice(start, end).replace(/^\n|\n$/g, '')

  assert.doesNotMatch(packagesIndex, /PackageMatrixSections/)
  assert.ok(start >= packageMatrixStart.length)
  assert.ok(end > start)
  assert.equal(`${generated}\n`, renderPackageMatrixMarkdown())
  assert.match(generated, /^### Foundation$/m)
  assert.match(generated, /Tenant context, PostgreSQL TEXT\/UUID RLS/)
})

test('llms.txt introduces Actions independently and indexes every SaaS package before the version guides', async () => {
  const llms = await read('public/llms.txt')
  const [overview] = llms.split(/^## @nestarc\//m)
  const [actions, saas] = overview.split('## Find a SaaS package by task')
  assert.match(actions, /^> .*@nestarc\/actions.*Preview/m)
  for (const target of [
    '/packages/actions/installation#first-read', '/packages/actions/approval#recover-a-lost-response',
    '/blog/nestjs-ai-agent-human-approval', '/ko/blog/nestjs-ai-agent-human-approval', '/api/actions/',
  ]) assert.ok(actions.includes('https://nestarc.dev' + target))
  assert.ok(saas.includes('https://nestarc.dev/getting-started#saas-api'))
  assert.ok(!saas.includes('[@nestarc/actions]'))
  const packageLinks = overview.matchAll(/^- .+ \[@nestarc\/([\w-]+)\]\(https:\/\/nestarc\.dev\/packages\/\1\/\)$/gm)
  const linkedSlugs = Array.from(packageLinks, ([, slug]) => slug).sort()
  assert.deepEqual(linkedSlugs, packageCatalog.map(({ slug }) => slug).sort())
})

test('catalog tables are keyboard focusable', async () => {
  const tableComponents = [
    'AdoptionPathTable.vue',
    'PackageMatrixTable.vue',
    'ToolCatalogTable.vue',
    'AdoptionPackageTable.vue',
    'ApiCatalogTable.vue',
    'RepositoryCatalogTable.vue',
    'PrismaCompatibilityTable.vue',
  ]

  for (const component of tableComponents) {
    assert.match(
      await read(`.vitepress/theme/components/${component}`),
      /<table[\s\S]*?tabindex="0"/,
      `${component} should expose its horizontal scroll region to keyboard users`,
    )
  }
})

test('language menu links the combined Korean Actions guide without changing hreflang pairs', () => {
  const install = 'packages/actions/installation.md'
  const approval = 'packages/actions/approval.md'
  const ko = 'ko/packages/actions/index.md'
  assert.equal(translatedRoutes[install], undefined)
  assert.equal(translatedRoutes[approval], undefined)
  assert.equal(translatedRoutes[ko].root, '/packages/actions/')
  assert.equal(localeSwitchLink(install, 'ko'), '/ko/packages/actions/#first-read')
  assert.equal(localeSwitchLink(install, 'ko', '#allow-one-report'), '/ko/packages/actions/#first-read')
  assert.equal(localeSwitchLink(ko, 'root', '#first-read'), '/packages/actions/installation#first-read')
  assert.equal(localeSwitchLink(approval, 'ko'), '/ko/packages/actions/#approved-writes')
  assert.equal(localeSwitchLink(approval, 'ko', '#prepare-postgresql'), '/ko/packages/actions/#approved-writes')
  assert.equal(localeSwitchLink(ko, 'root', '#approved-writes'), '/packages/actions/approval')
  for (const hash of ['#approval-binding', '#recover-a-lost-response']) {
    assert.equal(localeSwitchLink(approval, 'ko', hash), '/ko/packages/actions/' + hash)
    assert.equal(localeSwitchLink(ko, 'root', hash), '/packages/actions/approval' + hash)
  }
  assert.equal(localeSwitchLink(approval, 'ko', '#verify-the-workflow'), '/ko/blog/nestjs-ai-agent-human-approval#run-the-test')
  assert.equal(localeSwitchLink(approval, 'ko', '#retry-one-failed-delivery'), '/ko/guide/retry-failed-outbox-events#approved-retry')
  assert.equal(localeSwitchLink('api/actions/index.md', 'ko', '#actionsservice'), '/ko/packages/actions/#api-reference')
  assert.equal(localeSwitchLink(ko, 'root', '#api-reference'), '/api/actions/modules')
})

test('language menu preserves shared tasks and drops stale or unrelated fragments', () => {
  for (const hash of ['#agent-actions', '#saas-api']) {
    assert.equal(localeSwitchLink('getting-started.md', 'ko', hash), '/ko/getting-started' + hash)
    assert.equal(localeSwitchLink('ko/getting-started.md', 'root', hash), '/getting-started' + hash)
  }
  assert.equal(localeSwitchLink('packages/actions/index.md', 'ko', '#approval-example'), '/ko/packages/actions/#approval-example')
  assert.equal(localeSwitchLink('ko/packages/actions/index.md', 'root', '#saas-api'), '/packages/actions/')
  assert.equal(localeSwitchLink('packages/tenancy/index.md', 'ko', '#stale'), '/ko/packages/tenancy/')
  assert.equal(localeSwitchLink('support/index.md', 'ko', '#private'), '/ko/support/')
  assert.equal(localeSwitchLink('blog/hello-nestarc.md', 'ko', '#agent-actions'), undefined)
})

test('generated catalog surfaces preserve copy and API subpath navigation', async () => {
  const adoption = await read('.vitepress/theme/components/AdoptionStagePackages.vue')
  const apiTable = await read('.vitepress/theme/components/ApiCatalogTable.vue')
  const config = await read('.vitepress/config.mts')

  assert.match(adoption, /<button[\s\S]*?class="copy"[\s\S]*?:aria-label="[^"]*Copy install command[^"]*"/)
  assert.match(adoption, /@click\.stop="copyInstallCommand"/)
  assert.match(adoption, /await navigator\.clipboard\.writeText\(installCommand\)/)
  assert.match(adoption, /document\.execCommand\('copy'\)/)
  assert.match(apiTable, /`\/api\/\$\{pkg\.slug\}\/modules`/)
  assert.match(config, /sidebar\['\/api\/'\]/)
  assert.match(config, /Public Modules/)
})

test('adoption matrix reports package-level setup changes accurately', () => {
  for (const slug of ['safe-response', 'soft-delete', 'audit-log']) {
    const item = packageCatalog.find((candidate) => candidate.slug === slug)
    assert.ok(item, `${slug} should exist in the package catalog`)
    assert.match(item.requiresCodeChanges, /^Yes \(/)
  }
})

test('audit-log 0.9 adoption keeps published identity and transaction boundaries explicit', async () => {
  const auditLog = packageCatalog.find((candidate) => candidate.slug === 'audit-log')
  const [introduction, installation, automatic, manual, migration, quickstart, adoption] = await Promise.all([
    read('packages/audit-log/index.md'),
    read('packages/audit-log/installation.md'),
    read('packages/audit-log/auto-tracking.md'),
    read('packages/audit-log/manual-logging.md'),
    read('packages/audit-log/migration.md'),
    read('packages/audit-log/quickstart.md'),
    read('packages/audit-log/adoption.md'),
  ])
  assert.equal(auditLog?.version, '0.9.1')
  assert.equal(auditLog?.supportStatus, 'Supported')
  assert.match(`${auditLog?.homeSummary.en} ${auditLog?.solves}`, /atomic-required/)
  assert.match(introduction, /quickstart/)
  assert.match(introduction, /adoption/)
  assert.match(installation, /defineAuditConfig/)
  assert.match(installation, /actorExtractionStage:\s*'interceptor'/)
  assert.match(installation, /actorRequired/)
  assert.match(automatic, /withAuditTransaction/)
  assert.match(automatic, /createManyAndReturn/)
  assert.match(automatic, /updateManyAndReturn/)
  assert.match(automatic, /best-effort[\s\S]*?(?:orphan|stale)/i)
  assert.match(manual, /log\([\s\S]*?, tx\)/)
  assert.match(manual, /catch|caught/i)
  assert.match(manual, /withManualTransaction/)
  assert.match(manual, /strictManualValidation/)
  assert.match(manual, /maxMetadataBytes/)
  assert.match(manual, /INSERT completion, not commit/)
  assert.match(migration, /\^22\.23\.4 \|\| \^24\.22\.1/)
  assert.match(migration, /Upgrade soft-delete from 0\.7\.6 to 0\.7\.7 first/)
  assert.match(migration, /0\.6[\s\S]*0\.7/)
  assert.match(quickstart, /audit-log-0\.9\.1\.zip/)
  assert.match(quickstart, /smoke:manual/)
  assert.match(quickstart, /rollback/i)
  assert.match(adoption, /metadata\.role/)
  assert.match(adoption, /changes\.role/)
  assert.match(adoption, /authoriz/i)
  const provenance = JSON.parse(await read('api/audit-log/.generated.json'))
  assert.equal(provenance.version, '0.9.1')
  assert.equal(provenance.tag, 'v0.9.1')
  const api = await read('api/audit-log/index.md')
  assert.match(api, /createOutboxAuditDelivery/)
  assert.match(api, /AuditDeliveryAdapter/)
  assert.match(api, /AUDIT_OUTBOX_EVENT_TYPE/)
  assert.match(api, /defineAuditConfig/)
  assert.match(api, /actorRequired/)
  assert.match(api, /actorExtractionStage/)
  assert.match(api, /withManualTransaction/)
  assert.match(api, /strictManualValidation/)
  assert.match(api, /maxMetadataBytes/)
  assert.match(api, /onAuditOperation/)
  assert.match(api, /inspectSqlServerAuditStorage/)
  const sqlServer = await read('packages/audit-log/sql-server.md')
  assert.match(sqlServer, /provider: 'sqlserver'/)
  assert.match(sqlServer, /SELECT permission/)
  assert.match(sqlServer, /DATETIME2\(7\)/)
  assert.match(sqlServer, /automatic tracking, Outbox delivery, scan\/export, retention, and partitioning are\s+unsupported/)
})

test('coordinated audit-log and soft-delete releases stay aligned', async () => {
  const softDelete = packageCatalog.find((candidate) => candidate.slug === 'soft-delete')
  const changelog = await read('changelog.md')
  const introduction = await read('blog/hello-nestarc.md')
  const installation = await read('packages/soft-delete/installation.md')
  const cascade = await read('packages/soft-delete/cascade.md')
  const restorePurge = await read('packages/soft-delete/restore-purge.md')
  const auditRelease = changelog.match(/## @nestarc\/audit-log[\s\S]*?### 0\.5\.0([\s\S]*?)### 0\.4\.1/)?.[1]
  const softRelease = changelog.match(/## @nestarc\/soft-delete[\s\S]*?### 0\.7\.0([\s\S]*?)### 0\.6\.0/)?.[1]

  assert.equal(softDelete?.version, '0.7.7')
  assert.equal(softDelete?.supportStatus, 'Supported')
  assert.match(softDelete?.dependsOn ?? '', /audit-log/)
  assert.match(softDelete?.dependsOn ?? '', /tenancy/)
  assert.match(softDelete?.dependsOn ?? '', /@nestjs\/event-emitter/)

  assert.match(changelog, /## @nestarc\/audit-log[\s\S]*?### 0\.5\.0[\s\S]*?### 0\.4\.1[\s\S]*?### 0\.4\.0/)
  assert.ok(auditRelease)
  assert.match(auditRelease, /Node\.js 22\.13\+/)
  assert.match(auditRelease, /NestJS 12\.0\.1\+/)
  assert.match(auditRelease, /experimentalTxAudit/)
  assert.match(auditRelease, /rejected thenables/)
  assert.match(changelog, /## @nestarc\/soft-delete[\s\S]*?### 0\.7\.2[\s\S]*?### 0\.7\.0[\s\S]*?### 0\.6\.0/)
  assert.match(changelog, /0\.7\.1[\s\S]{0,220}\^0\.4\.1 \|\| \^0\.5\.0/)
  assert.ok(softRelease)
  assert.match(softRelease, /tenancy → audit-log → soft-delete/)
  assert.match(softRelease, /auditMaxBatchRecords/)
  assert.match(changelog, /at the time of this release[\s\S]{0,180}soft-delete` 0\.6\.0/i)

  assert.match(introduction, /reviewed: 2026-09-05/)
  assert.match(introduction, /`@nestarc\/audit-log` \| 0\.5\.0/)
  assert.match(introduction, /`@nestarc\/soft-delete` \| 0\.7\.2/)

  assert.match(installation, /User: \{ tableName: 'User' \}/)
  assert.match(installation, /Post: \{ tableName: 'Post' \}/)
  assert.doesNotMatch(installation, /User: \{ tableName: 'users' \}/)
  assert.match(installation, /useFactory: \(prisma: PrismaService\) => prisma\.lifecycleClient/)
  assert.match(installation, /owner\.withAuditTransaction\(tenancyTransactionCallback\(/)
  assert.match(installation, /withTenantAuditTransaction\(\(tx\) =>[\s\S]{0,120}tx\.user\.delete/)
  assert.match(installation, /withTenantAuditTransaction\(\(\) =>[\s\S]{0,120}this\.softDelete\.restore/)
  assert.match(cascade, /auditLifecycle:\s*'atomic-required'/)
  assert.match(cascade, /\.withTenantAuditTransaction\(\(tx\) =>\s*tx\.user\.delete\(/)
  assert.match(cascade, /\.withTenantAuditTransaction\(\(\) =>\s*softDelete\.restore\(/)
  assert.match(restorePurge, /this\.tenancyContext\.run\(tenantId/)
  assert.match(restorePurge, /private readonly tenancyContext = new TenancyContext\(\)/)
  assert.doesNotMatch(restorePurge, /private readonly tenancyContext: TenancyContext/)
  assert.match(restorePurge, /this\.tenantDirectory\.listActiveTenantIds\(\)/)
})

test('audit-log exports and retention preserve durable checkpoint safety', async () => {
  const streamingExport = await read('packages/audit-log/streaming-export.md')
  const durableStreams = await read('packages/audit-log/durable-streams.md')
  const retention = await read('packages/audit-log/retention.md')

  assert.match(streamingExport, /AuditService\.scan\(\)[\s\S]{0,180}oldest-first[\s\S]{0,180}high-watermark/i)
  assert.match(streamingExport, /Persist the high-watermark before the first external delivery/)
  assert.match(streamingExport, /Advance the checkpoint only after[\s\S]{0,80}acknowledged/)
  assert.match(streamingExport, /Exactly one export scope is required:[^\n]*`tenantId`[^\n]*`allTenants: true`/)

  assert.match(durableStreams, /AuditStreamRunner[\s\S]{0,180}at-least-once semantics/)
  assert.match(durableStreams, /does\s+not launch a\s+background scheduler or elect a worker/)
  assert.match(durableStreams, /Keep `scan` configuration[\s\S]{0,180}immutable for a `streamId`/)
  assert.match(durableStreams, /sink interface does not receive that\s+signal/)
  assert.match(durableStreams, /checkpoint only after a sink ACK or idempotent terminal DLQ write/)
  assert.match(durableStreams, /At-least-once, not exactly-once/)

  assert.match(retention, /requiredCheckpoints/)
  assert.match(retention, /rejects the call[\s\S]{0,160}`olderThan`[\s\S]{0,160}checkpoint timestamp/)
  assert.match(retention, /required stream with no checkpoint a hard block/)
})

test('P0 SEO articles preserve the current soft-delete and audit-log contracts', async () => {
  const softDelete = await read('blog/prisma-soft-delete-done-right.md')
  const auditLog = await read('blog/nestjs-audit-log-without-refactoring.md')

  assert.match(softDelete, /reviewed: 2027-01-01/)
  assert.match(softDelete, /versionScope: "@nestarc\/soft-delete 0\.7\.7/)
  assert.match(softDelete, /CREATE UNIQUE INDEX users_email_active_unique/)
  assert.match(softDelete, /WHERE "deletedAt" IS NULL/)
  assert.match(softDelete, /prisma\.client\.user\.delete/)
  assert.match(softDelete, /dmmf: prismaDmmf/)
  assert.match(softDelete, /softDelete\.restore\('User', \{ id: \+id \}\)/)
  assert.match(softDelete, /softDelete\.purge\('User', \{\s+olderThan: cutoff/)
  assert.match(softDelete, /User: \{ tableName: 'User' \}/)
  assert.match(softDelete, /useFactory: \(prisma: PrismaService\) => prisma\.client/)
  assert.match(softDelete, /tenancyTransactionCallback\(tenancyService, work\)/)
  assert.match(softDelete, /tenantResolver:\s*\(\) => tenancyService\.getCurrentTenantOrThrow\(\)/)
  assert.doesNotMatch(softDelete, /interactiveTransactionSupport:\s*true/)
  assert.doesNotMatch(softDelete, /@@unique\(\[email, deletedAt\]\)\n}/)
  assert.doesNotMatch(softDelete, /softDeleteService\.softDelete/)

  assert.match(auditLog, /NestJS Audit Log Code Example/)
  assert.match(auditLog, /reviewed: 2026-12-18/)
  assert.match(auditLog, /versionScope: "@nestarc\/audit-log 0\.9\.1/)
  assert.match(auditLog, /applyAuditTableSchema/)
  assert.match(auditLog, /readonly base = new PrismaClient/)
  assert.match(auditLog, /createAuditedClient/)
  assert.match(auditLog, /defineAuditConfig/)
  assert.match(auditLog, /consistency:\s*'atomic-required'/)
  assert.match(auditLog, /prisma: prisma\.base/)
  assert.match(auditLog, /prismaModule/)
  assert.match(auditLog, /actorExtractor: \(req\)/)
  assert.match(auditLog, /this\.prisma\.client\.withAuditTransaction\(\(tx\) =>[\s\S]{0,160}tx\.user\.update/)
  assert.match(auditLog, /base-client mutation is not audited/)
  assert.match(auditLog, /\/packages\/audit-log\/quickstart/)
  assert.match(auditLog, /\/packages\/audit-log\/adoption/)

})

test('SEO articles preserve current package contracts and measured claims', async () => {
  const featureFlag = await read('blog/nestjs-feature-flags-without-external-services.md')
  const overrides = await read('packages/feature-flag/tenant-overrides.md')
  const rollout = await read('packages/feature-flag/rollout.md')
  const pagination = await read('blog/cursor-vs-offset-pagination-prisma.md')
  const idempotency = await read('blog/nestjs-idempotency-implementation-broken.md')
  const tenancy = await read('blog/nestjs-multi-tenancy-pitfalls.md')
  const safeResponse = await read('blog/nestjs-api-response-format-you-wont-regret.md')

  assert.match(featureFlag, /Prisma 7"/)
  assert.match(featureFlag, /attributes\s+JSONB NOT NULL/)
  assert.match(featureFlag, /four layers/)
  assert.match(featureFlag, /1\.17ms/)
  assert.match(featureFlag, /29\.2x speedup/)
  assert.doesNotMatch(featureFlag, /Prisma 5\/6\/7|6-layer|1\.30ms|32x speedup/)

  assert.match(overrides, /attributes: \{ tenantId: 'tenant-1' \}/)
  assert.match(overrides, /priority: 10/)
  assert.doesNotMatch(overrides, /setOverride\('MY_FLAG', \{\s+tenantId:/)
  assert.match(rollout, /four-layer cascade/)
  assert.match(rollout, /Best override whose attributes all match/)
  assert.doesNotMatch(rollout, /6-layer cascade/)

  assert.match(pagination, /Offset — page 100 \| 2\.61ms/)
  assert.match(pagination, /Cursor — deep page \(sort by id\) \| \*\*0\.58ms\*\*/)
  assert.match(pagination, /offset cases sort by `createdAt` and include an exact count/)
  assert.match(pagination, /ID cursor cases sort by `id` and omit the count/)
  assert.doesNotMatch(pagination, /about 78% faster than deep offset/)
  assert.doesNotMatch(pagination, /Offset shows no degradation|0\.98ms|17\.56ms/)

  assert.match(idempotency, /not an exactly-once guarantee/)
  assert.match(idempotency, /handler takes 90 seconds/)
  assert.doesNotMatch(idempotency, /Runs at most once/)

  assert.match(tenancy, /createPrismaTenancyExtension\(tenancyService\)/)
  assert.match(tenancy, /default validator accepts UUID tenant IDs/)
  assert.match(tenancy, /tenancyContext\.run/)
  assert.match(tenancy, /provides `withTenant\(\)`/)
  assert.doesNotMatch(tenancy, /runWithTenant|provides `setTenant\(\)`/)

  assert.match(safeResponse, /requestId: true/)
  assert.match(safeResponse, /meta: \{ pagination: \{ page, totalPages/)
  assert.match(safeResponse, /defaults are disabled/)
})

test('SEO metadata remains route-reactive and excludes generated changelogs', async () => {
  const config = await read('.vitepress/config.mts')
  const metadata = await read('.vitepress/seo-metadata.mjs')

  assert.match(config, /api\/\*\*\/CHANGELOG\.md/)
  assert.match(config, /docs\/seo-reports\/\*\*/)
  assert.match(config, /frontmatter:[\s\S]*head:[\s\S]*headForPage\(resolvedPageData\)/)
  assert.match(config, /transformHead\(\{ pageData \}\)[\s\S]*pageData\.isNotFound/)
  assert.match(metadata, /pageData\.isNotFound/)
  assert.match(metadata, /noindex, nofollow/)
  assert.match(metadata, /mainEntityOfPage/)
  assert.match(metadata, /og:image/)
  assert.match(metadata, /sameAs/)
  assert.match(config, /editorialLastUpdatedForPage/)
  assert.match(config, /editorialLastmod\.get\(itemPath\) \?\? withContentDependencies\(itemPath, item\.lastmod\)/)
})

test('standalone installation guides pin the current registry versions', async () => {
  for (const slug of ['api-keys', 'rbac']) {
    const { version } = packageCatalog.find(item => item.slug === slug)
    const source = await read(`packages/${slug}/installation.md`)
    assert.ok(source.split('\n').includes(`npm install --save-exact --strict-peer-deps @nestarc/${slug}@${version}`))
  }
})

test('each published package has a reproducible install, with matching Prisma pins when required', async () => {
  const { guideInstalls } = await import('../scripts/guide-example/installs.mjs')
  const guides = guideInstalls()
  assert.deepEqual(guides['getting-started.md'], guides['ko/getting-started.md'])
  for (const slug of ['inbox', 'rag']) {
    assert.deepEqual(guides[`packages/${slug}/installation.md`], guides[`ko/packages/${slug}/index.md`])
  }
  assert.equal(guides['packages/safe-response/installation.md'].dependencies['@nestjs/swagger'], '11.4.8')
  assert.equal(guides['packages/jobs/installation.md'].dependencies['@nestarc/outbox'], undefined)
  assert.equal(guides['packages/jobs/outbox-bridge.md'].dependencies['@nestarc/outbox'], '0.4.1')
  assert.equal(guides['packages/outbox/installation.md'].dependencies['@nestarc/outbox'], '0.5.0')
  assert.deepEqual(guides['packages/rbac/installation.md (Prisma 6)'], guides['packages/rbac/prisma-storage.md'])
  assert.equal(guides['guide/example-saas-api.md'].dependencies['@nestarc/soft-delete'], '0.7.7')
})

test('local search keeps descriptive headings searchable and honors frontmatter exclusions', () => {
  const html = '<h1 id="original">Human approval <a class="header-anchor" href="#original"></a></h1>'
  const md = { render: () => html }
  const page = { relativePath: 'packages/actions/index.md' }
  const indexed = renderForSearch('', page, md)
  assert.match(indexed, /@nestarc\/actions <a class="header-anchor" href="#original"/)
  assert.match(indexed, /Human approval/)
  assert.equal(renderForSearch('', { ...page, frontmatter: { search: false } }, md), '')
  assert.equal(renderForSearch('', { relativePath: 'about.md' }, md), html)
})

test('development search replaces edited headings and respects the original publication boundary', async () => {
  const [{ devAssets }, { default: MiniSearch }] = await Promise.all([
    import('../.vitepress/dev-assets.mts'), import('minisearch'),
  ])
  const plugin = devAssets()
  const options = { fields: ['title', 'titles', 'text'], storeFields: ['title', 'titles'] }
  const initial = new MiniSearch(options)
  initial.add({ id: '/faq#old', title: 'Original', titles: [], text: 'Previous content' })
  initial.add({ id: '/about#origin', title: 'About', titles: [], text: 'History' })
  const source = 'export default ' + JSON.stringify(JSON.stringify(initial))
  const config = { root: rootDir, vitepress: { pages: ['faq.md', 'about.md', 'hidden.md'] } }
  const server = { config, moduleGraph: { getModuleById() {} } }
  const edit = (file, read) => plugin.handleHotUpdate({ file: path.join(rootDir, file), read, server, modules: [] })
  const search = () => {
    const output = plugin.transform(source, '/@localSearchIndexroot')
    return MiniSearch.loadJSON(JSON.parse(output.slice('export default '.length)), options)
  }
  await edit('README.md', () => assert.fail('excluded source should not be read'))
  await edit('hidden.md', () => '# Hidden\n\nUnlisted')
  await edit('faq.md', () => '# FAQ\n\nIntroduction\n\n## Current\n\nAnswers')
  assert.equal(search().search('Previous').length, 0)
  assert.equal(search().search('Unlisted').length, 0)
  assert.equal(search().search('History')[0].id, '/about#origin')
  assert.equal(search().search('Answers')[0].id, '/faq#current')
  assert.deepEqual(search().search('Answers')[0].titles, ['FAQ'])
  await edit('faq.md', () => '---\nsearch: false\n---\n# FAQ\n\nAnswers')
  assert.equal(search().search('Answers').length, 0)
  assert.equal(plugin.transform(source, '/assets/page.js'), undefined)
})

test('API search includes package symbols without indexing methods and parameter headings', () => {
  const html = '<h1 id="pkg">Package</h1><h2 id="classes">Classes</h2>' +
    '<h3 id="actionsservice">ActionsService <a href="#actionsservice">&ZeroWidthSpace;</a></h3>' +
    '<h4 id="methods">Methods</h4><h5 id="execute">execute()</h5><h6 id="params">Parameters</h6>'
  const sections = splitGeneratedApiForSearch('/site/api/actions/index.md', html)
  assert.deepEqual(sections.map(s => s.anchor), ['pkg', 'classes', 'actionsservice'])
  assert.deepEqual(sections[2].titles, ['Actions API', 'ActionsService'])
  const other = splitGeneratedApiForSearch('C:\\site\\api\\tenancy\\index.md',
    html.replace('ActionsService', 'TenancyService').replaceAll('actionsservice', 'tenancyservice'))
  assert.deepEqual(other.map(s => s.anchor), ['pkg', 'classes', 'tenancyservice'])
  assert.deepEqual(other[2].titles, ['tenancy API', 'TenancyService'])
  assert.equal(splitGeneratedApiForSearch('/site/packages/actions/index.md', html), undefined)
})

test('new API pages use their initial date before their first commit', () => {
  const lastUpdated = contentDependencyDates(rootDir)
  assert.equal(lastUpdated('/api/rag/', undefined), undefined)
  assert.equal(lastUpdated('/api/rag/', NaN), undefined)
})

test('a redirect-only deployment retains the earlier document date in a shallow checkout', async (t) => {
  const origin = await mkdtemp(path.join(tmpdir(), 'nestarc-doc-history-'))
  t.after(() => rm(origin, { recursive: true, force: true }))
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  git(origin, 'init', '--quiet')
  git(origin, 'config', 'user.name', 'Test')
  git(origin, 'config', 'user.email', 'test@example.invalid')
  git(origin, 'config', 'commit.gpgsign', 'false')
  await writeFile(path.join(origin, 'guide.md'), '# Guide\n')
  git(origin, 'add', 'guide.md')
  git(origin, 'commit', '--quiet', '--date=2026-01-01T12:00:00Z', '-m', 'Publish guide')
  await writeFile(path.join(origin, '_redirects'), '/old /guide 301\n')
  git(origin, 'add', '_redirects')
  git(origin, 'commit', '--quiet', '--date=2026-02-01T12:00:00Z', '-m', 'Redirect an alias')

  const checkout = path.join(origin, 'checkout')
  git(origin, 'clone', '--quiet', '--depth=1', pathToFileURL(origin).href, checkout)
  const guideDate = () => git(checkout, 'log', '-1', '--format=%as', '--', 'guide.md')
  assert.equal(guideDate(), '2026-02-01')
  prepareContentHistory(checkout)
  assert.equal(guideDate(), '2026-01-01')
  assert.equal(git(checkout, 'rev-parse', 'HEAD'), git(origin, 'rev-parse', 'HEAD'))
})

test('September upgrades document breaking migrations and new admission boundaries', async () => {
  const [outbox, outboxFlow, jobs, keys, rbac, english, korean] = await Promise.all([
    read('packages/outbox/installation.md'),
    read('packages/outbox/how-it-works.md'),
    read('packages/jobs/backends.md'),
    read('packages/api-keys/installation.md'),
    read('packages/rbac/guards-permissions.md'),
    read('getting-started.md'),
    read('ko/getting-started.md'),
  ])
  assert.match(outbox, /upgrade-to-current\.sql/)
  assert.match(outbox, /Old\/new pollers must not overlap/)
  assert.match(outbox, /tenantProvider: OutboxTenantContextProvider/)
  assert.doesNotMatch(outbox, /tenancy: \{ provider:/)
  assert.match(outbox, /page\.records/)
  assert.match(outbox, /result\.outcome/)
  assert.match(outboxFlow, /no global, aggregate, partition, or batch FIFO guarantee/)
  assert.match(jobs, /role: 'producer'/)
  assert.match(jobs, /role: 'worker'/)
  assert.match(jobs, /poolSize: 1/)
  assert.match(jobs, /JobsShutdownError/)
  assert.match(jobs, /pruneTerminal\(\{ producersStopped: true \}\)/)
  assert.match(keys, /TypeScript to 5\.3\+/)
  assert.match(keys, /'rotated'` or `'not_rotatable'/)
  assert.match(keys, /ApiKeySummary\[\]/)
  assert.match(rbac, /request\.apiKey` is canonical/)
  assert.match(rbac, /HTTP-only/)
  for (const document of [english, korean]) {
    assert.match(document, /\^22\.23\.4/)
    assert.match(document, /AS RESTRICTIVE/)
    assert.match(document, /NULLIF\(current_setting\('app\.current_tenant', true\), ''\) IS NOT NULL/)
  }
})

test('tenancy guides preserve authentication, RLS, and identifier boundaries', async () => {
  const index = await read('packages/tenancy/index.md')
  const installation = await read('packages/tenancy/installation.md')
  const extractors = await read('packages/tenancy/extractors.md')
  const hooks = await read('packages/tenancy/lifecycle-hooks.md')
  const caching = await read('packages/tenancy/caching.md')
  const benchmark = await read('packages/tenancy/benchmark.md')
  const agent = await read('packages/tenancy/agent-guide.md')
  const llms = await read('public/llms.txt')

  assert.doesNotMatch(index, /one line|zero.overhead|before every query|skip RLS|Node\.js >= 20/i)
  assert.match(index, /\^22\.23\.4 \|\| \^24\.22\.1/)
  assert.ok(installation.indexOf('### 4. Use it') < installation.indexOf('## Extension Options'))
  assert.match(installation, /removes the tenant field from `upsert\.update`/)
  assert.match(installation, /nested writes are not traversed/)
  assert.match(installation, /does not make a required tenant field optional/)
  const bootstrap = [...extractors.matchAll(/^```(?:typescript|ts)\n([\s\S]*?)^```/gm)]
    .map(([, code]) => code)
    .find((code) => code.includes('NestFactory.create('))
  assert.ok(bootstrap, 'Include the runnable authentication bootstrap sequence')
  const register = bootstrap.search(/^\s*\w+\.use\([^\n]*(?:auth|session)/im)
  const initialize = bootstrap.search(/^\s*(?:await\s+)?\w+\.(?:init|listen)\s*\(/m)
  assert.ok(register >= 0 && initialize > register, 'Register authentication before the first app.init() or app.listen()')
  assert.doesNotMatch(extractors, /imported before `TenancyModule`, it will run first|req\.user\?\./)
  assert.match(extractors, /From \*\*0\.16\.1\*\*[\s\S]*?falls back to `request\.url`/)
  for (const heading of ['## Path Parameter', '## Composite (Fallback Chain)']) {
    const section = extractors.slice(extractors.indexOf(heading)).split('\n## ')[0]
    assert.match(section, /validateTenantId:/)
  }
  assert.match(extractors, /typeof cookies\.tenant_id === 'string'/)
  assert.match(hooks, /response as TenancyResponse & Response/)
  assert.doesNotMatch(hooks, /res\.status\(401\)\.json/)
  assert.match(caching, /@CacheTTL\(60_000\)/)
  assert.match(caching, /@CacheTTL\(300_000\)/)
  assert.match(benchmark, /--allow-fixture-reset --output/)
  assert.match(benchmark, /raw timing samples/)
  assert.doesNotMatch(benchmark, /2\.372ms|1\.779ms|overhead \(avg\):/)
  const tenancyVersion = packageCatalog.find(({ slug }) => slug === 'tenancy').version
  assert.ok(agent.includes(`@nestarc/tenancy ${tenancyVersion}`))
  assert.ok(llms.includes(`## @nestarc/tenancy ${tenancyVersion}\n`))
  assert.match(agent, /npm ls @nestarc\/tenancy/)
  assert.match(agent, /doctor --json/)
  assert.match(llms, /https:\/\/nestarc\.dev\/packages\/tenancy\/agent-guide/)
  assert.match(llms, /not a ranking or citation signal/)
})

test('Pagination and Idempotency releases link matching English, Korean and generated references', async () => {
  const [history, agents] = await Promise.all(['changelog.md', 'public/llms.txt'].map(read))
  for (const [slug, version, page, hash, terms] of [
    ['pagination', '0.4.0', 'installation', '#upgrading-to-0-4-0', ['$extends', 'delegate.count({ where })']],
    ['idempotency', '1.2.0', 'migration', '#upgrade-to-1-2-0', ['requireIdempotencyLease', 'withLeaseInTransaction']],
  ]) {
    const en = 'packages/' + slug + '/' + page
    const ko = 'ko/packages/' + slug + '/'
    const [english, korean, metadata, modules] = await Promise.all([
      en + '.md', ko + 'index.md', 'api/' + slug + '/.generated.json', 'api/' + slug + '/modules.md',
    ].map(read))
    assert.equal(packageCatalog.find(pkg => pkg.slug === slug).version, version)
    assert.equal(JSON.parse(metadata).tag, 'v' + version)
    assert.ok(modules.includes('@nestarc/' + slug + '@' + version))
    assert.ok(history.includes('[' + slug + '](#nestarc-' + slug + ') | [' + version + ']'))
    assert.ok(agents.includes('## @nestarc/' + slug + ' ' + version + '\n'))
    for (const term of terms) {
      for (const doc of [english, korean, agents]) assert.ok(doc.includes(term), 'Missing ' + term)
    }
    assert.equal(localeSwitchLink(en + '.md', 'ko', hash), '/' + ko + hash)
    assert.equal(localeSwitchLink(ko + 'index.md', 'root', hash), '/' + en + hash)
  }
  const pagination = await read('api/pagination/index.md')
  assert.match(pagination, /id="api-countquery"[\s\S]*?Promise<number>[\s\S]*?CountDelegate/)
  assert.match(pagination, /PaginateDelegate/)
  const root = await read('api/idempotency/index.md')
  for (const id of ['requireidempotencylease', 'idempotencylease', 'idempotencyleaselosterror']) {
    assert.ok(root.includes('id="api-' + id + '"'))
  }
  const postgres = await read('api/idempotency/postgres.md')
  for (const id of ['withlease', 'withleaseintransaction', 'postgresleasetransaction']) {
    assert.ok(postgres.includes('id="api-' + id + '"'))
  }
})

test('Inbox guides install the published release with and without Tenancy 0.18', async () => {
  const [overview, install, operations, korean, migration, koTenancy, metadata, history, agents] = await Promise.all([
    'packages/inbox/index.md', 'packages/inbox/installation.md', 'packages/inbox/operations.md',
    'ko/packages/inbox/index.md', 'packages/tenancy/migration.md', 'ko/packages/tenancy/index.md',
    'api/inbox/.generated.json', 'changelog.md', 'public/llms.txt',
  ].map(read))
  const { version } = packageCatalog.find(pkg => pkg.slug === 'inbox')
  const api = JSON.parse(metadata)
  assert.equal(api.version, version)
  assert.equal(api.tag, 'v' + version)
  assert.ok(history.includes('https://github.com/nestarc/inbox/releases/tag/' + api.tag))
  assert.ok(agents.includes('## @nestarc/inbox ' + version))
  for (const page of [install, korean]) {
    assert.ok(page.includes('npm install @nestarc/inbox@' + version))
  }
  for (const page of [overview, install, migration, koTenancy]) {
    assert.ok(page.includes('#tenancy-018)'))
  }
  for (const page of [operations, korean]) {
    const setup = page.split('{#tenancy-018}')[1]?.split(/^## /m)[0]
    assert.ok(setup, 'Explain the Tenancy integration in both languages')
    assert.ok(setup.includes('^0.16.2 || ^0.18.0'))
    assert.ok(setup.includes('0.17.x'))
    assert.ok(setup.includes(`npm install --strict-peer-deps --save-exact @nestarc/inbox@${version} @nestarc/tenancy@0.18.0`))
    assert.ok(setup.includes('inject: [TenancyContext, TenancyService]'))
    assert.ok(setup.includes('createInboxTenancyContext({ context, tenancy })'))
    for (const detail of ['new TenancyContext()', 'context.tx', 'NOBYPASSRLS', 'npm run test:tenancy']) {
      assert.ok(page.includes(detail), 'Missing Inbox integration guidance for ' + detail)
    }
  }
  for (const page of [overview, install, operations, korean, migration, koTenancy, agents]) {
    assert.doesNotMatch(page, /nestarc-inbox-0\.2\.2\.tgz|[Uu]nreleased Inbox 0\.2\.2|Inbox 0\.2\.2 (?:local candidate|후보|미배포)/)
    assert.doesNotMatch(page, /nestarc\/inbox\/(?:tree|blob)\/v0\.2\.2\/docs\//)
  }
  const hash = '#tenancy-018'
  for (const file of ['getting-started.md', 'ko/getting-started.md', 'public/llms.txt']) {
    const page = await read(file)
    const target = file.startsWith('ko/') ? '/ko/packages/inbox/' : '/packages/inbox/operations'
    assert.ok(page.includes(target + hash), 'Missing Inbox compatibility link in ' + file)
  }
  assert.equal(localeSwitchLink('packages/inbox/operations.md', 'ko', hash), '/ko/packages/inbox/' + hash)
  assert.equal(localeSwitchLink('ko/packages/inbox/index.md', 'root', hash), '/packages/inbox/operations' + hash)
})

test('Tenancy migration guidance matches the published API and both quickstarts', async () => {
  const { version } = packageCatalog.find(pkg => pkg.slug === 'tenancy')
  const [api, migration, korean, agents, englishStart, koreanStart, history] = await Promise.all([
    'api/tenancy/index.md', 'packages/tenancy/migration.md', 'ko/packages/tenancy/index.md',
    'public/llms.txt', 'getting-started.md', 'ko/getting-started.md', 'changelog.md',
  ].map(read))
  assert.doesNotMatch(api, /interactiveTransactionSupport/)
  for (const name of ['TenancySpan', 'TenancySpanAttributes', 'TenancySpanContext', 'TenancyTraceState']) {
    assert.ok(api.includes('id="api-' + name.toLowerCase() + '"'), 'Missing public type ' + name)
  }
  const upgrade = migration.split('## Upgrade to 0.17.0\n')[1]
  const agentGuide = agents.split('## @nestarc/tenancy ')[1]?.split('\n## ')[0]
  for (const page of [upgrade, korean, agentGuide]) {
    for (const term of ['interactiveTransactionSupport', 'tenancyTransaction(', 'tenancyTransactionCallback(',
      'TenancyContext', 'skipLibCheck: false', '^0.16.0', '^0.16.2', '0.7.7', '^0.18.0']) {
      assert.ok(page?.includes(term), 'Missing Tenancy migration detail ' + term)
    }
  }
  for (const page of [englishStart, koreanStart]) {
    assert.ok(page.includes('npm install --save-exact @nestarc/tenancy@' + version))
    assert.ok(page.includes('nestjs-tenancy/tree/v' + version + '/examples/quickstart'))
    assert.ok(page.includes('#upgrade-to-0-17-0'))
  }
  assert.ok(history.includes('[tenancy](#nestarc-tenancy) | [' + version + ']'))
  const hash = '#upgrade-to-0-17-0'
  assert.equal(localeSwitchLink('packages/tenancy/migration.md', 'ko', hash), '/ko/packages/tenancy/' + hash)
  assert.equal(localeSwitchLink('ko/packages/tenancy/index.md', 'root', hash), '/packages/tenancy/migration' + hash)
})

test('tenancy installation checks the generated policy file before applying it', async () => {
  const installation = await read('packages/tenancy/installation.md')
  const commands = Array.from(installation.matchAll(/^```bash\n([\s\S]*?)^```/gm), match => match[1])
    .join('\n').split(/&&|\n/).map(command => command.trim())
  const generate = commands.indexOf('npx @nestarc/tenancy init')
  const check = commands.indexOf('npx @nestarc/tenancy check')
  const apply = commands.findIndex(command => /^psql\b.*-f\s+tenancy-setup\.sql\b/.test(command))
  assert.ok(generate >= 0 && generate < check && check < apply,
    'Use init, check, and then apply its tenancy-setup.sql in the installation instructions')
  for (const file of ['tenancy-setup.sql', 'tenancy.module-setup.ts']) {
    assert.ok(commands.slice(generate + 1, check).includes(`test -s ${file}`), `Check that init produced ${file}`)
  }
})

test('tenancy installation keeps the root client inside its scoped transaction provider', async () => {
  const installation = await read('packages/tenancy/installation.md')
  const examples = Array.from(installation.matchAll(/^```(?:ts|typescript)\n([\s\S]*?)^```/gm), match => match[1])
  const provider = examples.find(code => code.includes('class PrismaService'))
  assert.ok(provider, 'Show the PrismaService used by request handlers')
  assert.match(provider, /private readonly base\s*:\s*PrismaClient/)
  assert.match(provider, /tenancyTransaction\(\s*this\.base\s*,\s*this\.tenancyService\s*,/)
  const callers = examples.filter(code => code !== provider).join('\n')
  assert.match(callers, /\.withTenantTransaction\(async \(tx\)/)
  assert.doesNotMatch(callers, /\bprisma\.base\b/)
})

test('Korean tenancy readers have a direct link to the English agent guide', async () => {
  const korean = await read('ko/packages/tenancy/index.md')
  assert.match(korean, /\[[^\]\n]+\]\(\/packages\/tenancy\/agent-guide\)/)
})


test('the tenancy JWT guide distinguishes numeric time checks from authentication', async () => {
  const extractors = await read('packages/tenancy/extractors.md')
  const jwt = extractors.split(/^## JWT Claim\s*$/m)[1]?.split(/^## /m)[0]
  assert.ok(jwt, 'Keep the JWT extractor contract in its usage guide')
  for (const term of [/\bexp\b/, /\bnbf\b/, /\b(?:numeric|number|NumericDate)\b/i, /signature/i, /issuer/i, /audience/i]) {
    assert.match(jwt, term)
  }
  assert.doesNotMatch(jwt, /does\s+(?:\*\*)?not(?:\*\*)?\s+verify[^.\n]*\bor expiry\b/i)
})

test('the tenancy guide illustrates authorizing a tenant selected with a verified session', async () => {
  const extractors = await read('packages/tenancy/extractors.md')
  const examples = [...extractors.matchAll(/^```(?:typescript|ts)\n([\s\S]*?)^```/gm)]
  const sessionExample = examples.some(([, code]) =>
    /cookies?/i.test(code) && /session/i.test(code) && /tenant/i.test(code)
    && /(?:verif|authenticat|requireSession|validateSession)\w*\s*\(/i.test(code)
    && /(?:\.(?:includes|has)|\w*(?:member|authori[sz])\w*)\s*\(/i.test(code))
  assert.ok(sessionExample, 'Show session verification and membership authorization for the selected tenant in the cookie example')
})

test('the tenancy cache guide explains handling responses that vary by user permissions', async () => {
  const caching = await read('packages/tenancy/caching.md')
  const sections = caching.split(/^#{2,3} /m)
  const hasGuidance = sections.some((section) =>
    /tenant/i.test(section) && /\b(?:users?|principals?|roles?|permissions?|personalized)\b/i.test(section)
    && /getBaseCacheKey|(?:skip|disable|omit|avoid|opt out of) (?:response )?cach(?:e|ing)|do not cache/i.test(section))
  assert.ok(hasGuidance, 'Explain how to skip caching personalized responses or scope their base key to the verified caller')
})

test('feature-flag consumer docs describe released fixes and rollout upgrade behavior', async () => {
  const [landing, install, agent, cache, custom, admin, benchmark, llms, config] = await Promise.all([
    'packages/feature-flag/index.md',
    'packages/feature-flag/installation.md',
    'packages/feature-flag/agent-guide.md',
    'packages/feature-flag/cache-adapters.md',
    'packages/feature-flag/custom-backends.md',
    'packages/feature-flag/admin-api.md',
    'packages/feature-flag/benchmark.md',
    'public/llms.txt',
    '.vitepress/config.mts',
  ].map(read))

  assert.match(landing, /published release documented here is \*\*0\.6\.0\*\*/)
  assert.match(landing, /existing partial-rollout assignments can change/)
  assert.match(agent, /Invocation `options\.bucketBy` \| Not available \| Selects the bucket attribute ahead of registry and flag metadata; explicit `targetingKey` still wins/)
  assert.match(agent, /createOpenFeatureBooleanProvider\(\)/)
  assert.match(agent, /npm ls @nestarc\/feature-flag/)
  assert.match(agent, /`evaluateAll\(\)` returns active stored flags only, propagates errors/)
  assert.match(install, /migrate dev --name add-feature-flags --create-only/)
  assert.match(install, /moduleFormat = "cjs"/)
  assert.match(install, /FeatureFlagModule\.forRootAsync\(\{\s+imports: \[PrismaModule\]/)
  assert.match(install, /useExisting: FeatureFlagConfigService/)
  assert.match(install, /exports: \[FeatureFlagConfigService\]/)
  assert.match(install, /Expected: HTTP \*\*200\*\*/)
  assert.match(custom, /Use the `repository` and `tenantContextProvider` options introduced in \*\*0\.6\.0\*\*/)
  assert.match(custom, /updateOverride\(id, input: UpdateOverrideInput\)/)
  assert.doesNotMatch(custom, /provide: FEATURE_FLAG_REPOSITORY|provide: TENANT_CONTEXT_PROVIDER/)
  assert.match(admin, /"attributes": \{ "tenantId": "tenant-beta" \}/)
  assert.doesNotMatch(admin, /-d '\{\s+"tenantId"/)
  assert.match(cache, /does not guarantee an immediate, globally consistent switch/)
  assert.match(benchmark, /51 active flags/)
  assert.match(benchmark, /historical reported measurements/i)
  assert.doesNotMatch(landing + cache + benchmark, /zero external dependencies|invalidate their cache immediately|constant-time|TTL is optimal/)
  assert.match(llms, /https:\/\/nestarc\.dev\/packages\/feature-flag\/agent-guide/)
  assert.match(config, /Agent Usage Guide', link: '\/packages\/feature-flag\/agent-guide'/)
})
