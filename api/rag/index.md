# @nestarc/rag

<!-- api-context:start -->
Import the APIs below from [`@nestarc/rag` 0.1.1](https://www.npmjs.com/package/@nestarc/rag/v/0.1.1). See the [two-tenant example](/packages/rag/#try-a-two-tenant-search) or [install and upgrade](/packages/rag/installation).

## Module and migration

Run [`migrateRag`](#api-migraterag) during deployment. On PostgreSQL 14 and later, rerun it as the table owner to collect retrieval statistics. Pass the runtime pool, embedder, indexing settings, and queue to [`RagModule.register`](#api-register).

Inject [`RagService`](#api-ragservice) and build [`RagScope`](#api-ragscope) from the caller's verified grants. When polling [`getDocumentStatus`](#api-getdocumentstatus), compare the returned job ID with the one from [`upsertDocument`](#api-upsertdocument). [Retrieval](#api-retrieve) returns passages from active revisions, with offsets into the original text.

## Embedder and queue adapters

[`RagEmbedder`](#api-ragembedder) must return one vector per chunk in input order. Use [BullMQ](#api-bullqueueoptions) or implement [`RagQueue`](#api-ragqueue). A custom queue can pass a synchronous `willRetry` callback to [`RagWorker.process`](#api-process) to keep a job pending between attempts. [Retry and logging guide](/packages/rag/installation#indexing-failures-and-retries)

## Error codes

Use [`RagError.code`](#api-code) to distinguish missing or malformed scope (`SCOPE_REQUIRED`), insufficient grants (`FORBIDDEN`), revision conflicts (`REVISION_CONFLICT`), invalid input (`INVALID_INPUT`), and invalid vectors (`INVALID_EMBEDDING`).
<!-- api-context:end -->

## Classes

<a id="api-ragerror"></a>

### RagError

Defined in: [types.ts:91](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L91)

#### Extends

- `Error`

#### Constructors

<a id="api-constructor"></a>

##### Constructor

```ts
new RagError(code, message): RagError;
```

Defined in: [types.ts:94](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L94)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `code` | [`RagErrorCode`](#api-ragerrorcode-1) |
| `message` | `string` |

###### Returns

[`RagError`](#api-ragerror)

###### Overrides

```ts
Error.constructor
```

#### Properties

<a id="api-code"></a>

##### code

```ts
readonly code: RagErrorCode;
```

Defined in: [types.ts:92](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L92)

***

<a id="api-ragmodule"></a>

### RagModule

Defined in: [module.ts:10](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/module.ts#L10)

#### Constructors

<a id="api-constructor-1"></a>

##### Constructor

```ts
new RagModule(): RagModule;
```

###### Returns

[`RagModule`](#api-ragmodule)

#### Methods

<a id="api-register"></a>

##### register()

```ts
static register(options): DynamicModule;
```

Defined in: [module.ts:11](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/module.ts#L11)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`RagModuleOptions`](#api-ragmoduleoptions) |

###### Returns

`DynamicModule`

***

<a id="api-ragservice"></a>

### RagService

Defined in: [service.ts:10](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/service.ts#L10)

#### Constructors

<a id="api-constructor-2"></a>

##### Constructor

```ts
new RagService(
   pool,
   queue,
   embedder,
   indexing): RagService;
```

Defined in: [service.ts:16](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/service.ts#L16)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `pool` | `Pool` |
| `queue` | [`RagQueue`](#api-ragqueue) |
| `embedder` | [`RagEmbedder`](#api-ragembedder) |
| `indexing` | [`IndexingOptions`](#api-indexingoptions) |

###### Returns

[`RagService`](#api-ragservice)

#### Methods

<a id="api-deletedocument"></a>

##### deleteDocument()

```ts
deleteDocument(request): Promise<void>;
```

Defined in: [service.ts:43](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/service.ts#L43)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `request` | [`ScopedDocument`](#api-scopeddocument) |

###### Returns

`Promise`\<`void`\>

<a id="api-getdocumentstatus"></a>

##### getDocumentStatus()

```ts
getDocumentStatus(request): Promise<DocumentStatus | null>;
```

Defined in: [service.ts:39](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/service.ts#L39)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `request` | [`ScopedDocument`](#api-scopeddocument) |

###### Returns

`Promise`\<[`DocumentStatus`](#api-documentstatus) \| `null`\>

<a id="api-retrieve"></a>

##### retrieve()

```ts
retrieve(request): Promise<Evidence[]>;
```

Defined in: [service.ts:47](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/service.ts#L47)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `request` | [`RetrieveInput`](#api-retrieveinput) |

###### Returns

`Promise`\<[`Evidence`](#api-evidence)[]\>

<a id="api-upsertdocument"></a>

##### upsertDocument()

```ts
upsertDocument(request): Promise<Submission>;
```

Defined in: [service.ts:24](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/service.ts#L24)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `request` | [`UpsertDocumentInput`](#api-upsertdocumentinput) |

###### Returns

`Promise`\<[`Submission`](#api-submission)\>

***

<a id="api-ragworker"></a>

### RagWorker

Defined in: [worker.ts:41](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/worker.ts#L41)

#### Constructors

<a id="api-constructor-3"></a>

##### Constructor

```ts
new RagWorker(pool, embedder): RagWorker;
```

Defined in: [worker.ts:45](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/worker.ts#L45)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `pool` | `Pool` |
| `embedder` | [`RagEmbedder`](#api-ragembedder) |

###### Returns

[`RagWorker`](#api-ragworker)

#### Methods

<a id="api-process"></a>

##### process()

###### Call Signature

```ts
process(job, willRetry): Promise<void>;
```

Defined in: [worker.ts:51](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/worker.ts#L51)

A queue that will automatically redeliver this attempt can keep its status pending.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `job` | [`RagJob`](#api-ragjob) |
| `willRetry` | (`error`) => `boolean` |

###### Returns

`Promise`\<`void`\>

###### Call Signature

```ts
process(job): Promise<void>;
```

Defined in: [worker.ts:52](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/worker.ts#L52)

A queue that will automatically redeliver this attempt can keep its status pending.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `job` | [`RagJob`](#api-ragjob) |

###### Returns

`Promise`\<`void`\>

## Interfaces

<a id="api-bullqueueoptions"></a>

### BullQueueOptions

Defined in: [types.ts:74](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L74)

#### Properties

<a id="api-attempts"></a>

##### attempts?

```ts
optional attempts?: number;
```

Defined in: [types.ts:79](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L79)

<a id="api-name"></a>

##### name

```ts
name: string;
```

Defined in: [types.ts:77](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L77)

<a id="api-prefix"></a>

##### prefix?

```ts
optional prefix?: string;
```

Defined in: [types.ts:78](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L78)

<a id="api-type"></a>

##### type

```ts
type: "bullmq";
```

Defined in: [types.ts:75](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L75)

<a id="api-url"></a>

##### url

```ts
url: string;
```

Defined in: [types.ts:76](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L76)

***

<a id="api-documentstatus"></a>

### DocumentStatus

Defined in: [types.ts:45](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L45)

#### Extends

- [`Submission`](#api-submission)

#### Properties

<a id="api-documentid"></a>

##### documentId

```ts
documentId: string;
```

Defined in: [types.ts:41](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L41)

###### Inherited from

[`Submission`](#api-submission).[`documentId`](#api-documentid-2)

<a id="api-indexing"></a>

##### indexing

```ts
indexing: IndexingOptions;
```

Defined in: [types.ts:48](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L48)

<a id="api-jobid"></a>

##### jobId

```ts
jobId: string;
```

Defined in: [types.ts:42](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L42)

###### Inherited from

[`Submission`](#api-submission).[`jobId`](#api-jobid-1)

<a id="api-revision"></a>

##### revision

```ts
revision: number;
```

Defined in: [types.ts:46](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L46)

<a id="api-state"></a>

##### state

```ts
state: "pending" | "processing" | "failed" | "ready";
```

Defined in: [types.ts:47](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L47)

***

<a id="api-documenttarget"></a>

### DocumentTarget

Defined in: [types.ts:9](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L9)

#### Extended by

- [`ScopedDocument`](#api-scopeddocument)
- [`Evidence`](#api-evidence)

#### Properties

<a id="api-knowledgebaseid"></a>

##### knowledgeBaseId

```ts
knowledgeBaseId: string;
```

Defined in: [types.ts:11](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L11)

<a id="api-sourceid"></a>

##### sourceId

```ts
sourceId: string;
```

Defined in: [types.ts:12](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L12)

<a id="api-tenantid"></a>

##### tenantId

```ts
tenantId: string;
```

Defined in: [types.ts:10](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L10)

***

<a id="api-evidence"></a>

### Evidence

Defined in: [types.ts:51](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L51)

#### Extends

- [`DocumentTarget`](#api-documenttarget)

#### Properties

<a id="api-documentid-1"></a>

##### documentId

```ts
documentId: string;
```

Defined in: [types.ts:52](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L52)

<a id="api-knowledgebaseid-1"></a>

##### knowledgeBaseId

```ts
knowledgeBaseId: string;
```

Defined in: [types.ts:11](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L11)

###### Inherited from

[`DocumentTarget`](#api-documenttarget).[`knowledgeBaseId`](#api-knowledgebaseid)

<a id="api-location"></a>

##### location

```ts
location: {
  end: number;
  start: number;
};
```

Defined in: [types.ts:57](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L57)

Half-open offsets into the original JavaScript string.

###### end

```ts
end: number;
```

###### start

```ts
start: number;
```

<a id="api-revision-1"></a>

##### revision

```ts
revision: number;
```

Defined in: [types.ts:53](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L53)

<a id="api-sourceid-1"></a>

##### sourceId

```ts
sourceId: string;
```

Defined in: [types.ts:12](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L12)

###### Inherited from

[`DocumentTarget`](#api-documenttarget).[`sourceId`](#api-sourceid)

<a id="api-tenantid-1"></a>

##### tenantId

```ts
tenantId: string;
```

Defined in: [types.ts:10](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L10)

###### Inherited from

[`DocumentTarget`](#api-documenttarget).[`tenantId`](#api-tenantid)

<a id="api-text"></a>

##### text

```ts
text: string;
```

Defined in: [types.ts:55](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L55)

<a id="api-title"></a>

##### title

```ts
title: string;
```

Defined in: [types.ts:54](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L54)

***

<a id="api-indexingoptions"></a>

### IndexingOptions

Defined in: [types.ts:19](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L19)

#### Properties

<a id="api-chunksize"></a>

##### chunkSize

```ts
chunkSize: number;
```

Defined in: [types.ts:23](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L23)

Maximum UTF-16 code units per chunk, rounded up at a surrogate pair.

<a id="api-dimensions"></a>

##### dimensions

```ts
dimensions: number;
```

Defined in: [types.ts:21](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L21)

<a id="api-model"></a>

##### model

```ts
model: string;
```

Defined in: [types.ts:20](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L20)

***

<a id="api-ragembedder"></a>

### RagEmbedder

Defined in: [types.ts:60](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L60)

#### Methods

<a id="api-embeddocuments"></a>

##### embedDocuments()

```ts
embedDocuments(texts, indexing): Promise<number[][]>;
```

Defined in: [types.ts:61](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L61)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `texts` | `string`[] |
| `indexing` | [`IndexingOptions`](#api-indexingoptions) |

###### Returns

`Promise`\<`number`[][]\>

<a id="api-embedquery"></a>

##### embedQuery()

```ts
embedQuery(query, indexing): Promise<number[]>;
```

Defined in: [types.ts:62](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L62)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `query` | `string` |
| `indexing` | [`IndexingOptions`](#api-indexingoptions) |

###### Returns

`Promise`\<`number`[]\>

***

<a id="api-ragjob"></a>

### RagJob

Defined in: [types.ts:65](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L65)

#### Properties

<a id="api-id"></a>

##### id

```ts
id: string;
```

Defined in: [types.ts:66](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L66)

***

<a id="api-ragmoduleoptions"></a>

### RagModuleOptions

Defined in: [types.ts:82](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L82)

#### Properties

<a id="api-embedder"></a>

##### embedder

```ts
embedder: RagEmbedder;
```

Defined in: [types.ts:84](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L84)

<a id="api-indexing-1"></a>

##### indexing

```ts
indexing: IndexingOptions;
```

Defined in: [types.ts:85](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L85)

<a id="api-pool"></a>

##### pool

```ts
pool: Pool;
```

Defined in: [types.ts:83](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L83)

<a id="api-queue"></a>

##### queue

```ts
queue: RagQueue | BullQueueOptions;
```

Defined in: [types.ts:86](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L86)

***

<a id="api-ragqueue"></a>

### RagQueue

Defined in: [types.ts:69](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L69)

#### Methods

<a id="api-enqueue"></a>

##### enqueue()

```ts
enqueue(job, retryFailed?): Promise<unknown>;
```

Defined in: [types.ts:71](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L71)

A failed version may still have an active delivery acknowledging its failure.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `job` | [`RagJob`](#api-ragjob) |
| `retryFailed?` | `boolean` |

###### Returns

`Promise`\<`unknown`\>

***

<a id="api-ragscope"></a>

### RagScope

Defined in: [types.ts:3](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L3)

#### Properties

<a id="api-knowledgebaseids"></a>

##### knowledgeBaseIds

```ts
knowledgeBaseIds: readonly string[];
```

Defined in: [types.ts:5](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L5)

<a id="api-tenantid-2"></a>

##### tenantId

```ts
tenantId: string;
```

Defined in: [types.ts:4](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L4)

<a id="api-writable"></a>

##### writable

```ts
writable: boolean;
```

Defined in: [types.ts:6](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L6)

***

<a id="api-retrieveinput"></a>

### RetrieveInput

Defined in: [types.ts:34](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L34)

#### Properties

<a id="api-query"></a>

##### query

```ts
query: string;
```

Defined in: [types.ts:36](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L36)

<a id="api-scope"></a>

##### scope

```ts
scope: RagScope;
```

Defined in: [types.ts:35](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L35)

<a id="api-topk"></a>

##### topK

```ts
topK: number;
```

Defined in: [types.ts:37](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L37)

***

<a id="api-scopeddocument"></a>

### ScopedDocument

Defined in: [types.ts:15](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L15)

#### Extends

- [`DocumentTarget`](#api-documenttarget)

#### Extended by

- [`UpsertDocumentInput`](#api-upsertdocumentinput)

#### Properties

<a id="api-knowledgebaseid-2"></a>

##### knowledgeBaseId

```ts
knowledgeBaseId: string;
```

Defined in: [types.ts:11](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L11)

###### Inherited from

[`DocumentTarget`](#api-documenttarget).[`knowledgeBaseId`](#api-knowledgebaseid)

<a id="api-scope-1"></a>

##### scope

```ts
scope: RagScope;
```

Defined in: [types.ts:16](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L16)

<a id="api-sourceid-2"></a>

##### sourceId

```ts
sourceId: string;
```

Defined in: [types.ts:12](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L12)

###### Inherited from

[`DocumentTarget`](#api-documenttarget).[`sourceId`](#api-sourceid)

<a id="api-tenantid-3"></a>

##### tenantId

```ts
tenantId: string;
```

Defined in: [types.ts:10](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L10)

###### Inherited from

[`DocumentTarget`](#api-documenttarget).[`tenantId`](#api-tenantid)

***

<a id="api-submission"></a>

### Submission

Defined in: [types.ts:40](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L40)

#### Extended by

- [`DocumentStatus`](#api-documentstatus)

#### Properties

<a id="api-documentid-2"></a>

##### documentId

```ts
documentId: string;
```

Defined in: [types.ts:41](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L41)

<a id="api-jobid-1"></a>

##### jobId

```ts
jobId: string;
```

Defined in: [types.ts:42](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L42)

***

<a id="api-upsertdocumentinput"></a>

### UpsertDocumentInput

Defined in: [types.ts:26](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L26)

#### Extends

- [`ScopedDocument`](#api-scopeddocument)

#### Properties

<a id="api-format"></a>

##### format

```ts
format: "text" | "markdown";
```

Defined in: [types.ts:30](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L30)

<a id="api-indexing-2"></a>

##### indexing?

```ts
optional indexing?: IndexingOptions;
```

Defined in: [types.ts:31](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L31)

<a id="api-knowledgebaseid-3"></a>

##### knowledgeBaseId

```ts
knowledgeBaseId: string;
```

Defined in: [types.ts:11](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L11)

###### Inherited from

[`ScopedDocument`](#api-scopeddocument).[`knowledgeBaseId`](#api-knowledgebaseid-2)

<a id="api-revision-2"></a>

##### revision

```ts
revision: number;
```

Defined in: [types.ts:27](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L27)

<a id="api-scope-2"></a>

##### scope

```ts
scope: RagScope;
```

Defined in: [types.ts:16](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L16)

###### Inherited from

[`ScopedDocument`](#api-scopeddocument).[`scope`](#api-scope-1)

<a id="api-sourceid-3"></a>

##### sourceId

```ts
sourceId: string;
```

Defined in: [types.ts:12](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L12)

###### Inherited from

[`ScopedDocument`](#api-scopeddocument).[`sourceId`](#api-sourceid-2)

<a id="api-tenantid-4"></a>

##### tenantId

```ts
tenantId: string;
```

Defined in: [types.ts:10](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L10)

###### Inherited from

[`ScopedDocument`](#api-scopeddocument).[`tenantId`](#api-tenantid-3)

<a id="api-text-1"></a>

##### text

```ts
text: string;
```

Defined in: [types.ts:28](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L28)

<a id="api-title-1"></a>

##### title

```ts
title: string;
```

Defined in: [types.ts:29](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L29)

## Type Aliases

<a id="api-ragerrorcode-1"></a>

### RagErrorCode

```ts
type RagErrorCode =
  | "SCOPE_REQUIRED"
  | "FORBIDDEN"
  | "REVISION_CONFLICT"
  | "INVALID_INPUT"
  | "INVALID_EMBEDDING";
```

Defined in: [types.ts:89](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/types.ts#L89)

## Functions

<a id="api-migraterag"></a>

### migrateRag()

```ts
function migrateRag(pool): Promise<void>;
```

Defined in: [db.ts:53](https://github.com/nestarc/nestjs-rag/blob/95b83393ba326417ee71af7bfea4d79e1a34b3b9/src/db.ts#L53)

Install pgvector and the RAG tables in the pool's current database and schema.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `pool` | `Pool` |

#### Returns

`Promise`\<`void`\>
