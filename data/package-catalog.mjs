import { validatePackageCatalog } from './validate-package-catalog.mjs'

export const packageCategories = [
  {
    id: 'foundation',
    label: 'Foundation',
  },
  {
    id: 'data-safety',
    label: 'Data safety',
  },
  {
    id: 'operations-auth',
    label: 'Operations and auth',
  },
  {
    id: 'async-integration',
    label: 'Async and integration',
  },
  {
    id: 'privacy-compliance',
    label: 'Privacy and compliance',
  },
  {
    id: 'knowledge-retrieval',
    label: 'Knowledge retrieval',
  },
]

export const adoptionStages = [
  {
    step: 1,
    label: 'SaaS API foundation',
    useWhen: 'You are building tenant-scoped HTTP APIs and want consistent response and list behavior.',
  },
  {
    step: 2,
    label: 'Data safety',
    useWhen: 'Deletes, retries, payments, imports, or external callbacks can corrupt state if handled ad hoc.',
  },
  {
    step: 3,
    label: 'Operational traceability and release control',
    useWhen: 'Teams need traceability, scoped machine access, or controlled rollout.',
  },
  {
    step: 4,
    label: 'Async events',
    useWhen: 'Writes need reliable event fan-out, incoming event deduplication, background work, or outbound delivery.',
  },
  {
    step: 5,
    label: 'Privacy and compliance',
    useWhen: 'Export, erase, retention, and legal basis workflows need consistent policy handling.',
  },
  {
    step: 6,
    label: 'Access control',
    useWhen: 'Controllers and services need consistent tenant-aware authorization and resource scopes.',
  },
  {
    step: 7,
    label: 'Knowledge retrieval',
    useWhen: 'Users need to search documents they can read and cite the passages in an answer.',
  },
  {
    step: 8,
    label: 'Delegated actions',
    useWhen: 'An agent needs to act on a user’s behalf with scoped grants, human approval and a durable receipt.',
  },
]

export const packageNavGroups = [
  { label: 'Foundation', labelKo: '기반', categories: ['foundation'] },
  { label: 'Data safety', labelKo: '데이터 안전', categories: ['data-safety'] },
  { label: 'Operations & auth', labelKo: '운영 및 인증', categories: ['operations-auth'] },
  { label: 'Async & compliance', labelKo: '비동기 및 컴플라이언스', categories: ['async-integration', 'privacy-compliance'] },
  { label: 'Knowledge retrieval', labelKo: '지식 검색', categories: ['knowledge-retrieval'] },
]

export const packageCatalog = [
  {
    slug: 'tenancy',
    repository: 'nestjs-tenancy',
    version: '0.17.0',
    releaseProvenance: 'gitHead',
    supportStatus: 'Supported',
    apiStatus: 'Generated',
    category: 'foundation',
    adoptionStage: 1,
    homeSummary: {
      en: 'Isolate tenant data with PostgreSQL RLS and bind Prisma transactions to the authorized tenant in requests and workers.',
      ko: 'PostgreSQL RLS로 데이터를 격리하고, 요청과 워커에서 권한을 확인한 테넌트에 Prisma 트랜잭션을 연결합니다.',
    },
    solves: 'Tenant context, PostgreSQL TEXT/UUID RLS, explicit Prisma 6/7 transaction helpers, worker injection and opt-in RPC tenant ID validation.',
    startHere: 'You need tenant data isolation enforced below application code.',
    requiresCodeChanges: 'Yes (module + Prisma extension)',
    dependsOn: '—',
  },
  {
    slug: 'safe-response',
    repository: 'nestjs-safe-response',
    version: '0.16.0',
    releaseProvenance: 'slsa',
    supportStatus: 'Supported',
    apiStatus: 'Generated',
    category: 'foundation',
    adoptionStage: 1,
    homeSummary: {
      en: 'API response wrapper with Swagger integration, field selection, error catalogs, and i18n support.',
      ko: 'Swagger 통합, 페이지네이션, 필드 선택, 에러 카탈로그를 갖춘 API 응답 래퍼입니다.',
    },
    solves: 'Consistent API envelopes, errors, field selection, pagination, Swagger helpers.',
    startHere: 'Frontend teams need predictable responses across controllers.',
    requiresCodeChanges: 'Yes (module registration)',
    dependsOn: '—',
  },
  {
    slug: 'pagination',
    repository: 'nestjs-pagination',
    version: '0.4.0',
    releaseProvenance: 'gitHead',
    supportStatus: 'Supported',
    apiStatus: 'Generated',
    category: 'foundation',
    adoptionStage: 1,
    homeSummary: {
      en: 'Paginate Prisma queries in NestJS 10–12 with offset, cursor or keyset navigation, filters and custom counts.',
      ko: 'NestJS 10~12에서 Prisma 목록에 오프셋·커서·키셋 페이지네이션과 필터, 사용자 지정 집계를 적용합니다.',
    },
    solves: 'Offset, cursor and keyset pagination with Prisma $extends delegates, custom counts, filtering, sorting and Swagger.',
    startHere: 'List endpoints are gaining custom query parsing and repeated DTOs.',
    requiresCodeChanges: 'Yes (decorators on routes)',
    dependsOn: 'Optional: safe-response',
  },
  {
    slug: 'soft-delete',
    repository: 'nestjs-soft-delete',
    version: '0.7.6',
    releaseProvenance: 'gitHead',
    supportStatus: 'Supported',
    apiStatus: 'Generated',
    category: 'data-safety',
    adoptionStage: 2,
    homeSummary: {
      en: 'Prisma soft-delete with relation filters, cascade, bulk restore, purge, events, and optional atomic audit lifecycles.',
      ko: '관계 필터, 캐스케이드 삭제, 일괄 복원, purge, 이벤트, 선택적 원자 감사 수명주기를 지원하는 Prisma soft-delete 확장입니다.',
    },
    solves: 'Prisma 5/6/7 soft delete, relation filters, cascade, bulk restore, purge, and optional atomic audit lifecycles.',
    startHere: 'Deleting records must preserve auditability and avoid accidental reads.',
    requiresCodeChanges: 'Yes (schema + Prisma extension)',
    dependsOn: 'Optional: audit-log, tenancy, @nestjs/event-emitter',
  },
  {
    slug: 'idempotency',
    repository: 'idempotency',
    version: '1.2.0',
    releaseProvenance: 'slsa',
    supportStatus: 'Preview',
    apiStatus: 'Generated',
    category: 'data-safety',
    adoptionStage: 2,
    homeSummary: {
      en: 'Replay matching HTTP retries from memory, Redis or PostgreSQL. Guard PostgreSQL writes with the request’s processing lease.',
      ko: '같은 HTTP 요청을 재시도하면 저장된 응답을 돌려줍니다. PostgreSQL에서는 요청 처리 권한을 확인해 쓰기를 보호할 수 있습니다.',
    },
    solves: 'HTTP request deduplication, bounded response replay and processing lease checks for PostgreSQL writes.',
    startHere: 'Retries can duplicate payments, orders, refunds, imports, or webhook receivers.',
    requiresCodeChanges: 'Yes (interceptor + decorator)',
    dependsOn: 'Optional: ioredis or pg; @types/pg for PostgreSQL TypeScript consumers',
  },
  {
    slug: 'audit-log',
    repository: 'nestjs-audit-log',
    version: '0.9.1',
    releaseProvenance: 'slsa',
    supportStatus: 'Supported',
    apiStatus: 'Generated',
    category: 'operations-auth',
    adoptionStage: 3,
    homeSummary: {
      en: 'Record who changed what with managed transactions, optional atomic PostgreSQL Outbox delivery, and PostgreSQL or SQL Server history queries.',
      ko: '관리형 트랜잭션으로 변경 이력을 기록하고, PostgreSQL Outbox와 원자적으로 연결하거나 PostgreSQL·SQL Server에서 조회합니다.',
    },
    solves: 'Managed manual events, PostgreSQL atomic-required Prisma tracking with optional transactional Outbox delivery, and tenant-scoped PostgreSQL/SQL Server history.',
    startHere: 'You need to answer who changed what, when, and from where.',
    requiresCodeChanges: 'Yes (audit table + manual event or audited transaction)',
    dependsOn: 'Optional: tenancy; outbox for PostgreSQL delivery',
  },
  {
    slug: 'api-keys',
    repository: 'api-keys',
    version: '0.4.0',
    releaseProvenance: 'slsa',
    supportStatus: 'Preview',
    apiStatus: 'Generated',
    category: 'operations-auth',
    adoptionStage: 3,
    homeSummary: {
      en: 'Tenant-scoped API keys with Prisma 5/6/7 storage, request authorization, atomic rotation, and safe management summaries.',
      ko: 'Prisma 5/6/7 저장소, 요청 권한 검사, 원자적 rotation, 안전한 관리 목록을 갖춘 테넌트 범위 API 키입니다.',
    },
    solves: 'Tenant-scoped API keys, Prisma 5/6/7 storage, request authorization, atomic rotation, IP policy, and safe management APIs.',
    startHere: 'Customers or integrations need scoped machine access with enforceable origin and lifecycle policy.',
    requiresCodeChanges: 'Yes (guards + scopes)',
    dependsOn: 'Optional: Prisma',
  },
  {
    slug: 'feature-flag',
    repository: 'nestjs-feature-flag',
    version: '0.6.0',
    releaseProvenance: 'gitHead',
    supportStatus: 'Supported',
    apiStatus: 'Generated',
    category: 'operations-auth',
    adoptionStage: 3,
    homeSummary: {
      en: 'DB-backed feature flags with cache adapters, Admin API, rollouts, and tenant overrides.',
      ko: '캐시 어댑터, Admin API, rollout, 테넌트 override를 지원하는 DB 기반 플래그입니다.',
    },
    solves: 'Prisma 7 DB-backed flags, typed evaluation, cache adapters, rollout, tenant overrides, Admin API.',
    startHere: 'You want gradual rollout without external flag-service dependency.',
    requiresCodeChanges: 'Yes (decorators on routes)',
    dependsOn: 'Optional: tenancy',
  },
  {
    slug: 'rbac',
    repository: 'rbac',
    version: '0.2.2',
    releaseProvenance: 'slsa',
    supportStatus: 'Supported',
    apiStatus: 'Generated',
    category: 'operations-auth',
    adoptionStage: 6,
    homeSummary: {
      en: 'Typed tenant-aware permissions, identity-source reconciliation, HTTP guards, Prisma 5/6/7 storage, and final decision audits.',
      ko: '타입 안전 권한, 인증 소스 충돌 검사, HTTP guard, Prisma 5/6/7 저장소와 최종 결정 감사를 제공합니다.',
    },
    solves: 'Typed tenant-aware roles, reconciled identities, HTTP guards, resource scopes, Prisma storage, and committed-change hooks.',
    startHere: 'Controllers and services have ad hoc role checks that are starting to drift.',
    requiresCodeChanges: 'Yes (guards + roles)',
    dependsOn: 'Optional: Prisma, tenancy, api-keys',
  },
  {
    slug: 'actions',
    repository: 'actions',
    version: '0.2.0',
    releaseProvenance: 'slsa',
    supportStatus: 'Preview',
    apiStatus: 'Generated',
    category: 'operations-auth',
    adoptionStage: 8,
    homeSummary: {
      en: 'Require human approval for agent actions. Block old approvals even if a reviewer loses and later regains permission.',
      ko: '에이전트의 변경 제안을 사람이 검토합니다. 검토자가 권한을 잃었다가 되찾아도 이전 승인은 차단할 수 있습니다.',
    },
    solves: 'Scoped reads, human approval of agent actions, optional approval bindings and PostgreSQL receipts for safe retries.',
    startHere: 'An agent needs to change a role or retry a failed delivery on behalf of a user.',
    requiresCodeChanges: 'Yes (handlers, policy and a ledger for writes)',
    dependsOn: 'NestJS 11 or 12, PostgreSQL and a host-supplied pool for durable writes',
  },
  {
    slug: 'outbox',
    repository: 'outbox',
    version: '0.5.0',
    releaseProvenance: 'slsa',
    supportStatus: 'Preview',
    apiStatus: 'Generated',
    category: 'async-integration',
    adoptionStage: 4,
    homeSummary: {
      en: 'Commit Prisma events with business writes, publish to brokers and retry a specific failure within a tenant transaction.',
      ko: 'Prisma에서 업무 변경과 이벤트를 함께 커밋하고, 테넌트별로 확인한 실패 건만 다시 큐에 넣습니다.',
    },
    solves: 'Transactional outbox, renewable fenced claims, persisted retries, conditional tenant retries, cursor pages and publisher delivery.',
    startHere: 'Database writes and event emission must succeed or recover together.',
    requiresCodeChanges: 'Yes (module + event handlers)',
    dependsOn: 'Optional: tenancy',
  },
  {
    slug: 'inbox',
    repository: 'inbox',
    version: '0.2.0',
    releaseProvenance: 'slsa',
    supportStatus: 'Preview',
    apiStatus: 'Generated',
    category: 'async-integration',
    adoptionStage: 4,
    homeSummary: {
      en: 'Transactional inbox for NestJS, Prisma, and PostgreSQL with durable event deduplication, atomic database effects, retries, and replay.',
      ko: 'NestJS·Prisma·PostgreSQL에서 수신 이벤트 중복 제거, 업무 DB 변경과 완료의 원자적 커밋, 재시도와 replay를 제공합니다.',
    },
    solves: 'Durable webhook and broker receipts, retained-identity deduplication, transactional processing, fenced workers, retries, and scoped recovery.',
    startHere: 'Incoming event redeliveries must not repeat committed database work.',
    requiresCodeChanges: 'Yes (SQL schema + handlers + transport acknowledgment)',
    dependsOn: 'Prisma 7.10.1+, PostgreSQL; optional: tenancy',
  },
  {
    slug: 'jobs',
    repository: 'jobs',
    version: '0.4.2',
    releaseProvenance: 'slsa',
    supportStatus: 'Preview',
    apiStatus: 'Generated',
    category: 'async-integration',
    adoptionStage: 4,
    homeSummary: {
      en: 'Typed jobs with bounded tenant-fair local workers, BullMQ producer/worker roles, Redis dedupe, retention, and outbox publishing.',
      ko: '테넌트 공정 local worker pool, BullMQ producer/worker 역할, Redis dedupe, 보존 정책과 outbox 발행을 지원하는 typed job 실행입니다.',
    },
    solves: 'Typed jobs, bounded local concurrency, BullMQ roles, Redis identities, portable JSON, explicit shutdown errors, retention, and outbox publishing.',
    startHere: 'You need shared job handlers across local tests and Redis-backed production workers.',
    requiresCodeChanges: 'Yes (handlers + backend)',
    dependsOn: 'Optional: BullMQ, outbox',
  },
  {
    slug: 'webhook',
    repository: 'webhook',
    version: '0.13.3',
    releaseProvenance: 'gitHead',
    supportStatus: 'Supported',
    apiStatus: 'Generated',
    category: 'async-integration',
    adoptionStage: 4,
    homeSummary: {
      en: 'Idempotent HMAC-signed delivery with Prisma 5/6/7 repositories, retry/replay controls, worker metrics, and retention.',
      ko: 'Prisma 5/6/7 저장소, HMAC 서명, 멱등 발행, retry·replay 제어, worker 지표와 보존 정책을 제공합니다.',
    },
    solves: 'Idempotent HMAC-signed delivery, retry/replay operations, worker observability, and data retention.',
    startHere: 'Your app sends events to customer endpoints.',
    requiresCodeChanges: 'Yes (module + event publishing)',
    dependsOn: 'Optional: tenancy',
  },
  {
    slug: 'data-subject',
    repository: 'data-subject',
    version: '0.3.0',
    releaseProvenance: 'gitHead',
    supportStatus: 'Preview',
    apiStatus: 'Generated',
    category: 'privacy-compliance',
    adoptionStage: 5,
    homeSummary: {
      en: 'Tenant-scoped export and verified erasure with shared policies, signed previews, durable recovery, and paged jobs.',
      ko: '공유 정책, 서명된 미리보기, 영구 실행 복구와 페이지 단위 작업을 갖춘 테넌트 범위 내보내기 및 검증된 삭제입니다.',
    },
    solves: 'Allowlisted export, verified erasure, retention, signed previews, and durable completion recovery.',
    startHere: 'Privacy requests touch invoices, audit logs, tax records, and tenant data.',
    requiresCodeChanges: 'Yes (policies + adapters)',
    dependsOn: 'Optional: outbox',
  },
  {
    slug: 'rag',
    repository: 'nestjs-rag',
    version: '0.1.1',
    releaseProvenance: 'slsa',
    supportStatus: 'Preview',
    apiStatus: 'Generated',
    category: 'knowledge-retrieval',
    adoptionStage: 7,
    homeSummary: {
      en: 'Index text and Markdown with pgvector and retrieve passages users can read, with the source revision and offsets for each citation.',
      ko: '텍스트와 Markdown 문서를 pgvector로 색인하고, 사용자에게 허용된 지식 베이스에서 구절을 찾아 출처 문서의 버전과 인용 위치를 반환합니다.',
    },
    solves: 'Versioned document indexing and tenant-scoped retrieval with citations to the original passages.',
    startHere: 'Your search or RAG application needs to cite documents the current user can read.',
    requiresCodeChanges: 'Yes (migration, embedder, queue, and authorization scope)',
    dependsOn: 'NestJS 11, PostgreSQL with pgvector, pg 8, and an indexing queue (BullMQ with Redis or a custom adapter)',
  },
]

export const toolCatalog = [
  {
    slug: 'mcp-guard',
    repository: 'mcp-guard',
    version: '0.2.0',
    supportStatus: 'Labs',
    homeSummary: {
      en: 'Static security scanning for MCP server implementations and MCP client configuration files.',
      ko: 'MCP 서버와 클라이언트 설정 파일을 정적으로 검사하는 보안 도구입니다.',
    },
    purpose: 'Static scanning for MCP servers and MCP client configuration files.',
  },
]

validatePackageCatalog({
  packageCategories,
  adoptionStages,
  packageNavGroups,
  packageCatalog,
  toolCatalog,
})

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const nested of Object.values(value)) deepFreeze(nested)
  }
  return value
}

deepFreeze(packageCategories)
deepFreeze(adoptionStages)
deepFreeze(packageNavGroups)
deepFreeze(packageCatalog)
deepFreeze(toolCatalog)

// Keep the existing install groups stable. Actions can be adopted independently
// of the numbered SaaS stages, including in an existing application.
const actionsStep = getPackage('actions').adoptionStage
const actionsStage = adoptionStages.find(stage => stage.step === actionsStep)
export const adoptionPaths = deepFreeze(
  [actionsStage, ...adoptionStages.filter(stage => stage !== actionsStage)].map(stage => ({
    ...stage,
    path: stage === actionsStage ? 'Standalone' : `SaaS ${stage.step}`,
    packages: packageCatalog.filter(pkg => pkg.adoptionStage === stage.step),
  })),
)

export const generatedApiPackages = Object.freeze(
  packageCatalog.filter(({ apiStatus }) => apiStatus === 'Generated'),
)

export const documentedApiPackages = Object.freeze(
  packageCatalog.filter(({ apiStatus }) => ['Generated', 'Curated'].includes(apiStatus)),
)

export function getPackage(slug) {
  return packageCatalog.find((item) => item.slug === slug)
}
