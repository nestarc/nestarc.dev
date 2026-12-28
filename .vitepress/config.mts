import { defineConfig } from 'vitepress'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { checkConsolePolicyPage, checkConsolePolicySources, configureConsolePolicyMarkdown } from './console-policy-guard.mjs'
import { configureApiMarkdown } from './api-page.mjs'
import { renderForSearch, splitGeneratedApiForSearch } from './local-search.mjs'
import { packageLink } from './package-locales.mjs'
import { protectPackageVersions } from './package-version-html.mjs'
import { contentDependencyDates, prepareContentHistory } from './content-history.mjs'
import {
  packageCatalog,
  packageNavGroups,
  toolCatalog,
} from '../data/package-catalog.mjs'
import {
  editorialLastUpdatedForPage,
  headForPage,
  metadataForPage,
  siteDescriptions,
} from './seo-metadata.mjs'

function blogEditorialLastmods() {
  const lastmods = new Map<string, string>()

  for (const blogDir of ['blog', 'ko/blog']) {
    for (const entry of readdirSync(blogDir, { withFileTypes: true })) {
      if (!entry.isFile() || entry.name === 'index.md' || !entry.name.endsWith('.md')) continue
      const source = readFileSync(path.join(blogDir, entry.name), 'utf8')
      const reviewed = source.match(/^reviewed:\s*["']?(\d{4}-\d{2}-\d{2})["']?\s*$/m)?.[1]
      if (reviewed) lastmods.set(`/${blogDir}/${entry.name.slice(0, -3)}`, reviewed)
    }
  }

  return lastmods
}

const policyPreview = process.env.NESTARC_POLICY_PREVIEW === '1'
checkConsolePolicySources((route: string) =>
  statSync(path.resolve(route.slice(1), 'index.md'), { throwIfNoEntry: false })?.isFile(), policyPreview)
// Static files bypass transformPageData, including in a preview.
for (const prefix of ['', 'ko/']) {
  if (existsSync(path.resolve('public', prefix + 'products/outbox-console/legal'))) {
    throw new Error('Outbox Console policies cannot be served from public/.')
  }
}

const editorialLastmod = blogEditorialLastmods()
// VitePress reads Git dates during Markdown rendering and again for the sitemap.
// Restore history before either step, including when the host calls vitepress directly.
if (process.env.NODE_ENV === 'production') prepareContentHistory(process.cwd())
const withContentDependencies = contentDependencyDates(process.cwd())

function buildPackagesNav(locale: 'en' | 'ko') {
  return [
    ...(locale === 'ko' ? [{ text: '한국어 핵심 가이드', link: '/ko/packages/' }] : []),
    { text: locale === 'ko' ? '전체 패키지 비교 (영문)' : 'Overview', link: '/packages/' },
    ...packageNavGroups.map((group) => ({
      text: locale === 'ko' ? group.labelKo : group.label,
      items: packageCatalog
        .filter((item) => group.categories.includes(item.category))
        .map((item) => packageLink(item.slug, locale)),
    })),
  ]
}

function buildToolingNav(locale: 'en' | 'ko') {
  return [
    { text: locale === 'ko' ? '개요' : 'Overview', link: '/tools/' },
    ...toolCatalog.map((item) => ({
      text: item.slug,
      link: `/tools/${item.slug}/`,
    })),
  ]
}

const packagesNav = buildPackagesNav('en')
const packagesNavKo = buildPackagesNav('ko')
const toolingNav = buildToolingNav('en')
const toolingNavKo = buildToolingNav('ko')

type SidebarItem = { text: string; link: string }
type SidebarGroup = { text: string; items: SidebarItem[] }

function productLinks(locale: 'en' | 'ko') {
  const ko = locale === 'ko'
  const base = ko ? '/ko' : ''
  return [
    { text: ko ? '제품 목록' : 'All products', link: base + '/products/' },
    { text: 'Outbox Console', link: base + '/products/outbox-console/' },
  ]
}

const sidebar: Record<string, SidebarGroup[]> = {
  '/products/': [{ text: 'Products', items: productLinks('en') }],
  '/ko/products/': [{ text: '제품', items: productLinks('ko') }],
  '/packages/': [
    {
      text: 'Packages',
      items: [
        { text: 'Overview', link: '/packages/' },
        { text: 'Adoption Roadmap', link: '/guide/adoption-roadmap' },
      ],
    },
  ],
  '/packages/tenancy/': [
    {
      text: 'tenancy',
      items: [
        { text: 'Introduction', link: '/packages/tenancy/' },
        { text: 'Installation', link: '/packages/tenancy/installation' },
        { text: 'Agent Guide', link: '/packages/tenancy/agent-guide' },
        { text: 'Extractors', link: '/packages/tenancy/extractors' },
        { text: 'Lifecycle Hooks', link: '/packages/tenancy/lifecycle-hooks' },
        { text: 'Microservice Propagation', link: '/packages/tenancy/microservice' },
        { text: 'Non-HTTP Resources', link: '/packages/tenancy/non-http-resources' },
        { text: 'Tenant-Aware Caching', link: '/packages/tenancy/caching' },
        { text: 'CLI', link: '/packages/tenancy/cli' },
        { text: 'Testing', link: '/packages/tenancy/testing' },
        { text: 'Migration Guide', link: '/packages/tenancy/migration' },
        { text: 'Benchmark', link: '/packages/tenancy/benchmark' },
      ],
    },
  ],
  '/packages/safe-response/': [
    {
      text: 'safe-response',
      items: [
        { text: 'Introduction', link: '/packages/safe-response/' },
        { text: 'Installation', link: '/packages/safe-response/installation' },
        { text: 'Response Format', link: '/packages/safe-response/response-format' },
        { text: 'Pagination', link: '/packages/safe-response/pagination' },
        { text: 'Error Codes', link: '/packages/safe-response/error-codes' },
        { text: 'Swagger', link: '/packages/safe-response/swagger' },
        { text: 'Benchmark', link: '/packages/safe-response/benchmark' },
      ],
    },
  ],
  '/packages/audit-log/': [
    {
      text: 'audit-log',
      items: [
        { text: 'Introduction', link: '/packages/audit-log/' },
        { text: 'Run the Example', link: '/packages/audit-log/quickstart' },
        { text: 'Add to an Existing App', link: '/packages/audit-log/adoption' },
        { text: 'Installation', link: '/packages/audit-log/installation' },
        { text: 'Auto Tracking', link: '/packages/audit-log/auto-tracking' },
        { text: 'Manual Logging', link: '/packages/audit-log/manual-logging' },
        { text: 'Atomic Outbox Delivery', link: '/packages/audit-log/atomic-outbox' },
        { text: 'SQL Server', link: '/packages/audit-log/sql-server' },
        { text: 'Query API', link: '/packages/audit-log/query-api' },
        { text: 'Streaming Export', link: '/packages/audit-log/streaming-export' },
        { text: 'Durable Streams', link: '/packages/audit-log/durable-streams' },
        { text: 'Retention & Partitioning', link: '/packages/audit-log/retention' },
        { text: 'Benchmark', link: '/packages/audit-log/benchmark' },
        { text: 'Migration to 0.9', link: '/packages/audit-log/migration' },
        { text: 'Agent Guide', link: '/packages/audit-log/agent-guide' },
      ],
    },
  ],
  '/packages/feature-flag/': [
    {
      text: 'feature-flag',
      items: [
        { text: 'Introduction', link: '/packages/feature-flag/' },
        { text: 'Installation & Quickstart', link: '/packages/feature-flag/installation' },
        { text: 'Agent Usage Guide', link: '/packages/feature-flag/agent-guide' },
        { text: 'Guard & Decorator', link: '/packages/feature-flag/guard-decorator' },
        { text: 'Rollout', link: '/packages/feature-flag/rollout' },
        { text: 'Attribute Overrides', link: '/packages/feature-flag/tenant-overrides' },
        { text: 'Cache Adapters', link: '/packages/feature-flag/cache-adapters' },
        { text: 'Admin API', link: '/packages/feature-flag/admin-api' },
        { text: 'Custom Backends', link: '/packages/feature-flag/custom-backends' },
        { text: 'Benchmark', link: '/packages/feature-flag/benchmark' },
      ],
    },
  ],
  '/packages/soft-delete/': [
    {
      text: 'soft-delete',
      items: [
        { text: 'Introduction', link: '/packages/soft-delete/' },
        { text: 'Installation', link: '/packages/soft-delete/installation' },
        { text: 'Relation Filters', link: '/packages/soft-delete/relation-filters' },
        { text: 'Cascade', link: '/packages/soft-delete/cascade' },
        { text: 'Restore & Purge', link: '/packages/soft-delete/restore-purge' },
        { text: 'Decorators', link: '/packages/soft-delete/decorators' },
        { text: 'Events', link: '/packages/soft-delete/events' },
        { text: 'Upgrade to 0.6', link: '/packages/soft-delete/release-0.6' },
        { text: 'v0.5 Changes & Fixes', link: '/packages/soft-delete/release-0.5' },
        { text: 'Benchmark', link: '/packages/soft-delete/benchmark' },
      ],
    },
  ],
  '/packages/pagination/': [
    {
      text: 'pagination',
      items: [
        { text: 'Introduction', link: '/packages/pagination/' },
        { text: 'Installation', link: '/packages/pagination/installation' },
        { text: 'Offset vs Cursor', link: '/packages/pagination/offset-vs-cursor' },
        { text: 'Filters & Sorting', link: '/packages/pagination/filters-sorting' },
        { text: 'Swagger', link: '/packages/pagination/swagger' },
        { text: 'Benchmark', link: '/packages/pagination/benchmark' },
      ],
    },
  ],
  '/ko/packages/pagination/': [
    {
      text: 'pagination',
      items: [
        { text: '목록 API에 페이지네이션 적용하기', link: '/ko/packages/pagination/' },
        { text: '0.4.0으로 업그레이드하기', link: '/ko/packages/pagination/#upgrading-to-0-4-0' },
        { text: '오프셋과 커서 비교 (영문)', link: '/packages/pagination/offset-vs-cursor' },
        { text: '필터와 정렬 (영문)', link: '/packages/pagination/filters-sorting' },
        { text: 'API 참조', link: '/api/pagination/modules' },
      ],
    },
  ],
  '/packages/idempotency/': [
    {
      text: 'idempotency',
      items: [
        { text: 'Introduction', link: '/packages/idempotency/' },
        { text: 'Installation', link: '/packages/idempotency/installation' },
        { text: 'How It Works', link: '/packages/idempotency/how-it-works' },
        { text: 'Storage Adapters', link: '/packages/idempotency/storage' },
        { text: 'Migration Guide', link: '/packages/idempotency/migration' },
        { text: 'Benchmark', link: '/packages/idempotency/benchmark' },
      ],
    },
  ],
  '/ko/packages/idempotency/': [
    {
      text: 'idempotency',
      items: [
        { text: 'HTTP 요청의 멱등성', link: '/ko/packages/idempotency/' },
        { text: '1.2.0으로 업그레이드하기', link: '/ko/packages/idempotency/#upgrade-to-1-2-0' },
        { text: 'PostgreSQL 쓰기 보호 (영문)', link: '/packages/idempotency/storage#guard-postgresql-writes' },
        { text: '마이그레이션 (영문)', link: '/packages/idempotency/migration' },
        { text: 'API 참조', link: '/api/idempotency/modules' },
      ],
    },
  ],
  '/packages/inbox/': [
    {
      text: 'inbox',
      items: [
        { text: 'Introduction', link: '/packages/inbox/' },
        { text: 'Installation', link: '/packages/inbox/installation' },
        { text: 'Message Processing', link: '/packages/inbox/processing' },
        { text: 'Testing Handlers', link: '/packages/inbox/testing' },
        { text: 'Recovery & Operations', link: '/packages/inbox/operations' },
      ],
    },
  ],
  '/ko/packages/inbox/': [
    {
      text: 'inbox',
      items: [
        { text: '한국어 개요', link: '/ko/packages/inbox/' },
        { text: '설치 (English)', link: '/packages/inbox/installation' },
        { text: '메시지 처리 (English)', link: '/packages/inbox/processing' },
        { text: '핸들러 테스트 (English)', link: '/packages/inbox/testing' },
        { text: '복구와 운영 (English)', link: '/packages/inbox/operations' },
        { text: 'API 참조', link: '/api/inbox/' },
      ],
    },
  ],
  '/packages/outbox/': [
    {
      text: 'outbox',
      items: [
        { text: 'Introduction', link: '/packages/outbox/' },
        { text: 'Installation', link: '/packages/outbox/installation' },
        { text: 'Agent Usage Guide', link: '/packages/outbox/agent-guide' },
        { text: 'How It Works', link: '/packages/outbox/how-it-works' },
        { text: 'Emitting Events', link: '/packages/outbox/emitting-events' },
        { text: 'Handling Events', link: '/packages/outbox/handling-events' },
        { text: 'Retry & Backoff', link: '/packages/outbox/retry-backoff' },
        { text: 'Transport Adapters', link: '/packages/outbox/transports' },
        { text: 'Benchmark', link: '/packages/outbox/benchmark' },
      ],
    },
  ],
  '/packages/webhook/': [
    {
      text: 'webhook',
      items: [
        { text: 'Introduction', link: '/packages/webhook/' },
        { text: 'Self-hosting', link: '/packages/webhook/self-hosting' },
        { text: 'Installation', link: '/packages/webhook/installation' },
        { text: 'Agent Usage Guide', link: '/packages/webhook/agent-guide' },
        { text: 'How It Works', link: '/packages/webhook/how-it-works' },
        { text: 'Sending Events', link: '/packages/webhook/sending-events' },
        { text: 'Endpoint Management', link: '/packages/webhook/endpoint-management' },
        { text: 'Delivery Logs', link: '/packages/webhook/delivery-logs' },
        { text: 'Retry & Circuit Breaker', link: '/packages/webhook/retry-circuit-breaker' },
        { text: 'Operations & Data Lifecycle', link: '/packages/webhook/operations' },
        { text: 'Security', link: '/packages/webhook/security' },
        { text: 'Custom Adapters', link: '/packages/webhook/custom-adapters' },
      ],
    },
  ],
  '/packages/api-keys/': [
    {
      text: 'api-keys',
      items: [
        { text: 'Introduction', link: '/packages/api-keys/' },
        { text: 'Installation', link: '/packages/api-keys/installation' },
        { text: 'Key Format', link: '/packages/api-keys/key-format' },
        { text: 'Guards & Scopes', link: '/packages/api-keys/guards-scopes' },
        { text: 'Environments', link: '/packages/api-keys/environments' },
        { text: 'IP Allowlists', link: '/packages/api-keys/ip-allowlists' },
        { text: 'User Key Rotation', link: '/packages/api-keys/user-key-rotation' },
        { text: 'Pepper Rotation', link: '/packages/api-keys/pepper-rotation' },
        { text: 'Lifecycle & Context', link: '/packages/api-keys/lifecycle-context' },
        { text: 'Metrics & Testing', link: '/packages/api-keys/metrics-testing' },
        { text: 'Errors & Logging', link: '/packages/api-keys/errors-logging' },
        { text: 'Benchmark', link: '/packages/api-keys/benchmark' },
      ],
    },
  ],
  '/packages/rbac/': [
    {
      text: 'rbac',
      items: [
        { text: 'Introduction', link: '/packages/rbac/' },
        { text: 'Installation', link: '/packages/rbac/installation' },
        { text: 'Typed Permissions & Strict Mode', link: '/packages/rbac/typed-permissions' },
        { text: 'Guards & Permissions', link: '/packages/rbac/guards-permissions' },
        { text: 'Prisma Storage', link: '/packages/rbac/prisma-storage' },
        { text: 'Integrations', link: '/packages/rbac/integrations' },
        { text: 'Testing', link: '/packages/rbac/testing' },
        { text: 'Migration: 0.1 to 0.2', link: '/packages/rbac/migration-0.2' },
      ],
    },
  ],
  '/packages/data-subject/': [
    {
      text: 'data-subject',
      items: [
        { text: 'Introduction', link: '/packages/data-subject/' },
        { text: 'Installation', link: '/packages/data-subject/installation' },
        { text: 'Policy Model', link: '/packages/data-subject/policy-model' },
        { text: 'Export & Erase', link: '/packages/data-subject/export-erase' },
        { text: 'Events & Hooks', link: '/packages/data-subject/events-hooks' },
        { text: 'Execution & Recovery', link: '/packages/data-subject/execution' },
        { text: 'Migration to 0.3', link: '/packages/data-subject/migration' },
        { text: 'Errors', link: '/packages/data-subject/errors' },
        { text: 'Benchmark', link: '/packages/data-subject/benchmark' },
      ],
    },
  ],
  '/packages/jobs/': [
    {
      text: 'jobs',
      items: [
        { text: 'Introduction', link: '/packages/jobs/' },
        { text: 'Installation', link: '/packages/jobs/installation' },
        { text: 'Backends', link: '/packages/jobs/backends' },
        { text: 'Tenant Fairness', link: '/packages/jobs/tenant-fairness' },
        { text: 'Context Propagation', link: '/packages/jobs/context-propagation' },
        { text: 'Outbox Integration', link: '/packages/jobs/outbox-bridge' },
        { text: 'Testing', link: '/packages/jobs/testing' },
        { text: 'Benchmark', link: '/packages/jobs/benchmark' },
      ],
    },
  ],
  '/packages/actions/': [
    {
      text: '@nestarc/actions',
      items: [
        { text: 'Introduction', link: '/packages/actions/' },
        { text: 'Install and Run a Read', link: '/packages/actions/installation' },
        { text: 'Role Change Lab', link: '/guide/actions-role-change' },
        { text: 'Approval and Recovery', link: '/packages/actions/approval' },
        { text: 'When Approval Rights Change', link: '/blog/nestjs-ai-agent-human-approval' },
        { text: 'PostgreSQL Adapter', link: '/api/actions/postgres' },
      ],
    },
  ],
  '/ko/packages/actions/': [
    {
      text: '@nestarc/actions',
      items: [
        { text: '작업 제안과 승인', link: '/ko/packages/actions/' },
        { text: '설치와 첫 조회', link: '/ko/packages/actions/#first-read' },
        { text: '역할 변경 실습', link: '/ko/guide/actions-role-change' },
        { text: '역할 변경 승인하기', link: '/ko/packages/actions/#approved-writes' },
        { text: '권한 재발급과 기존 승인', link: '/ko/packages/actions/#approval-binding' },
        { text: '응답이 끊겼을 때', link: '/ko/packages/actions/#recover-a-lost-response' },
        { text: '승인 권한을 되찾은 사례', link: '/ko/blog/nestjs-ai-agent-human-approval' },
        { text: '승인과 복구 (영문)', link: '/packages/actions/approval' },
        { text: 'API 참조 (영문)', link: '/api/actions/modules' },
      ],
    },
  ],
  '/ko/packages/audit-log/': [
    {
      text: '@nestarc/audit-log',
      items: [
        { text: '감사 로그', link: '/ko/packages/audit-log/' },
        { text: '실행 예제 (영문)', link: '/packages/audit-log/quickstart' },
        { text: 'Outbox 연동 (영문)', link: '/packages/audit-log/atomic-outbox' },
        { text: 'API 참조 (영문)', link: '/api/audit-log/' },
      ],
    },
  ],
  '/packages/rag/': [
    {
      text: 'rag',
      items: [
        { text: 'Introduction', link: '/packages/rag/' },
        { text: 'Installation', link: '/packages/rag/installation' },
      ],
    },
  ],
  '/ko/packages/rag/': [
    {
      text: 'rag',
      items: [
        { text: '한국어 개요', link: '/ko/packages/rag/' },
        { text: '설치 (English)', link: '/packages/rag/installation' },
        { text: 'API 참조 (English)', link: '/api/rag/' },
      ],
    },
  ],
  '/tools/': [
    {
      text: 'Tooling',
      items: [
        { text: 'Overview', link: '/tools/' },
        { text: 'mcp-guard', link: '/tools/mcp-guard/' },
      ],
    },
  ],
  '/tools/mcp-guard/': [
    {
      text: 'mcp-guard',
      items: [
        { text: 'Tooling Overview', link: '/tools/' },
        { text: 'Introduction', link: '/tools/mcp-guard/' },
      ],
    },
  ],
  '/guide/': [
    {
      text: 'Guide',
      items: [
        { text: 'Overview', link: '/guide/' },
        { text: 'Adoption Roadmap', link: '/guide/adoption-roadmap' },
      ],
    },
    {
      text: 'AI Agent Actions',
      items: [
        { text: 'Start with Actions', link: '/packages/actions/' },
        { text: 'Run a Scoped Read', link: '/packages/actions/installation#first-read' },
        { text: 'Role Change Lab', link: '/guide/actions-role-change' },
        { text: 'Approve a Role Change', link: '/packages/actions/approval' },
        { text: 'Recover a Lost Response', link: '/packages/actions/approval#recover-a-lost-response' },
        { text: 'Retry an Approved Failure', link: '/guide/retry-failed-outbox-events#approved-retry' },
      ],
    },
    {
      text: 'SaaS Guides',
      items: [
        { text: 'SaaS Quickstart', link: '/getting-started#saas-api' },
        { text: 'Choosing Tenant Isolation', link: '/guide/nestjs-prisma-tenant-isolation' },
        { text: 'Prisma RLS Check in CI', link: '/guide/prisma-rls-check' },
        { text: 'Multi-tenant SaaS API', link: '/guide/multi-tenant-saas' },
        { text: 'Audit Trail', link: '/guide/audit-trail' },
        { text: 'Role-Based Access', link: '/guide/rbac-access-control' },
        { text: 'Feature Flag Rollouts', link: '/guide/feature-flags-rollout' },
        { text: 'Async Delivery Workflow', link: '/guide/async-delivery-workflow' },
        { text: 'Retry Failed Outbox Events', link: '/guide/retry-failed-outbox-events' },
        { text: 'Prisma 7 Setup', link: '/guide/prisma-7' },
        { text: 'Prisma Extension Chaining', link: '/guide/prisma-extension-chaining' },
        { text: 'Quick Start: safe-response', link: '/guide/safe-response-quick-start' },
        { text: 'Quick Start: pagination', link: '/guide/pagination-quick-start' },
        { text: 'Example: SaaS API', link: '/guide/example-saas-api' },
        { text: 'Troubleshooting', link: '/guide/troubleshooting' },
      ],
    },
  ],
  '/ko/guide/': [
    {
      text: '가이드',
      items: [
        { text: '가이드 개요', link: '/ko/guide/' },
        { text: '도입 로드맵', link: '/ko/guide/adoption-roadmap' },
      ],
    },
    {
      text: 'AI 에이전트 작업',
      items: [
        { text: 'Actions 시작하기', link: '/ko/packages/actions/' },
        { text: '조회 권한 확인하기', link: '/ko/packages/actions/#first-read' },
        { text: '역할 변경 실습', link: '/ko/guide/actions-role-change' },
        { text: '역할 변경 승인하기', link: '/ko/packages/actions/#approved-writes' },
        { text: '응답이 끊겼을 때', link: '/ko/packages/actions/#recover-a-lost-response' },
        { text: '승인한 실패 건만 재시도하기', link: '/ko/guide/retry-failed-outbox-events#approved-retry' },
      ],
    },
    {
      text: 'SaaS 가이드',
      items: [
        { text: '고객사 격리 방식 선택', link: '/ko/guide/nestjs-prisma-tenant-isolation' },
        { text: 'CI에서 Prisma RLS 검사', link: '/ko/guide/prisma-rls-check' },
        { text: '멀티테넌트 API 만들기', link: '/ko/getting-started#saas-api' },
        { text: '한국어 핵심 패키지', link: '/ko/packages/' },
        { text: '아웃박스 전송 실패 복구', link: '/ko/guide/retry-failed-outbox-events' },
        { text: '전체 SaaS 가이드 (영문)', link: '/guide/#saas-guides' },
      ],
    },
  ],
}

for (const item of packageCatalog) {
  const packageSidebar = sidebar[`/packages/${item.slug}/`]
  if (!packageSidebar) {
    throw new Error(`Missing package sidebar for ${item.slug}`)
  }

  const apiLink = `/api/${item.slug}/`
  for (const group of packageSidebar) {
    group.items = group.items.filter((sidebarItem) => sidebarItem.link !== apiLink)
  }

  if (item.apiStatus === 'Generated' || item.apiStatus === 'Curated') {
    packageSidebar[0].items.push({ text: 'API Reference', link: apiLink })
  }
}

sidebar['/api/'] = packageCatalog.map((item) => ({
  text: `@nestarc/${item.slug}`,
  items: [
    { text: 'Overview', link: `/api/${item.slug}/` },
    ...(existsSync(path.resolve('api', item.slug, 'modules.md'))
      ? [{ text: 'Public Modules', link: `/api/${item.slug}/modules` }]
      : []),
  ],
}))

for (const item of toolCatalog) {
  const sidebarKey = `/tools/${item.slug}/`
  if (!sidebar[sidebarKey]) {
    sidebar[sidebarKey] = [
      {
        text: item.slug,
        items: [
          { text: 'Tooling Overview', link: '/tools/' },
          { text: 'Introduction', link: sidebarKey },
        ],
      },
    ]
  }
}

export default defineConfig({
  markdown: {
    config(md) {
      configureApiMarkdown(md)
      if (policyPreview) configureConsolePolicyMarkdown(md)
    },
  },
  transformHtml: protectPackageVersions,
  vite: {
    resolve: {
      alias: [
        {
          find: /^\.\.\/composables\/langs$/,
          replacement: path.resolve('.vitepress/theme/composables/langs.ts'),
        },
        {
          find: /^\.\/composables\/langs$/,
          replacement: path.resolve('.vitepress/theme/composables/langs.ts'),
        },
      ],
    },
  },
  title: 'nestarc',
  description: siteDescriptions.en,
  cleanUrls: true,
  lastUpdated: true,
  srcExclude: [
    'README.md',
    // Retain both language archives for checksum verification and isolated previews only.
    ...(policyPreview ? [] : ['**/products/outbox-console/legal/v1/**']),
    '.notes/**',
    'docs/SEO_DIRECTION.md',
    'docs/seo-reports/**',
    '**/.notes/**',
    '**/seo-reports/**',
    '**/SEO_DIRECTION.md',
    '**/handover.md',
    '**/p2-support-proposal.md',
    '**/market-positioning-roadmap.md',
    'docs/superpowers/**',
    'examples/**',
    'scripts/**',
    'api/**/README.md',
    'api/**/LICENSE.md',
    'api/**/CHANGELOG.md',
    'api/**/_media/**',
    'api/**/_media.md',
  ],

  sitemap: {
    hostname: 'https://nestarc.dev',
    lastmodDateOnly: true,
    transformItems(items) {
      const initialLastmod = new Map([
        ['/guide/actions-role-change', '2026-12-20'],
        ['/ko/guide/actions-role-change', '2026-12-20'],
        ['/guide/nestjs-prisma-tenant-isolation', '2026-12-28'],
        ['/ko/guide/nestjs-prisma-tenant-isolation', '2026-12-28'],
        ['/guide/prisma-rls-check', '2026-12-28'],
        ['/ko/guide/prisma-rls-check', '2026-12-28'],
        ['/products/', '2026-12-12'],
        ['/ko/products/', '2026-12-12'],
        ['/products/outbox-console/', '2026-12-12'],
        ['/ko/products/outbox-console/', '2026-12-12'],
        ['/support/', '2026-12-12'],
        ['/ko/support/', '2026-12-12'],
        ['/support/privacy', '2026-12-12'],
        ['/ko/support/privacy', '2026-12-12'],
        ['/terms', '2026-12-12'],
        ['/ko/terms', '2026-12-12'],
        ['/privacy', '2026-12-12'],
        ['/ko/privacy', '2026-12-12'],
        ['/guide/retry-failed-outbox-events', '2026-12-12'],
        ['/ko/guide/retry-failed-outbox-events', '2026-12-12'],
        ['/about', '2026-08-19'],
        ['/ko/about', '2026-12-20'],
        ['/ko/faq', '2026-12-20'],
        ['/ko/guide/', '2026-12-20'],
        ['/ko/blog/', '2026-12-20'],
        ['/ko/guide/adoption-roadmap', '2026-12-20'],
        ['/ko/packages/', '2026-08-19'],
        ['/ko/packages/tenancy/', '2026-08-19'],
        ['/ko/packages/pagination/', '2026-12-26'],
        ['/ko/packages/idempotency/', '2026-08-19'],
        ['/ko/packages/inbox/', '2026-10-28'],
        ['/packages/inbox/', '2026-10-28'],
        ['/packages/inbox/installation', '2026-10-28'],
        ['/packages/inbox/processing', '2026-10-28'],
        ['/packages/inbox/testing', '2026-10-28'],
        ['/packages/inbox/operations', '2026-10-28'],
        ['/api/inbox/', '2026-10-28'],
        ['/api/inbox/modules', '2026-10-28'],
        ['/api/inbox/testing', '2026-10-28'],
        ['/ko/packages/audit-log/', '2026-12-18'],
        ['/ko/packages/actions/', '2026-12-18'],
        ['/packages/actions/', '2026-12-18'],
        ['/packages/actions/installation', '2026-12-18'],
        ['/packages/actions/approval', '2026-12-18'],
        ['/api/actions/', '2026-12-18'],
        ['/api/actions/modules', '2026-12-18'],
        ['/api/actions/postgres', '2026-12-18'],
        ['/ko/packages/rag/', '2026-12-02'],
        ['/packages/rag/', '2026-12-02'],
        ['/packages/rag/installation', '2026-12-02'],
        ['/api/rag/', '2026-12-02'],
        ['/ko/packages/outbox/', '2026-08-19'],
        ['/ko/packages/feature-flag/', '2026-09-10'],
        ['/packages/tenancy/non-http-resources', '2026-08-24'],
        ['/packages/tenancy/agent-guide', '2026-09-10'],
        ['/packages/feature-flag/agent-guide', '2026-09-10'],
        ['/packages/audit-log/atomic-outbox', '2026-11-15'],
        ['/packages/audit-log/agent-guide', '2026-10-26'],
        ['/packages/audit-log/quickstart', '2026-10-26'],
        ['/packages/audit-log/adoption', '2026-10-26'],
        ['/packages/audit-log/migration', '2026-10-26'],
        ['/packages/audit-log/sql-server', '2026-10-26'],
        ['/packages/data-subject/execution', '2026-10-11'],
        ['/packages/data-subject/migration', '2026-10-11'],
        ['/packages/idempotency/migration', '2026-10-11'],
        ['/api/idempotency/modules', '2026-10-11'],
        ['/api/idempotency/postgres', '2026-10-11'],
        ['/api/idempotency/redis', '2026-10-11'],
        ['/packages/webhook/agent-guide', '2026-09-11'],
        ['/packages/outbox/agent-guide', '2026-09-11'],
        ['/ko/packages/webhook/', '2026-09-11'],
      ])
      return items.map((item) => {
        const itemPath = new URL(item.url, 'https://nestarc.dev').pathname
        const englishAlternate = item.links?.find((link) => link.lang === 'en')
        return {
          ...item,
          lastmod: editorialLastmod.get(itemPath) ?? withContentDependencies(itemPath, item.lastmod) ?? initialLastmod.get(itemPath),
          ...(englishAlternate
            ? {
                links: [
                  ...item.links,
                  { lang: 'x-default', url: englishAlternate.url },
                ],
              }
            : {}),
        }
      })
    },
  },

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
  ],

  transformPageData(pageData) {
    const metadata = metadataForPage(pageData)
    checkConsolePolicyPage(metadata.canonicalPath, pageData.frontmatter.policyReview, policyPreview)
    const editorialLastUpdated = editorialLastUpdatedForPage(pageData)
    const lastUpdated = editorialLastUpdated ?? withContentDependencies(metadata.canonicalPath, pageData.lastUpdated)
    const resolvedPageData = {
      ...pageData,
      title: metadata.title,
      description: metadata.description,
    }
    return {
      title: metadata.title,
      description: metadata.description,
      ...(lastUpdated ? { lastUpdated } : {}),
      frontmatter: {
        ...pageData.frontmatter,
        head: [
          ...(pageData.frontmatter.head ?? []),
          ...headForPage(resolvedPageData),
        ],
      },
    }
  },

  transformHead({ pageData }) {
    if (!pageData.isNotFound) return []
    return [
      ['meta', { name: 'robots', content: 'noindex, nofollow' }],
      ['meta', { name: 'googlebot', content: 'noindex, nofollow' }],
    ]
  },

  locales: {
    root: {
      label: 'English',
      lang: 'en',
    },
    ko: {
      label: '한국어',
      lang: 'ko',
      title: 'nestarc',
      description: siteDescriptions.ko,
      themeConfig: {
        outline: { label: '목차' },
        langMenuLabel: '언어 변경',
        sidebarMenuLabel: '메뉴',
        returnToTopLabel: '맨 위로',
        docFooter: { prev: '이전 페이지', next: '다음 페이지' },
        lastUpdated: { text: '최종 수정일', formatOptions: { forceLocale: true, dateStyle: 'short', timeStyle: 'short' } },
        nav: [
          { text: 'Actions', link: '/ko/packages/actions/', activeMatch: '^/ko/packages/actions/' },
          { text: '시작하기', link: '/ko/getting-started' },
          { text: '가이드', link: '/ko/guide/', activeMatch: '^/ko/guide/' },
          { text: '패키지', items: packagesNavKo, activeMatch: '^/(?:ko/)?packages/' },
          { text: '제품', items: productLinks('ko'), activeMatch: '^/ko/products/' },
          { text: '블로그', link: '/ko/blog/', activeMatch: '^/ko/blog/' },
          { text: '고객 지원', link: '/ko/support/', activeMatch: '^/ko/support/' },
          {
            text: '더보기',
            items: [
              { text: '영문 가이드', link: '/guide/' },
              { text: '영문 블로그', link: '/blog/' },
              { text: '커뮤니티', link: '/community/' },
              { text: 'API 레퍼런스', link: '/api/' },
              { text: 'FAQ', link: '/ko/faq' },
              { text: '소개', link: '/ko/about' },
              { text: '변경 이력', link: '/changelog' },
              { text: '도구', items: toolingNavKo },
            ],
          },
        ],
        sidebar,
      },
    },
  },

  themeConfig: {
    nav: [
      { text: 'Actions', link: '/packages/actions/', activeMatch: '^/packages/actions/' },
      { text: 'Getting Started', link: '/getting-started' },
      { text: 'Guide', link: '/guide/', activeMatch: '^/guide/' },
      { text: 'Packages', items: packagesNav, activeMatch: '^/packages/' },
      { text: 'Products', items: productLinks('en'), activeMatch: '^/products/' },
      { text: 'Blog', link: '/blog/', activeMatch: '^/blog/' },
      { text: 'Support', link: '/support/', activeMatch: '^/support/' },
      {
        text: 'More',
        items: [
          { text: 'Community', link: '/community/' },
          { text: 'API Reference', link: '/api/' },
          { text: 'FAQ', link: '/faq' },
          { text: 'About', link: '/about' },
          { text: 'Changelog', link: '/changelog' },
          { text: 'Tooling', items: toolingNav },
        ],
      },
    ],

    sidebar,

    socialLinks: [
      { icon: 'github', link: 'https://github.com/nestarc' },
      { icon: 'npm', link: 'https://www.npmjs.com/org/nestarc' },
    ],

    search: {
      provider: 'local',
      options: {
        locales: {
          ko: {
            translations: {
              button: { buttonText: '검색', buttonAriaLabel: '문서 검색' },
              modal: {
                displayDetails: '상세 결과 보기',
                resetButtonTitle: '검색어 지우기',
                backButtonTitle: '검색 닫기',
                noResultsText: '검색 결과 없음',
                footer: {
                  selectText: '선택', selectKeyAriaLabel: '엔터',
                  navigateText: '이동', navigateUpKeyAriaLabel: '위쪽 화살표',
                  navigateDownKeyAriaLabel: '아래쪽 화살표',
                  closeText: '닫기', closeKeyAriaLabel: '이스케이프',
                },
              },
            },
          },
        },
        _render: renderForSearch,
        miniSearch: {
          _splitIntoSections: splitGeneratedApiForSearch,
          searchOptions: { boost: { title: 6, text: 2, titles: 1 } },
        },
      },
    },
  },
})
