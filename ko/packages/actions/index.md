---
title: "NestJS에서 에이전트 작업을 제안하고 승인하기"
description: "Actions로 사용자를 대신하는 에이전트의 권한을 확인하고, 사람이 검토한 변경만 PostgreSQL에 반영한 뒤 응답이 끊겨도 실행 결과를 조회합니다."
---

# 에이전트의 작업 제안과 승인

고객 지원 에이전트가 특정 회원을 관리자로 변경하려면 어느 고객사의 누구에게 어떤 권한을 부여하는지 검토할 수 있어야 합니다. `@nestarc/actions`는 변경 제안에 `actionId`를 부여합니다. 담당자가 검토하고 승인하면 워커가 위임 권한과 변경 대상을 다시 확인한 뒤 실행 결과를 기록합니다.

**Preview · 0.1.0-alpha.0** · [npm 패키지](https://www.npmjs.com/package/@nestarc/actions/v/0.1.0-alpha.0) · [버전별 소스](https://github.com/nestarc/actions/tree/v0.1.0-alpha.0) · [영문 가이드](/packages/actions/)

## 조회부터 시작하기

알파 버전은 API가 바뀔 수 있어 버전을 고정합니다. Node.js `^22.23.4` 또는 `^24.22.1`, NestJS `^11.2.8` 또는 `^12.0.1`, `reflect-metadata` `^0.2.2`와 `rxjs` `^7.8.2`가 필요합니다.

```sh
npm install --strict-peer-deps --save-exact @nestarc/actions@0.1.0-alpha.0
```

[실행 가능한 조회 예제](/packages/actions/installation)에서는 모델 키나 데이터베이스 없이 보고서 한 건에만 접근을 허용합니다.

1. `@Action`에 `mode: 'read'`와 권한 이름을 지정하고 `parse`에서 허용한 필드만 받습니다.
2. `ActionsModule.register`에 핸들러와 `authorize`를 등록합니다. 서버에서 인증된 테넌트·사용자·에이전트와 현재 위임 기록으로 `actor`를 구성합니다.
3. `actions.read(actor, 'reports.get', { reportId: 'report-1' })`을 호출하면 상태가 `ready`로 표시됩니다. 예제의 호출부만 `report-2`로 바꾸면 `FORBIDDEN`이 반환되는지 확인하세요.

## 사람의 승인이 필요한 쓰기

호스트 앱에 `pg`를 설치하고 아래 경로의 SQL을 마이그레이션 소유자 권한으로 한 번 적용합니다. 앱이 제공한 풀로 `new PostgresActionStore(pool)`을 생성해 모듈의 `store`로 등록합니다. [스키마와 실행 계정 권한](/packages/actions/approval#prepare-postgresql)

```sh
npm install pg
node -p "require.resolve('@nestarc/actions/sql/001-actions.sql')"
```

회원 역할 변경 요청에서 서버가 발급한 업무 키 `ticket-1`은 동일한 요청을 다시 보낼 때도 유지합니다. 모델 입력은 회원 ID와 변경할 역할로 제한합니다.

```ts
const proposal = await actions.propose(actor, 'members.changeRole', 'ticket-1', {
  memberId: 'member-1',
  role: 'admin',
})
```

| 호출 주체 | 절차 |
|---|---|
| 에이전트용 API | `propose`는 `preview`가 만든 변경 전후 요약과 대상 버전을 바탕으로 제안을 저장합니다. 이 단계에서 회원 역할은 그대로입니다. |
| 별도로 인증한 검토자 | `review(reviewer, actionId)`로 대상을 확인합니다. 승인 버튼을 누른 경우에만 서버가 `decide(reviewer, actionId, 'approve')`를 호출합니다. 거절은 `reject`, 실행 전 철회는 `revoke`입니다. |
| 신뢰하는 워커 | `execute(actor, actionId)`가 원래 위임 권한, 승인자 권한, 만료 시각과 변경 계획을 다시 확인합니다. 제공된 `tx`에서 회원 역할 변경과 실행 기록을 함께 커밋합니다. |
| 원래 요청자 | `get(actor, actionId)`로 현재 상태와 결과를 조회합니다. 조회 권한인 `inspect`도 매번 확인합니다. |

기본 유효 시간은 5분입니다. `authorize`는 사용자와 에이전트 모두에게 해당 대상의 권한이 있는지 확인하고, 위임이나 정책이 바뀌면 새 버전을 반환해야 합니다. 검토자 신원과 승인 결정은 모델이 지정할 수 없습니다. [NestJS 12의 AI·MCP 도구 예제](https://github.com/nestarc/actions/blob/v0.1.0-alpha.0/examples/nest12/README.md)는 제안과 상태 조회만 도구로 제공합니다.

## 응답이 끊겼을 때 {#recover-a-lost-response}

- 제안 직후 ID를 받지 못했다면 같은 주체, 작업 이름, 업무 키와 입력으로 `propose`를 다시 호출합니다. 만료돼도 업무 키는 남습니다.
- 실행 결과를 모르면 `get`으로 기존 ID를 조회합니다. `executed`이면 저장된 `result`를 사용합니다. `rejected`나 `revoked`이면 중단합니다.
- `expired`이거나 `STALE_PLAN` 오류가 나면 사용자의 의사를 다시 확인하고 새 업무 키로 제안해 승인을 받습니다.
- 외부 서비스가 실제로 처리했는지는 수신 측 기록으로 확인합니다. 발송 측의 `SENT`만으로는 수신 성공을 판단할 수 없습니다.

## 다른 패키지와 함께 사용하기

[공개 배포판 조합 테스트](https://github.com/nestarc/actions/blob/v0.1.0-alpha.0/test/consumers/README.md#verify-published-packages)는 NestJS 11과 12에서 다음 네 버전을 확인합니다. 필요한 기능만 골라서 연동할 수 있습니다.

- [Tenancy 0.16.7](/ko/packages/tenancy/)로 요청과 워커에서 테넌트를 확인하고 업무 테이블에도 격리를 적용합니다.
- [Idempotency 1.1.0](/ko/packages/idempotency/)로 HTTP 중복 요청을 처리합니다. 캐시가 사라져도 업무 키를 유지하고 응답을 재사용하기 전에 현재 권한을 검사합니다.
- [Audit Log 0.9.1](/ko/packages/audit-log/)로 실제 변경과 책임 주체를 같은 트랜잭션에서 기록합니다.
- [Outbox 0.5.0](/ko/packages/outbox/)에서 실패 추적 SQL을 적용하면 검토한 실패 건에 한해 조건부 재시도가 가능합니다. 수신 측 롤백과 중복 방지 여부를 확인하고, 실패가 바뀌었거나 확인할 수 없으면 중단합니다.

[승인과 복구 예제](/packages/actions/approval) · [전체 API](/api/actions/modules) · [PostgreSQL 어댑터](/api/actions/postgres)
