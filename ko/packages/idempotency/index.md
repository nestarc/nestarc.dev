---
title: NestJS 멱등성 처리와 재시도 안전성
description: "@nestarc/idempotency 1.2.0으로 NestJS에서 HTTP 재시도를 처리하고 PostgreSQL 트랜잭션에서 요청 처리 권한을 검사하세요. 중복 예약 방지와 업그레이드 방법을 설명합니다."
---

# NestJS 멱등성 처리와 재시도 안전성

`@nestarc/idempotency` **1.2.0**은 NestJS의 Express와 Fastify에서 HTTP 요청을 재시도할 때 저장된 응답을 돌려줍니다. 같은 범위에서 같은 `Idempotency-Key`와 요청 지문으로 다시 호출하면 보관 중인 완료 응답을 반환합니다. 아직 처리 중이면 `409`, 같은 키로 다른 본문을 보내면 기본 설정에서 `422`를 반환합니다.

## 설치하기

Node.js 22·24와 NestJS 10·11 또는 `^12.7.2`를 지원합니다. 0.4에서 올린다면 먼저 [저장소 전환 절차](/packages/idempotency/migration)를 확인하세요.

```bash
npm install --save-exact @nestarc/idempotency@1.2.0
npm ls @nestarc/idempotency @nestjs/common @nestjs/core
```

PostgreSQL 저장소를 사용한다면 `pg@^8.11`을 설치하고 TypeScript 프로젝트에는 개발 의존성으로 `@types/pg@^8.11`도 추가하세요. Redis 저장소에는 `ioredis@^5`가 필요합니다. 메모리 저장소는 드라이버 없이 사용할 수 있습니다.

## 1.2.0으로 업그레이드하기 {#upgrade-to-1-2-0}

1.0 또는 1.1에서 올릴 때는 **기존 요청 테이블을 변경할 필요가 없습니다.** 새 기능은 PostgreSQL 저장소에서 선택해 사용할 수 있고 기존 핸들러의 오류 처리 방식은 그대로입니다.

예를 들어 좌석 예약 도중 처리 기한이 지나면 같은 HTTP 키를 다른 요청이 다시 획득할 수 있습니다. 1.2.0에서는 현재 핸들러가 여전히 이 키의 처리권(`lease`)을 갖는지 업무 쿼리 실행 전후에 검사할 수 있습니다.

1. 인증 가드에서 매 요청의 접근 권한을 확인하고, 검증된 테넌트와 호출자로 응답 범위를 구분하세요. 응답을 재사용할 때도 같은 검사가 필요합니다.
2. `IdempotencyInterceptor`를 등록한 `@Idempotent({ required: true })` 핸들러에서 원본 `@Req()` 객체로 `requireIdempotencyLease(request)`를 호출하세요. 반환된 핸들은 핸들러가 실행 중일 때 한 번만 사용할 수 있습니다.
3. `IDEMPOTENCY_STORAGE`로 인터셉터와 같은 `PostgresStorage` 인스턴스를 주입받고, 트랜잭션을 여는 주체에 따라 아래 메서드 중 하나를 사용하세요.

- **저장소가 트랜잭션을 열 때**는 `await storage.withLease(lease, work)`를 호출하세요. 저장소가 `READ COMMITTED` 트랜잭션을 열고 커밋한 뒤 결과를 반환합니다.
- **앱에서 이미 트랜잭션을 열었다면** `await storage.withLeaseInTransaction(lease, client, work)`를 사용하세요. 같은 DB와 스키마에서 `BEGIN`을 실행한 연결을 전달하고, 앱에서 커밋 성공을 확인한 뒤 HTTP 응답을 반환하세요.

`work`에서는 전달받은 `tx.query()`로 매개변수화한 SQL만 실행하고 모든 작업이 끝날 때까지 기다리세요. 기존 트랜잭션에 참여할 때는 연결 풀이나 자동 커밋 연결을 전달할 수 없습니다. 오류가 발생하면 앱도 트랜잭션을 롤백하고 오류를 전달하세요. 커밋 결과를 확인할 수 없다면 성공 응답을 반환하지 마세요.

요청 레코드를 잠근 뒤와 콜백 실행 후에 소유권과 만료 시각을 검사합니다. 처리권을 잃으면 콜백에서 실행한 변경을 롤백하고 `IdempotencyLeaseLostError`(HTTP 409)가 발생합니다. 마지막 검사와 커밋 사이에도 시간이 흐르므로 트랜잭션은 짧게 유지하세요.

::: warning 응답이 끊겼다면 업무 키로 결과를 확인하세요
HTTP 응답은 업무 트랜잭션이 커밋된 뒤에 저장됩니다. 핸들을 사용한 뒤 오류가 발생하면 콜백을 롤백했어도 요청 레코드는 만료되거나 결과를 대조해 정리할 때까지 남습니다. HTTP 키가 바뀌거나 캐시가 만료돼도 같은 예약을 두 번 처리하지 않도록 예약과 접수 내역을 한 트랜잭션에 저장하세요. 접수 테이블에는 `(tenant, command)` 같은 고유 업무 키와 입력 지문, 원래 결과를 기록합니다.
:::

[좌석 예약과 롤백 검증 코드](https://github.com/nestarc/idempotency/blob/v1.2.0/test/consumers/postgres/lease.ts) · [PostgreSQL 쓰기 예제(영문)](/packages/idempotency/storage#guard-postgresql-writes) · [1.2.0 마이그레이션(영문)](/packages/idempotency/migration#upgrade-to-1-2-0)

## 1.0에서 1.1.0으로 업그레이드

1.1.0부터 NestJS `^12.7.2`를 지원합니다. 1.0.0에서 올릴 때 어댑터 경로, 저장소 키, 응답 형식, SQL 스키마는 그대로입니다.

NestJS 12에서는 `@nestjs/common`, `@nestjs/core`, Express 또는 Fastify 어댑터의 버전을 맞추세요. 동기 ESM 로딩을 지원하는 최신 Node 22 또는 24를 사용하고 TypeScript의 `module`과 `moduleResolution`을 모두 `NodeNext`로 지정합니다. [설치 검증](https://github.com/nestarc/idempotency/blob/v1.2.0/test/consumers/README.md)에는 NestJS 10·11에서 TypeScript 5.7.3, NestJS 12에서 5.9.3을 사용했습니다.

## 에이전트가 좌석 예약을 재시도할 때

이 [좌석 예약 예제](https://github.com/nestarc/idempotency/blob/v1.2.0/test/consumers/postgres/delegated-action.ts)는 HTTP 응답을 메모리에, 업무 기록을 PostgreSQL에 저장합니다. `POST /seats/:command`에 `{"seats":1}`을 보내면 서버는 매 요청에서 가드로 권한을 먼저 검사하고 검증한 테넌트, 사용자, 에이전트를 HTTP 메서드와 경로에 더해 응답을 구분합니다.

```ts
import { IdempotencyModule, MemoryStorage } from '@nestarc/idempotency';

type Grant = { tenant: string; principal: string; agent: string };

IdempotencyModule.forRoot({
  storage: new MemoryStorage(), // 단일 프로세스 예제
  scope: (ctx) => {
    const { grant } = ctx.switchToHttp().getRequest<{ grant: Grant }>();
    return [grant.tenant, grant.principal, grant.agent];
  },
});
```

서로 다른 `Idempotency-Key`로 동시에 요청하면 두 요청 모두 핸들러에 도달할 수 있습니다. 예제는 PostgreSQL의 `(tenant, command)`를 기본 키로 두고 명령을 처음 기록한 경우에만 같은 SQL 문에서 예약 좌석 수를 늘립니다.

| 재시도 조건 | 예제의 결과 |
| --- | --- |
| 같은 예약 명령에 서로 다른 HTTP 키 사용 | 두 요청 모두 `202`와 같은 접수 번호를 받습니다. 좌석은 한 번만 예약됩니다. |
| 응답 저장 후 같은 키로 재호출 | `Idempotency-Status: replayed`와 같은 접수 번호를 받습니다. |
| 재시작으로 메모리 캐시가 사라짐 | 데이터베이스에 기록된 접수 번호를 반환합니다. |
| 같은 테넌트의 다른 사용자나 에이전트로 변경 | 같은 명령은 `409`, 기존 접수 번호 조회는 `404`로 차단합니다. |
| 제출 권한 철회 | 캐시 조회 전에 `403`을 반환합니다. 읽기 권한까지 철회하면 접수 번호 조회도 차단합니다. |

예제는 한 자리만 예약합니다. 인원처럼 변경 가능한 입력이 있다면 승인한 입력의 지문도 명령과 함께 저장하고 비교하세요.

[Actions](/ko/packages/actions/)에서 같은 제안을 재시도할 때는 기존 `businessKey`를 쓰고 반환된 `actionId`로 승인·실행·결과 조회를 이어갑니다. 도구 호출마다 바뀌는 ID는 중복 방지 기준으로 쓰지 마세요. 상세 결과를 보여 주기 전에 현재 권한을 다시 확인하세요.

[승인 권한이 재발급](/ko/packages/actions/#approval-binding)되어 워커가 `STALE_PLAN`을 받았다면 사용자의 의사를 다시 확인하세요. **새 `businessKey`**로 작업을 제안하고 다시 승인받아야 합니다.

## 1.0에서 바뀐 계약

- 1.0.0에서 Node.js **22 또는 24**, NestJS **10 또는 11**을 지원했습니다. Node 20은 지원 대상에서 제외되었습니다.
- Redis는 `@nestarc/idempotency/redis`, Postgres와 sweep 서비스는 `@nestarc/idempotency/postgres`에서 가져옵니다.
- 저장소 키는 버전이 포함된 해시 주소를 사용합니다. 사용자 정의 scope는 인증된 tenant/user 식별자를 HTTP method와 실제 경로에 **추가**합니다.
- 헤더는 하나의 원시 문자열입니다. 중복·쉼표 연결·빈 값 등을 거부하고, 기본 길이 제한은 **UTF-8 255바이트**입니다.
- 응답 변환이 끝난 plain JSON을 저장합니다. 지원하지 않는 응답은 캐시하지 않으며 기존 `PROCESSING` lease를 유지합니다.
- 관측 이벤트의 `scope`가 해시 `namespace`로 바뀌고, 오류는 고정된 `code`/`operation`으로 분류됩니다.

## 0.4에서 업그레이드

1.0은 기존 키와 응답 포맷을 자동으로 읽거나 변환하지 않습니다. **별도의 비어 있는 저장소 영역**, 과거 명령까지 포함하는 영속적 비즈니스 중복 방지, 구버전·신버전 실행이 겹치지 않는 일괄 전환이 필요합니다. 새 Redis prefix만 지정하거나 캐시 TTL이 끝나기를 기다리는 것으로는 이미 수행된 결제·주문이 다시 실행되는 일을 막을 수 없습니다.

[1.0 마이그레이션 가이드](/packages/idempotency/migration)에서 전환 및 롤백 절차를 확인하세요. PostgreSQL의 1.0 전환에는 새 컬럼이 필요하지 않지만, 기존 테이블과 분리된 새 테이블 또는 별도 저장소가 필요합니다.

## 보장과 한계

원자적 create와 token 기반 compare-and-set은 한 레코드의 소유권과 완료 응답을 보호합니다. 처리 lease가 만료되면 원래 작업이 계속 실행 중이어도 다음 요청이 키를 획득할 수 있습니다. DB의 unique command/inbox와 외부 서비스의 중복 방지·결과 대조가 별도로 필요합니다.

인증과 권한 검사는 replay에서도 실행되는 guard에 배치하고, idempotency interceptor는 응답 serializer보다 먼저 등록합니다. 메모리 저장소는 재시작 시 사라지고 여러 프로세스를 조정하지 않으므로 운영에서는 공유 Redis 또는 PostgreSQL을 사용합니다.

[설치](/packages/idempotency/installation) · [동작 원리](/packages/idempotency/how-it-works) · [저장소 어댑터](/packages/idempotency/storage) · [1.2.0 변경 이력](https://github.com/nestarc/idempotency/blob/v1.2.0/CHANGELOG.md)
