---
title: "NestJS 아웃박스에서 실패한 이벤트 한 건만 재시도하는 방법"
description: "응답 시간이 초과된 이벤트가 실제로 처리됐는지 확인하고 @nestarc/outbox의 테넌트별 관리 API로 FAILED 이벤트 한 건을 재시도한 뒤 결과를 검증합니다."
---

# NestJS 아웃박스에서 실패한 이벤트 한 건만 재시도하는 방법

보고서 서비스에 `report.updated` 이벤트를 전달하던 중 응답 시간이 초과됐습니다. 워커가 자동 재시도를 모두 소진했고 PostgreSQL 아웃박스에는 `FAILED`가 남았습니다. 보고서도 갱신되지 않았을까요? 수신 서비스가 변경을 커밋한 직후 연결이 끊겼을 수 있습니다.

이 가이드는 [@nestarc/outbox 0.4.1](/ko/packages/outbox/)에 포함된 관리 API를 사용합니다. 접근 권한이 있는 테넌트와 원본 이벤트 ID를 확인하고 수신 서비스의 처리 기록을 준비하세요.

## 1. 테넌트를 지정해 이벤트 조회하기

NestJS 애플리케이션에서 운영자를 인증하고 테넌트 접근 권한을 검사합니다. 권한 검사로 확정한 테넌트 ID를 사용하고 이벤트 ID가 UUID 형식인지 검증하세요. 레코드는 서버에서 조회하고 원본 본문, 헤더, 가공하지 않은 오류 메시지는 장애 기록에 복사하지 마세요.

```typescript
import { OutboxTenantAdminService } from '@nestarc/outbox';

const scope = app.get(OutboxTenantAdminService).forTenant(authorizedTenantId);
const event = await scope.getById(eventId);

if (event?.status !== 'FAILED' || event.eventType !== 'report.updated') {
  throw new Error('선택한 이벤트를 다시 확인하세요.');
}
```

조회 결과가 없으면 다른 테넌트의 이벤트일 수 있으므로 중단합니다. 상태가 `PENDING` 또는 `PROCESSING`이면 [워커 동작과 재시도 일정](/packages/outbox/retry-backoff)을 먼저 확인하세요.

## 2. 수신 서비스에서 처리 여부 확인하기

테넌트와 이벤트 ID로 수신 기록을 조회합니다. 수신 서비스가 처리 기록과 보고서 변경을 같은 트랜잭션에서 커밋해야 그 기록으로 갱신 여부를 판단할 수 있습니다. [트랜잭션 인박스](/packages/inbox/)에 구현 예시가 있습니다.

| 확인 결과 | 다음 조치 |
| --- | --- |
| 수신 서비스가 보고서 변경을 커밋함 | 재전송을 보류하고 서비스 담당자와 함께 실제 처리 결과와 실패 기록이 다른 이유를 확인합니다. |
| 이전 작업이 롤백됨 | 시간 초과 원인을 해소하고 수신 서비스가 같은 이벤트 ID의 중복 실행을 막는지 확인합니다. |
| 기록이 없거나 서로 일치하지 않음 | 재시도를 보류하고 수신 서비스 담당자에게 보고서 버전과 처리 기록 확인을 요청합니다. |

보고서를 여러 번 수정했다면 이후 버전이 먼저 도착했는지도 확인하세요. 서로 다른 이벤트 ID로 전달된 과거 버전이 최신 보고서를 덮어쓰지 않도록 수신 서비스에서 버전을 검사해야 합니다.

## 3. 원본 이벤트 한 건만 재시도하기

롤백과 보고서 버전을 확인하고 장애 원인을 해소했다면 애플리케이션에서 재시도 권한을 검사합니다. 작업자와 사유를 기록한 후 같은 테넌트 범위에서 원본 이벤트 ID로 한 번만 요청하세요.

```typescript
const result = await scope.retry(eventId);
const current = await scope.getById(eventId);
```

| `result.outcome` | 확인할 내용 |
| --- | --- |
| `applied` | 레코드가 `PENDING`으로 바뀌고 즉시 실행 대상이 됐습니다. `current`를 조회할 때는 워커가 이미 다음 단계로 처리했을 수 있습니다. |
| `not_found` | 선택한 테넌트와 이벤트 ID를 다시 확인합니다. |
| `conflict` 또는 `lost_claim` | 최신 상태와 다른 작업자의 처리 내역을 확인한 뒤 다음 조치를 결정합니다. |

재시도 시 누적 횟수인 `retryCount`는 유지되고 `lastError`는 지워집니다. 요청 응답이 오지 않으면 추가 요청을 보내기 전에 이벤트와 수신 기록을 대조하세요.

## 4. 실제 보고서가 갱신됐는지 검증하기

`SENT`는 설정한 발행자 또는 로컬 핸들러가 작업을 마쳤다는 뜻입니다. 브로커를 쓴다면 이벤트 ID로 소비자의 처리 기록을 추적하고 기대한 보고서 버전이 반영됐는지 확인하세요. 다시 `FAILED`가 되면 다음 재시도 전에 최신 오류를 조사합니다.

자체 서버에서 운영 화면을 쓰려는 팀은 [Outbox Console의 테넌트 선택과 재처리 절차](/ko/products/outbox-console/?src=guide)를 살펴보세요. 요청자와 사유를 이력에서 확인할 수 있습니다. 결과가 미확정이면 같은 계정과 테넌트로 **확인 필요** 메뉴에서 원래 요청 ID를 조회하세요.
