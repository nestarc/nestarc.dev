---
title: "Tenant-scoped RAG for NestJS with PostgreSQL and pgvector"
description: "Index text and Markdown and retrieve passages from a tenant’s authorized knowledge bases. Each result identifies the source revision and exact text to cite."
---

<script setup>
import PackageVersion from '../../.vitepress/theme/components/PackageVersion.vue'
</script>

# Tenant-scoped RAG for NestJS

`@nestarc/rag` handles document indexing and retrieval for retrieval-augmented generation (RAG). For example, two customers can each have a document called `handbook/returns`. When someone asks how long they have to return a purchase, retrieval searches only their tenant and the knowledge bases they can read. Each match includes the passage, the source revision, and the offsets needed to highlight it.

Documented version <PackageVersion slug="rag" />. [npm package](https://www.npmjs.com/package/@nestarc/rag/v/0.1.1) · [GitHub release](https://github.com/nestarc/nestjs-rag/releases/tag/v0.1.1)

**Upgrading from 0.1.0?** On PostgreSQL 14 or later, [rerun the migration](./installation#upgrade-from-0-1-0) as the RAG table owner to collect statistics for search queries.

## Try a two-tenant search

The release includes a working NestJS example with PostgreSQL, pgvector, Redis, and a local keyword embedder. With Node.js 24.23.0 and Docker Compose installed, run the following commands.

```bash
git clone --branch v0.1.1 --depth 1 https://github.com/nestarc/nestjs-rag.git
cd nestjs-rag
npm ci
npm run build
npm run test:services:up
node examples/quickstart.mjs
```

The same refund question returns **14 days for Acme** and **30 days for Orbit**, both from revision 1 of `manual/refund`. Run `npm run test:services:down` to remove the demo services and data. [Runnable example](https://github.com/nestarc/nestjs-rag/blob/v0.1.1/examples/quickstart.mjs)

## How a document becomes searchable

| Operation | Behavior |
| --- | --- |
| Submit a document | A writer identifies the source by tenant, knowledge base, and source ID. The service queues its text or Markdown for embedding and returns a job ID. |
| Edit a source | Increase its revision when the title, format, or text changes. Readers can search the previous revision until the worker validates every chunk and publishes the update. |
| Check progress | BullMQ reports `pending` between automatic attempts and `failed` when retries stop. [Diagnose a failed attempt](./installation#indexing-failures-and-retries) using the job ID. |
| Retry or reindex | Resubmitting the latest revision with identical content and settings keeps the same job ID. To reindex unchanged content, resubmit the revision with new embedding or chunking settings. Retrieval uses active chunks matching the query model and dimensions. |
| Retrieve evidence | The application supplies the authenticated reader’s scope and query. Each hit includes the text, source ID, document ID, revision, title, and start and end offsets. The application can pass these passages to its own answer-generation model. |
| Delete a source | Deletion removes the document, its stored versions, and their vectors. An outstanding indexing job cannot republish the deleted source. |

To wire retrieval into an existing NestJS app, follow [installation and first search](./installation). Look up the service methods, types, and errors in the [API reference](/api/rag/). For an example that passes evidence to an answer generator, see the [release example](https://github.com/nestarc/nestjs-rag/blob/v0.1.1/examples/answer-question.mjs).
