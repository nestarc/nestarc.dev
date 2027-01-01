---
title: NestJS 테넌트별 RAG 문서 검색과 출처 인용
description: "@nestarc/rag로 텍스트와 Markdown 문서를 PostgreSQL에 색인하고, 사용자에게 허용된 지식 베이스에서 답변에 인용할 구절을 검색하세요."
---

# NestJS 테넌트별 RAG 문서 검색

`@nestarc/rag`는 NestJS 애플리케이션에서 텍스트와 Markdown 문서를 PostgreSQL에 색인하고 pgvector로 검색하는 패키지입니다. 고객 A의 환불 기한이 14일이고 고객 B는 30일이라면, 같은 질문을 받더라도 각 고객이 읽을 수 있는 정책에서 근거 구절을 가져옵니다. 애플리케이션은 이 구절을 언어 모델에 전달하고 답변에 출처를 표시할 수 있습니다.

[영문 가이드](/packages/rag/) · [npm 패키지](https://www.npmjs.com/package/@nestarc/rag/v/0.1.1) · [0.1.1 릴리스](https://github.com/nestarc/nestjs-rag/releases/tag/v0.1.1)

## 설치와 색인 준비

0.1.1은 NestJS 11과 Node.js `^24.22.3 || >=26.13.1`에서 사용합니다. 기본 제공 BullMQ 연동을 쓰는 경우 [BullMQ의 npm 설정과 반복 작업 주의사항](/packages/jobs/installation#bullmq-dependencies)을 먼저 확인하세요. 이어서 NestJS 앱에 다음 패키지를 설치하고 Redis를 준비합니다.

```sh
npm install @nestarc/rag@0.1.1 pg@8.23.1 bullmq@5.81.6 --save-exact --strict-peer-deps
```

1. PostgreSQL 서버에 pgvector를 설치합니다. 배포 마이그레이션에서 `await migrateRag(migrationPool)`을 호출해 `vector` 확장과 테이블을 생성합니다.
2. `RagModule.register()`에 앱의 `pg.Pool`, `RagEmbedder`, 색인 설정, 큐 설정을 전달합니다. 문서와 질문에 같은 임베딩 모델과 벡터 차원을 사용합니다. 자체 큐를 쓰면 `RagQueue`를 구현하고 작업을 `RagWorker.process()`에 전달합니다.
3. 서버에서 인증된 사용자의 테넌트와 접근 가능한 지식 베이스를 확인해 `RagScope`를 만듭니다. 문서 쓰기 권한을 확인한 경우에만 `writable: true`를 부여합니다.

### 0.1.0에서 업그레이드하기

**PostgreSQL 14 이상**에서는 기존 스키마에서 **RAG 테이블 소유자 권한**으로 `await migrateRag(migrationPool)`을 다시 실행하세요. PostgreSQL이 검색 조건에 맞는 구절 수를 추정할 수 있도록 임베딩 모델, 설정한 차원, 저장된 벡터의 실제 차원에 대한 통계를 수집합니다. 문서를 다시 임베딩할 필요는 없습니다.

마이그레이션은 통계 객체를 처음 만들 때 기존 데이터를 표본 추출합니다. 이후에는 PostgreSQL의 `ANALYZE` 또는 자동 분석이 통계를 갱신합니다. PostgreSQL 14 미만에서는 이 단계를 건너뜁니다.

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

각 결과에는 근거 구절(`text`), 문서 식별자(`sourceId`), 버전(`revision`), 원문 위치(`location`)가 들어 있습니다. 해당 버전의 원문에 `slice(location.start, location.end)`를 적용하면 답변과 함께 보여 줄 인용 구절을 얻습니다. [두 테넌트의 검색 결과를 비교하는 실행 예제](https://github.com/nestarc/nestjs-rag/blob/v0.1.1/examples/quickstart.mjs) · [검색 결과로 답변을 만드는 예제](https://github.com/nestarc/nestjs-rag/blob/v0.1.1/examples/answer-question.mjs)

## 문서 갱신과 삭제

문서를 수정할 때는 같은 테넌트, 지식 베이스, `sourceId`를 유지하고 `revision`을 높입니다. 새 버전의 색인이 준비될 때까지는 이전 버전에서 검색합니다. 임베더가 일부 구절의 벡터를 누락하거나 전달받은 설정을 바꿔도 워커는 저장된 차원을 기준으로 모든 구절을 검증합니다. 검증에 실패하면 이전 버전을 계속 검색할 수 있습니다.

`deleteDocument()`를 호출하면 해당 문서의 모든 버전과 구절, 벡터를 삭제합니다. 뒤늦게 실행된 색인 작업도 삭제된 문서를 복원할 수 없습니다. [문서 갱신과 삭제 예제](https://github.com/nestarc/nestjs-rag/blob/v0.1.1/README.md#document-updates-reindexing-and-deletion)

## 색인 실패와 재시도

BullMQ를 사용하면 첫 실행이나 자동 재시도를 기다리는 동안 작업 상태가 `pending`입니다. 워커가 작업을 시작하면 `processing`으로 바뀝니다. 최대 시도 횟수에 도달해도 성공하지 못하거나 복구할 수 없는 오류가 발생하면 `failed`가 됩니다.

Nest 로그에서 `jobId`로 `rag.indexing.failed` 이벤트를 찾으세요. 워커는 재시도할 때 경고를, 최종 실패 시 오류를 기록합니다. 로그에는 현재 시도 횟수(`attempt`), 최대 시도 횟수(`attempts`), 오류 코드(`code`)가 들어가며 문서 본문과 애플리케이션의 예외 메시지는 제외됩니다.

- `INVALID_EMBEDDING`이면 구절마다 벡터가 하나씩 있는지, 차원과 값이 올바른지 확인하세요.
- `INDEXING_FAILED`이면 애플리케이션의 진단 기록에서 원인을 확인하세요.

원인을 해결한 뒤 실패한 최신 버전을 같은 내용과 색인 설정으로 다시 제출하면 같은 `jobId`를 받습니다. 큐가 재시도를 수락하면 상태가 `pending`으로 바뀝니다. 워커가 이미 상태를 갱신했다면 그 결과를 유지합니다.

자체 큐에서 자동으로 재시도한다면 [`RagWorker.process({ id }, willRetry)`](/api/rag/#api-process)를 사용하세요. 동기 함수 `willRetry(error)`가 실제로 다시 전달할 작업에만 `true`를 반환하도록 구현합니다. 이때 워커는 상태를 `pending`으로 기록하고 오류를 큐에 다시 던집니다. 콜백을 생략하면 색인 실패 시 `failed`로 기록합니다.
