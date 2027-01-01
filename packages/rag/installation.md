---
title: "Set Up NestJS RAG with pgvector"
description: "Configure PostgreSQL, embeddings, and a BullMQ indexing worker for @nestarc/rag. Submit a document and retrieve citations with an authorized reader scope."
---

# Install RAG and search a knowledge base

## Install and migrate

This example uses an existing NestJS 11 application, a PostgreSQL server with pgvector installed, and Redis for the BullMQ worker. The published Node.js engine range is `^24.22.3 || >=26.13.1`. [Release manifest](https://github.com/nestarc/nestjs-rag/blob/v0.1.1/package.json)

Before installing, review the [BullMQ npm override and repeat scheduling notes](/packages/jobs/installation#bullmq-dependencies).

```bash
npm install @nestarc/rag@0.1.1 pg@8.23.1 bullmq@5.81.6 --save-exact --strict-peer-deps
```

Call `migrateRag` from your deployment migration using a pool whose role can enable the `vector` extension and create the RAG tables. If your application uses a dedicated schema, put it first in the migration and runtime pools’ search paths, followed by the extension schema (usually `public`).

```ts
import { migrateRag } from '@nestarc/rag'
import type { Pool } from 'pg'

export async function migrateKnowledgeBase(migrationPool: Pool) {
  await migrateRag(migrationPool)
}
```

### Upgrade from 0.1.0

On **PostgreSQL 14 or later**, rerun `await migrateRag(migrationPool)` in the existing schema as the **owner of the RAG tables**. The migration collects statistics on the embedding model, configured dimensions, and actual vector dimensions. PostgreSQL uses them to estimate how many passages match a query.

The migration samples existing rows when it creates each statistics object. Regular `ANALYZE` or autoanalyze refreshes the statistics afterward. Earlier PostgreSQL versions skip this step. You don't need to re-embed documents for this upgrade.

## Register the module

Pass the result of `registerKnowledgeBase` below to your Nest module’s `imports`. Supply your application’s runtime pool and a `RagEmbedder` that implements `embedDocuments` and `embedQuery`. Use the same model for documents and queries. Set `dimensions` to the size of its output and return one finite, nonzero vector per passage in input order.

```ts
import { RagModule, type RagEmbedder } from '@nestarc/rag'
import type { Pool } from 'pg'

export function registerKnowledgeBase(pool: Pool, embedder: RagEmbedder, redisUrl: string) {
  return RagModule.register({
    pool,
    embedder,
    indexing: { model: 'handbook-v1', dimensions: 768, chunkSize: 1000 },
    queue: { type: 'bullmq', url: redisUrl, name: 'index', prefix: 'handbook' },
  })
}
```

Nest starts the BullMQ worker at bootstrap. Processes sharing a queue name and prefix must use the same database, schema, and embedding configuration. Close the Nest application before closing your pool. BullMQ and Redis are optional if you supply a [custom queue](#custom-queues).

## Submit a revision and retrieve its citation

Build each `RagScope` on the server from the authenticated caller’s tenant and granted knowledge base IDs. Set `writable` only after authorizing edits to the targeted knowledge base. In a Nest provider, inject `RagService` and submit a document with the writer’s scope.

```ts
import { RagService, type RagScope } from '@nestarc/rag'

export function submitReturnPolicy(rag: RagService, writeScope: RagScope) {
  return rag.upsertDocument({
    scope: writeScope,
    tenantId: writeScope.tenantId,
    knowledgeBaseId: 'support',
    sourceId: 'handbook/returns',
    revision: 1,
    title: 'Return window',
    format: 'text',
    text: 'Return unused items within 21 days of delivery.',
  })
}
```

The submission returns `{ documentId, jobId }`. Poll `getDocumentStatus({ scope, tenantId, knowledgeBaseId, sourceId })` with a timeout. It reports the **latest** submission. To confirm this revision finished indexing, check that its `jobId` matches and its state is `ready`. A different job ID means a newer submission took its place.

In a search handler, pass the reader’s current scope and question. Use each hit’s `text` as the quoted passage. To highlight it in the source, load that exact revision and call `sourceText.slice(hit.location.start, hit.location.end)`.

```ts
import { RagService, type RagScope } from '@nestarc/rag'

export function searchReturnPolicy(rag: RagService, readScope: RagScope) {
  return rag.retrieve({
    scope: readScope,
    query: 'How soon do I need to return my order?',
    topK: 3,
  })
}
```

If the result is empty, check the reader’s grants, the submitted job’s state, and whether the query model and dimensions match the active index. The [two-tenant example](./#try-a-two-tenant-search) exercises indexing and search with a local embedder.

## Indexing failures and retries

With the built-in BullMQ adapter, keep polling while the job is `pending` (queued or waiting for an automatic retry) or `processing` (an attempt is running). A job reaches `failed` when it exhausts its attempts or encounters an unrecoverable error.

Find `rag.indexing.failed` in the Nest logs by `jobId`. The worker logs a warning when it will retry and an error when it stops. Each entry includes `attempt`, `attempts`, and `code`. It omits document text and the application's exception message.

| Log code | What to check |
| --- | --- |
| `INVALID_EMBEDDING` | Check for missing array entries and verify every vector against the dimensions stored with the submission. Changing the options inside the embedder cannot change the expected size. An invalid batch leaves the previous active revision searchable. |
| `INDEXING_FAILED` | Check your application's diagnostics for the underlying exception. The worker uses this fallback when the exception is not a `RagError`. |

After fixing the cause, call `upsertDocument` again with the same latest revision, content, and indexing settings. The RAG `jobId` stays the same. Once the queue accepts the retry, the status returns to `pending` unless a newer attempt has already updated it.

### Custom queues

Implement `RagQueue.enqueue({ id }, retryFailed?)` and deliver jobs to [`RagWorker.process`](/api/rag/#api-process). When `retryFailed` is true, preserve the retry even if the queue is still acknowledging the failed attempt.

By default, `worker.process({ id })` records an indexing failure as `failed`. For automatic retries, pass `worker.process({ id }, willRetry)`. The synchronous callback `willRetry(error)` should return `true` only if the queue will redeliver that job. The worker then records `pending` and rethrows the error to the queue. [Queue integration](https://github.com/nestarc/nestjs-rag/blob/v0.1.1/README.md#document-updates-reindexing-and-deletion)
