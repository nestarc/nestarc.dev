// Maintained navigation copy for generated TypeDoc pages. Package versions and
// summaries come from package-catalog.mjs; signatures remain release-generated.
export const apiNavigation = {
  actions: {
    guide: ['Approval and recovery', 'approval'],
    modules: {
      'index.md': 'Register handlers and check the caller’s grant. Use ActionsService to propose a write, record a human decision and inspect its receipt.',
      'postgres.md': 'Connect PostgresActionStore to a host-supplied pool after migration 001. With optional migration 003, use [`bindApproval`](postgres.md#api-bindapproval) and [`ApprovalBinding`](postgres.md#api-approvalbinding) to tie approvals to the reviewer’s original permission.',
    },
  },
  inbox: {
    guide: ['Testing application handlers', 'testing'],
    modules: {
      'index.md': 'Register InboxModule with an application-owned Prisma client, accept durable receipts, and process business writes through the handler transaction. Includes scoped administration, retries, replay, optional tenancy context, and runtime contracts.',
      'testing.md': 'Use drainInbox and waitForInboxRecord with a real PostgreSQL test database, bounded waits, and typed diagnostics. Receipt IDs select assertions, not worker claims; assert business effects separately.',
    },
  },
  idempotency: {
    guide: ['Upgrade and rollback', 'migration'],
    modules: {
      'index.md': 'Register IdempotencyModule, apply the interceptor and route decorators, configure endpoint identity and replay policy, and use dependency-free memory storage and public contracts.',
      'redis.md': 'Use RedisStorage with an application-owned ioredis client. Install ioredis separately and select a new key prefix when migrating from 0.x.',
      'postgres.md': 'Use PostgresStorage with a pg Pool. Guard writes with withLease or join a host transaction with withLeaseInTransaction. See [PostgreSQL lease checks](/packages/idempotency/storage#guard-postgresql-writes).',
    },
  },
  'data-subject': {
    guide: ['Upgrade to 0.3', 'migration'],
    modules: {
      'index.md': 'Register DataSubjectModule with shared policy definitions, then use DataSubjectService for tenant-scoped export, signed previews, and verified erasure. Includes durable execution and recovery, paged jobs, the Transcend adapter, storage contracts, lifecycle events, and error types.',
      'lint.md': 'Inspect Prisma schemas with parsePrismaSchema and lintPrismaSchema, format findings, and decide whether policy lint should fail a check. Use these helpers when validating entity-policy coverage.',
    },
  },
  'feature-flag': {
    guide: ['Agent guide and upgrade guidance', 'agent-guide'],
    modules: {
      'index.md': 'Register FeatureFlagModule with Prisma or a custom repository and tenant context, then use the service, guards, registry bucketing, and admin APIs. Review the 0.6 rollout changes when upgrading.',
      'openfeature.md': 'Create the Boolean evaluation provider with createOpenFeatureBooleanProvider. This subpath documents its evaluation context and resolution details; it is not a reference for other OpenFeature value types.',
      'testing.md': 'Configure TestFeatureFlagModule and its controller with flag defaults and overrides for deterministic application tests.',
    },
  },
  pagination: {
    guide: ['Offset vs cursor pagination', 'offset-vs-cursor'],
    modules: {
      'index.md': 'Use paginate or PaginateService with Prisma model delegates, including extended clients. [Review custom counts](/packages/pagination/installation#upgrading-to-0-4-0) and configure filters, sorting, cursor results and Swagger decorators.',
      'testing.md': 'Use TestPaginationModule and createPaginateQuery to build pagination inputs and Nest test modules without repeating query fixture setup.',
    },
  },
  rbac: {
    guide: ['Guards and permissions', 'guards-permissions'],
    modules: {
      'index.md': 'Register RbacModule, define permissions, and check authorization with RbacGuard or RbacService. Includes in-memory storage, subject and tenant contracts, strict options, and decision types.',
      'integrations/api-keys.md': 'Resolve a machine-client subject from verified API-key request context with createApiKeySubjectResolver. Authentication must populate the context before RBAC runs.',
      'integrations/audit-log.md': 'Connect an existing structural audit logger through createAuditLogRbacLogger and inspect its adapter options.',
      'integrations/tenancy.md': 'Create a tenant resolver from the application tenant-context callback with createTenancyTenantResolver.',
      'prisma.md': 'Persist roles, permissions, and bindings with PrismaRbacStorage. Read the [Prisma storage guide](/packages/rbac/prisma-storage) for the schema and application provider setup.',
      'testing.md': 'Build subjects and scenarios with TestRbacModule, then assert allow, deny, denial reasons, or permission matrices with the testing helpers.',
    },
  },
  'safe-response': {
    guide: ['Response format', 'response-format'],
    modules: {
      'client.md': 'Consume response envelopes using success, error, pagination, and metadata types. Type guards such as isSuccess and isError help narrow received responses.',
      'index.md': 'Configure the NestJS response module, response decorators, DTOs, error contracts, and Swagger helpers that produce consistent API envelopes.',
    },
  },
  'soft-delete': {
    guide: ['Agent guide', 'agent-guide'],
    modules: {
      'index.md': 'Create the Prisma soft-delete extension and register SoftDeleteModule. Includes query-scope decorators, cascade and relation-filter options, service methods, and deletion lifecycle events.',
      'testing.md': 'Register TestSoftDeleteModule and use shared query-scope helpers with root imports in the same module format (CommonJS or ESM). Since 0.7.5, service tokens and context are shared and cascade configuration is honored. Use raw database delegates for deletion assertions; see the [application testing guide](/packages/soft-delete/events#testing).',
    },
  },
  tenancy: {
    guide: ['Agent guide', 'agent-guide'],
    modules: {
      'cache.md': 'Configure TenantCacheInterceptor and SharedTenantCache for cache behavior that accounts for tenant context. Read the [caching guide](/packages/tenancy/caching) before sharing entries across tenants.',
      'index.md': 'Configure tenant extraction, context, guards, Prisma isolation and tenant propagation. Use tenancyTransaction to open a transaction or tenancyTransactionCallback to bind an existing one. [Migrate from automatic transaction detection](/packages/tenancy/migration#upgrade-to-0-17-0) before upgrading. The [audit and soft-delete integration](/guide/prisma-extension-chaining) uses Tenancy 0.18.0, Audit Log 0.9.1 and Soft Delete 0.7.7.',
      'testing.md': 'Use TestTenancyModule, withTenant, and expectTenantIsolation to supply tenant context and verify isolation in application tests.',
    },
  },
}

export function ragApiContext(version) {
  return `Import the APIs below from [\`@nestarc/rag\` ${version}](https://www.npmjs.com/package/@nestarc/rag/v/${version}). See the [two-tenant example](/packages/rag/#try-a-two-tenant-search) or [install and upgrade](/packages/rag/installation).

## Module and migration

Run [\`migrateRag\`](#api-migraterag) during deployment. On PostgreSQL 14 and later, rerun it as the table owner to collect retrieval statistics. Pass the runtime pool, embedder, indexing settings, and queue to [\`RagModule.register\`](#api-register).

Inject [\`RagService\`](#api-ragservice) and build [\`RagScope\`](#api-ragscope) from the caller's verified grants. When polling [\`getDocumentStatus\`](#api-getdocumentstatus), compare the returned job ID with the one from [\`upsertDocument\`](#api-upsertdocument). [Retrieval](#api-retrieve) returns passages from active revisions, with offsets into the original text.

## Embedder and queue adapters

[\`RagEmbedder\`](#api-ragembedder) must return one vector per chunk in input order. Use [BullMQ](#api-bullqueueoptions) or implement [\`RagQueue\`](#api-ragqueue). A custom queue can pass a synchronous \`willRetry\` callback to [\`RagWorker.process\`](#api-process) to keep a job pending between attempts. [Retry and logging guide](/packages/rag/installation#indexing-failures-and-retries)

## Error codes

Use [\`RagError.code\`](#api-code) to distinguish missing or malformed scope (\`SCOPE_REQUIRED\`), insufficient grants (\`FORBIDDEN\`), revision conflicts (\`REVISION_CONFLICT\`), invalid input (\`INVALID_INPUT\`), and invalid vectors (\`INVALID_EMBEDDING\`).`
}

// Based on api/rbac/README.md's API Key Recipe for the pinned release.
export const apiKeyIntegrationContext = `Use \`createApiKeySubjectResolver()\` when machine clients authenticate with \`@nestarc/api-keys\` and also need RBAC roles or resource permissions. Import it from \`@nestarc/rbac/integrations/api-keys\` and pass the returned resolver to \`RbacModule.forRoot()\`.

## Authentication and identity

Authenticate the key before the RBAC guard runs and attach the verified context to \`request.apiKey\`. The resolver maps that context to an \`api_key\` subject; it does not validate an API-key credential. It reads the opaque string \`keyId\` or \`id\`, preserves \`tenantId\`, and retains the source record in \`subject.attributes\`.

The deprecated \`request.apiKeyContext\` is a fallback only when \`request.apiKey\` is absent. Conflicting populated canonical and legacy contexts fail closed, so migrate legacy writers instead of relying on precedence.

## Register the resolver

This registration uses in-memory role storage for a local example. Configure authentication and seed the application's roles separately; selecting a resolver alone does not grant access.

\`\`\`ts
import { InMemoryRbacStorage, RbacModule } from '@nestarc/rbac';
import { createApiKeySubjectResolver } from '@nestarc/rbac/integrations/api-keys';

RbacModule.forRoot({
  storage: new InMemoryRbacStorage(),
  subjectResolver: createApiKeySubjectResolver(),
  tenant: { requiredByDefault: true },
});
\`\`\`

Follow [RBAC installation](/packages/rbac/installation) for module and guard setup, [API-key integration](/packages/rbac/integrations#with-api-keys) for the authentication boundary, and [Prisma storage](/packages/rbac/prisma-storage) for persistent roles. Use [API-key installation](/packages/api-keys/installation) to configure the authenticating package.
`
