---
description: Public API for @nestarc/rag 0.1.0, including NestJS registration, scoped document operations, retrieval results, embeddings, and queue adapters.
---

# @nestarc/rag

**Curated API reference for version 0.1.0.** Import all runtime APIs and types from `@nestarc/rag`. The declarations below come from the published npm package. Its tarball has the same SHA-512 digest as the artifact built and tested from tag `v0.1.0`. [Package on npm](https://www.npmjs.com/package/@nestarc/rag/v/0.1.0) · [Tagged release run](https://github.com/nestarc/nestjs-rag/actions/runs/46676280519)

## Module and migration

| API | Purpose |
| --- | --- |
| `migrateRag(pool: Pool): Promise<void>` | Run during deployment to enable pgvector and create the RAG tables in the selected PostgreSQL schema. |
| `RagModule.register(options: RagModuleOptions): DynamicModule` | Register `RagService` and `RagWorker` with a PostgreSQL pool, embedder, indexing settings, and queue. The application owns the pool. |

`IndexingOptions` sets the embedding model identifier, vector dimensions, and chunk size in UTF-16 code units. A chunk can extend by one code unit to keep a surrogate pair together. The same model and dimensions must be used to retrieve indexed passages. [Installation](/packages/rag/installation) · [Release types](https://github.com/nestarc/nestjs-rag/blob/916018af45188e41afc447b2e86655a878b83d8d/src/types.ts)

## RagService

Every request takes a server-derived `RagScope` with `tenantId`, `knowledgeBaseIds`, and `writable`. Document operations also identify the source by `tenantId`, `knowledgeBaseId`, and `sourceId`. Upserts and deletions require write permission.

| Method | Result |
| --- | --- |
| `upsertDocument(request: UpsertDocumentInput)` | Returns `Promise<Submission>` with `documentId` and `jobId`. Supply a revision, title, text, and format (`'text'` or `'markdown'`). The input accepts an optional `indexing` override. |
| `getDocumentStatus(request: ScopedDocument)` | Returns the latest submission's status or `null` if the document is absent. `DocumentStatus` includes the submission IDs, revision, indexing settings, and state (`pending`, `processing`, `ready`, or `failed`). Compare the job ID when waiting for a particular submission. |
| `retrieve(request: RetrieveInput)` | Returns `Promise<Evidence[]>`. Supply the reader's scope, a nonblank `query`, and a positive integer `topK`. Results come from active revisions in the permitted knowledge bases. |
| `deleteDocument(request: ScopedDocument)` | Returns `Promise<void>` after deleting the source and its stored versions, chunks, and vectors. |

Each `Evidence` result contains `tenantId`, `knowledgeBaseId`, `sourceId`, `documentId`, `revision`, `title`, `text`, and `location`. Use `originalText.slice(location.start, location.end)` on that revision to reproduce the cited passage. [Service implementation](https://github.com/nestarc/nestjs-rag/blob/916018af45188e41afc447b2e86655a878b83d8d/src/service.ts)

## Embedder and queue adapters

Implement both `RagEmbedder` methods with the same embedding model. Document vectors correspond to input passages in order. Each vector must match the configured dimension and contain finite values with at least one nonzero component.

```ts
interface RagEmbedder {
  embedDocuments(texts: string[], indexing: IndexingOptions): Promise<number[][]>
  embedQuery(query: string, indexing: IndexingOptions): Promise<number[]>
}
```

For BullMQ, pass `BullQueueOptions` with `type: 'bullmq'`, `url`, and `name`. The queue also accepts `prefix` and `attempts`. For a custom queue, implement `RagQueue.enqueue(job: RagJob, retryFailed?: boolean)` and deliver the job to `RagWorker.process(job): Promise<void>`. Each job carries its `id`. The adapter owns durable delivery and must honor requests to retry a failed job. [Worker implementation](https://github.com/nestarc/nestjs-rag/blob/916018af45188e41afc447b2e86655a878b83d8d/src/worker.ts)

## Error codes

Use `RagError.code` to distinguish a missing or malformed scope (`SCOPE_REQUIRED`), insufficient grants (`FORBIDDEN`), a conflicting document revision (`REVISION_CONFLICT`), invalid request or indexing settings (`INVALID_INPUT`), and invalid embedding output (`INVALID_EMBEDDING`).
