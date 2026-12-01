---
title: "Install RAG and search a knowledge base"
description: "Configure PostgreSQL, embeddings, and a BullMQ indexing worker for @nestarc/rag. Submit a document and retrieve citations with an authorized reader scope."
---

# Install RAG and search a knowledge base

## Install and migrate

This example uses an existing NestJS 11 application, a PostgreSQL server with pgvector installed, and Redis for the BullMQ worker. The published Node.js engine range is `^24.22.3 || >=26.13.1`. [Release manifest](https://github.com/nestarc/nestjs-rag/blob/v0.1.0/package.json)

```bash
npm install @nestarc/rag@0.1.0 pg@8 'bullmq@^5.76.2'
```

Call `migrateRag` from your deployment migration using a pool whose role can enable the `vector` extension and create the RAG tables. If your application uses a dedicated schema, put it first in the migration and runtime pools’ search paths, followed by the extension schema (usually `public`).

```ts
import { migrateRag } from '@nestarc/rag'
import type { Pool } from 'pg'

export async function migrateKnowledgeBase(migrationPool: Pool) {
  await migrateRag(migrationPool)
}
```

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

Nest starts the BullMQ worker at bootstrap. Processes sharing a queue name and prefix must use the same database, schema, and embedding configuration. Close the Nest application before closing your pool. You can also supply your own `RagQueue` and deliver its jobs to `RagWorker.process`. BullMQ and Redis are optional with that adapter. [Queue integration](https://github.com/nestarc/nestjs-rag/blob/v0.1.0/README.md#document-updates-reindexing-and-deletion)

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
