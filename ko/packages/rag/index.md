---
title: NestJS 테넌트별 RAG 문서 검색과 출처 인용
description: "@nestarc/rag로 텍스트와 Markdown 문서를 PostgreSQL에 색인하고, 사용자에게 허용된 지식 베이스에서 답변에 인용할 구절을 검색하세요."
---

# NestJS 테넌트별 RAG 문서 검색

`@nestarc/rag`는 NestJS 애플리케이션에서 텍스트와 Markdown 문서를 PostgreSQL에 색인하고 pgvector로 검색하는 패키지입니다. 고객 A의 환불 기한이 14일이고 고객 B는 30일이라면, 같은 질문을 받더라도 각 고객이 읽을 수 있는 정책에서 근거 구절을 가져옵니다. 애플리케이션은 이 구절을 언어 모델에 전달하고 답변에 출처를 표시할 수 있습니다.

[영문 가이드](/packages/rag/) · [npm 패키지](https://www.npmjs.com/package/@nestarc/rag) · [0.1.0 릴리스](https://github.com/nestarc/nestjs-rag/releases/tag/v0.1.0)

## 설치와 색인 준비

0.1.0은 NestJS 11과 Node.js `^24.22.3 || >=26.13.1`에서 사용합니다. 기본 제공 BullMQ 연동을 쓰는 경우 NestJS 앱에서 다음과 같이 설치하고 Redis를 준비합니다.

```sh
npm install @nestarc/rag@0.1.0 pg@8 'bullmq@^5.76.2'
```

1. PostgreSQL 서버에 pgvector를 설치합니다. 배포 마이그레이션에서 `await migrateRag(migrationPool)`을 호출해 `vector` 확장과 테이블을 생성합니다.
2. `RagModule.register()`에 앱의 `pg.Pool`, `RagEmbedder`, 색인 설정, 큐 설정을 전달합니다. 문서와 질문에 같은 임베딩 모델과 벡터 차원을 사용합니다. 자체 큐를 쓰면 `RagQueue`를 구현하고 작업을 `RagWorker.process()`에 전달합니다.
3. 서버에서 인증된 사용자의 테넌트와 접근 가능한 지식 베이스를 확인해 `RagScope`를 만듭니다. 문서 쓰기 권한을 확인한 경우에만 `writable: true`를 부여합니다.

## 검색 결과에서 출처 인용하기

`RagService.upsertDocument()`로 문서를 제출하면 백그라운드 색인 작업의 `jobId`를 받습니다. `getDocumentStatus()`가 반환하는 최신 작업의 ID가 제출한 ID와 일치하고 상태가 `ready`이면 그 버전을 검색할 수 있습니다.

아래 예제에서 `rag`는 주입받은 `RagService`이고, `readScope`는 서버가 확인한 사용자의 읽기 범위입니다.

```ts
const hits = await rag.retrieve({
  scope: readScope,
  query: '환불은 며칠 이내에 신청해야 하나요?',
  topK: 3,
})
```

각 결과에는 근거 구절(`text`), 문서 식별자(`sourceId`), 버전(`revision`), 원문 위치(`location`)가 들어 있습니다. 해당 버전의 원문에 `slice(location.start, location.end)`를 적용하면 답변과 함께 보여 줄 인용 구절을 얻습니다. [두 테넌트의 검색 결과를 비교하는 실행 예제](https://github.com/nestarc/nestjs-rag/blob/v0.1.0/examples/quickstart.mjs) · [검색 결과로 답변을 만드는 예제](https://github.com/nestarc/nestjs-rag/blob/v0.1.0/examples/answer-question.mjs)

## 문서 갱신과 삭제

문서를 수정할 때는 같은 테넌트, 지식 베이스, `sourceId`를 유지하고 `revision`을 높입니다. 새 버전의 색인이 준비될 때까지는 이전 버전에서 검색합니다. 최신 버전의 내용과 색인 설정이 같으면 재제출 시 같은 `jobId`를 받습니다. `deleteDocument()`를 호출하면 해당 문서의 모든 버전과 구절, 벡터를 삭제하며 지연된 색인 작업이 문서를 되살릴 수 없습니다. [0.1.0 문서 수명 주기](https://github.com/nestarc/nestjs-rag/blob/v0.1.0/README.md#document-updates-reindexing-and-deletion)
