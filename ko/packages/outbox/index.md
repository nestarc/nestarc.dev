---
title: NestJS 트랜잭셔널 아웃박스
description: "@nestarc/outbox 0.5.0에서 비즈니스 변경과 이벤트를 함께 저장하고, 실패한 전달 건 하나만 승인 후 재시도하는 방법을 알아보세요."
---

# NestJS 트랜잭셔널 아웃박스

트랜잭셔널 아웃박스는 주문 같은 비즈니스 데이터와 전달할 이벤트를 같은 PostgreSQL 트랜잭션에 기록합니다. 커밋 후 워커가 이벤트를 읽어 로컬 핸들러나 브로커에 전달합니다. 이 문서는 **0.5.0** 기준입니다. `npm ls @nestarc/outbox`로 설치 버전을 확인하고 [0.5.0 README](https://github.com/nestarc/outbox/blob/v0.5.0/README.md)와 [사용 참조 문서](https://github.com/nestarc/outbox/blob/v0.5.0/USAGE.md)를 참고하세요.

## 운영 경계

- 이벤트 레코드가 비즈니스 변경과 같은 트랜잭션에서 커밋되어야 합니다. HTTP 202 응답만으로 durable delivery가 보장되지는 않습니다.
- 전달은 at-least-once이므로 소비자는 event ID를 기준으로 부수 효과의 중복 실행을 막아야 합니다.
- 0.4.0부터 주기적인 폴링이 필수입니다. `polling.enabled: false`는 LISTEN/NOTIFY 연결 여부와 관계없이 초기화 중 `OutboxConfigurationError` (`OUTBOX_INVALID_CONFIGURATION`)로 거부됩니다. 알림은 지연 시간을 줄이고, polling은 backlog·예약된 재시도·만료된 claim을 찾습니다.
- polling 간격, retry/backoff, dead-letter 처리, 보존 기간과 모니터링을 함께 설계합니다.
- 0.4.1부터 `OutboxPoller.stop({ timeoutMs })`를 사용할 수 있습니다. Jobs와 함께 쓰면 `stop()`을 기다린 뒤 `app.close()`를 호출하는 단일 종료 핸들러를 사용합니다. 기본 대기는 30초이며, `OUTBOX_SHUTDOWN_INCOMPLETE` 발생 시 Jobs·Prisma를 열어 둔 채 완료 후 다시 기다립니다. 타임아웃은 작업을 취소하지 않습니다. 자동 Nest 신호 종료를 중복 등록하지 마세요.
- 네트워크 호출은 DB 트랜잭션 안에서 직접 수행하지 않습니다.

[패키지 개요](/packages/outbox/) · [동작 원리](/packages/outbox/how-it-works) · [재시도와 backoff](/packages/outbox/retry-backoff)

## 실패한 이벤트 조사하기

패키지에 포함된 관리 API로 [응답 시간이 초과된 이벤트를 확인하고 한 건만 재시도하는 방법](/ko/guide/retry-failed-outbox-events)을 살펴보세요. 자체 서버에 운영 화면을 설치하려면 [Outbox Console](/ko/products/outbox-console/)을 확인하세요. 권한이 있는 테넌트의 실패 원인과 재시도 요청자, 사유를 확인할 수 있습니다.

## 승인받은 실패 건만 재시도하기

보고서 전달이 실패해 담당자가 재시도를 승인했다고 가정해 보겠습니다. 실행 전에 다른 워커가 같은 이벤트를 다시 보내고 또 실패하면 이벤트 ID는 그대로입니다. 첫 승인으로 두 번째 실패까지 재시도하지 않도록 0.5.0에서는 실패할 때마다 새 `failureToken`을 발급할 수 있습니다.

[Actions](/ko/packages/actions/)와 연동할 때는 에이전트에 제안과 상태 조회를 맡기고, 승인 여부는 인증된 검토자가 결정하도록 구성합니다. 아래 메서드는 신뢰할 수 있는 테넌트 ID로 만든 `OutboxTenantAdminService.forTenant(tenantId)`에서만 제공합니다.

| 단계 | 호스트 애플리케이션이 수행할 작업 |
| --- | --- |
| 제안 | `getFailure(tx, eventId)`로 실패 건을 조회합니다. `null`이면 진행을 중단합니다. 테넌트, 이벤트 ID, 토큰을 서버에 보관하고 검토자에게 필요한 요약만 보여 줍니다. |
| 확인 | 검토를 기다리는 동안 트랜잭션을 닫습니다. 실행 직전에 권한, 승인 대상의 현재 버전, 수신 측 처리 기록을 다시 확인합니다. 이미 반영됐으면 결과를 알려 주고, 확인이 어려우면 재시도를 보류합니다. |
| 실행 | `retryIfUnchanged(tx, eventId, failureToken)`으로 테넌트와 ID, `FAILED` 상태, 토큰이 모두 일치하는지 한 번의 `UPDATE`로 확인합니다. 재시도와 승인 사용 기록을 같은 트랜잭션에 커밋합니다. |

`tx`에는 `OutboxRetryTransaction`을 만족하는 Prisma 대화형 트랜잭션이나 현재 PostgreSQL 트랜잭션에 연결된 클라이언트를 전달합니다. 풀이나 루트 클라이언트를 전달하지 마세요. [실행 예제](/packages/outbox/retry-backoff#conditional-tenant-retry)처럼 승인된 값을 서버에서 다시 읽으세요. 토큰은 실패 건의 변경 여부만 확인합니다. 호출 권한은 애플리케이션에서 검사합니다.

- `applied`가 반환되고 커밋되면 같은 이벤트가 즉시 처리 가능한 `PENDING` 상태로 돌아갑니다. 기존 `retry_count`는 유지됩니다. `READ COMMITTED`에서 같은 실패 건을 동시에 재시도하면 한 건만 반영됩니다.
- 다른 테넌트의 이벤트, 변경된 상태나 토큰, 추적되지 않은 실패 건이면 `conflict`가 반환됩니다. 마이그레이션이 없거나 트리거가 비활성화된 경우에도 같습니다. 잘못된 UUID와 DB 오류는 예외를 발생시킵니다. 충돌이나 오류가 발생하면 롤백하고 `retry()`나 `retryMany()`로 우회하지 마세요.
- `SENT`는 로컬 핸들러 또는 발행자가 처리를 마쳤다는 뜻입니다. 수신 측의 실제 반영 여부는 테넌트와 이벤트 ID로 처리 기록을 조회해 판단합니다. 수신자는 [Inbox](/ko/packages/inbox/) 등으로 중복 처리를 막아야 합니다.

## 0.5.0 업그레이드

0.4.x에서 사용하던 기본 스키마와 수동 재시도 API는 그대로 쓸 수 있습니다. 0.4.2 이전 버전에서 올린다면 핸들러를 싱글턴으로 등록하고 워커에서 요청 범위 의존성을 제거하세요. `outbox_events` 기본 키가 `id` 한 열로 구성됐는지도 확인합니다.

관리 API의 시각 조회와 날짜 필터, 삭제 기준은 PostgreSQL 세션 시간대가 달라도 같은 시점을 가리킵니다. `list()`와 `listPage()`는 생성 시각이 `after` 이상이고 `before` 미만인 행을 찾습니다. `purgeSent({ before })`는 `processed_at`이 기준 시각보다 이른 `SENT` 행만 삭제합니다. 예약 삭제를 재개하기 전에 애플리케이션이 시차를 따로 보정하고 있는지 확인하세요.

### 실패 추적 켜기와 끄기

기본 설치와 통합 업그레이드 SQL은 실패 추적을 켜지 않습니다. 조건부 재시도가 필요하면 현재 스키마에 [선택형 마이그레이션](/packages/outbox/installation#failure-tracking)을 적용합니다.

1. 테이블 잠금 시간을 확보한 뒤 스키마 소유자로 접속해 `search_path`를 해당 테이블이 있는 신뢰된 스키마로 한정합니다. `@nestarc/outbox/src/sql/enable-failure-tokens.sql` 파일 전체를 한 번 실행합니다.
2. 추가된 트리거가 `FAILED` 진입 시 `failure_token`에 새 UUID를 기록합니다. 호환되는 구버전 워커나 `markFailed()`를 통한 변경에도 적용됩니다. 추적 중인 실패 건을 수정하면 토큰이 바뀌고, 실패 상태를 벗어나면 토큰이 지워집니다.
3. 적용 전에 이미 실패한 행은 수정해도 토큰이 `null`로 남습니다. 해당 건은 권한이 있는 운영자가 수신 측 결과를 확인한 뒤 수동으로 처리합니다. 이후 다시 실패하면 새 토큰이 생깁니다.
4. 추적을 끌 때는 새 요청을 중단하고 진행 중인 트랜잭션이 끝날 때까지 기다린 뒤 남은 승인을 무효화합니다. 같은 스키마에서 `@nestarc/outbox/src/sql/disable-failure-tokens.sql`을 한 번 실행합니다. 이벤트는 보존되고 추적용 열과 트리거, 함수, 제약 조건이 제거됩니다.

애플리케이션 계정에는 이벤트 행 전체에 대한 `SELECT`와 재시도에 필요한 열의 `UPDATE` 권한을 부여합니다. 트리거 관리 권한은 스키마 소유자에게 남겨 두세요. 트리거를 거치지 않은 변경이 있었다면 기존 승인을 무효화하고 추적 기능을 다시 설치합니다.

## 0.4 업그레이드

0.4.0에서 0.4.1로 올리면 자동 종료 hook도 drain 미완료 시 오류를 반환합니다. 기존의 경고 로그 후 반환 동작에 의존하지 말고, `OutboxShutdownError`를 처리하면서 작업 의존성을 유지하세요.

0.3.0 기본 스키마는 0.4.x에서도 그대로 사용합니다. 다음 애플리케이션 변경을 적용합니다.

1. `polling.enabled: false` 설정을 제거하거나 `true`로 바꿉니다.
2. 저장한 `listPage()` v1 cursor를 폐기하고 첫 페이지부터 다시 조회합니다. v2 cursor는 PostgreSQL의 마이크로초 정밀도를 보존해 0.3.0의 페이지 경계 누락 문제를 해결합니다. v1 cursor는 `OUTBOX_INVALID_CURSOR`로 거부됩니다.
3. tenant policy/provider, hook, notification 옵션을 확인합니다. 잘못된 객체 형태나 함수가 아닌 callback은 초기화 중 거부됩니다. 이 검사가 외부 연결이나 callback 동작까지 보장하지는 않습니다.

페이지 사이에는 같은 필터와 응답의 `nextCursor`를 그대로 전달합니다. 공개 레코드의 날짜는 여전히 JavaScript `Date`이므로 cursor를 다시 만들 수 없습니다. [0.4 설정·cursor 업그레이드 안내](https://github.com/nestarc/outbox/blob/v0.4.1/README.md#upgrading-to-040)를 확인하세요.

### 0.1/0.2에서 업그레이드하는 경우

Node 22/24로 전환하고 기존 poller를 모두 정지·drain한 뒤 현재 패키지의 `src/sql/upgrade-to-current.sql`을 적용합니다. 0.2 워커는 0.3 이상 워커와 동시에 실행하면 안 됩니다. runtime은 schema를 검사하고 renewable lease, claim token, 저장된 `next_attempt_at`으로 작업 소유권과 재시도를 관리합니다.

`forRootAsync()`의 `transport`·`tenantProvider`는 factory 밖에 등록합니다. 전역 이벤트는 `tenantScope: 'global'`로 명시하고, 테넌트 관리에는 인증된 ID로 `OutboxTenantAdminService.forTenant()`를 사용합니다. 관리 mutation은 boolean 대신 `outcome`을 반환합니다. `SENT`는 후속 job 완료나 FIFO를 보장하지 않습니다. [설치 및 마이그레이션](/packages/outbox/installation)을 확인하세요.

## 설치와 AI 참조 경로

PostgreSQL만 지원하며 PostgreSQL 16이 자동 검증 기준입니다. 더 낮은 최소 버전은 검증되지 않았습니다. NestJS 10/11/12에는 각각 Schedule 4/5/12를 사용하고 Prisma 5/6/7을 지원합니다. 새 DB에는 앱 시작 전에 번들 SQL을 적용합니다. Prisma 7 PostgreSQL adapter를 사용하면 wakeup을 꺼도 `@prisma/adapter-pg`와 `pg`가 필요합니다.

`@nestarc/jobs` 0.4.2의 Outbox peer 범위는 `^0.2.1 || ^0.3.0 || ^0.4.0`으로 0.5.0은 제외됩니다. 이 조합에서는 조건부 재시도를 사용할 수 없습니다. [Jobs bridge 예제](/packages/jobs/outbox-bridge)는 Outbox 0.4.1과 Jobs 0.4.2를 함께 설치하며, 공통 NestJS 지원 범위는 10/11입니다. API 전용 프로세스에는 `OutboxEmitter`만 등록하고, relay는 polling을 유지합니다. 종료 순서는 Outbox `stop()` → `app.close()` → Prisma 연결 종료입니다.

로컬 handler는 Nest provider로 등록하고, broker에는 partition key와 별도로 event ID와 metadata를 보존합니다. 패키지에 포함된 quick start는 전체 앱 코드와 DB 변경·중복 방지 receipt를 같은 트랜잭션에 기록하는 소비자 예제를 제공합니다.

[설치 및 종료 설정](/packages/outbox/installation) · [AI 에이전트 사용 안내](/packages/outbox/agent-guide) · [실행 가능한 quick start](https://github.com/nestarc/outbox/tree/v0.5.0/examples/quick-start) · [버전 고정 검증 예제](https://github.com/nestarc/outbox/tree/v0.5.0/test/packed-examples)
