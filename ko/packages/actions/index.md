---
title: "NestJS에서 AI 에이전트 작업 승인하기"
pageClass: actions-guide
description: "NestJS에서 AI 에이전트가 제안한 역할 변경을 사람이 승인하고, 승인 권한을 회수했다가 다시 부여했을 때 이전 승인을 차단하는 방법을 Actions 0.2.0 예제로 확인하세요."
---

<script setup>
import ApprovalExample from '../../../.vitepress/theme/components/ApprovalExample.vue'
import PackageVersion from '../../../.vitepress/theme/components/PackageVersion.vue'
</script>

# NestJS에서 AI 에이전트 작업 승인하기

`@nestarc/actions`로 회원에게 관리자 권한을 부여해 봅니다. 에이전트가 제안하고 담당자가 승인하면 워커가 권한과 대상을 다시 확인한 뒤 실행합니다. 응답이 끊겨도 `actionId`로 결과를 조회할 수 있습니다.

**Preview** · <PackageVersion slug="actions" /> · [npm](https://www.npmjs.com/package/@nestarc/actions/v/0.2.0) · [GitHub](https://github.com/nestarc/actions/tree/v0.2.0) · [English](/packages/actions/)

**[DB 없이 첫 조회 실행하기](#first-read)** · [역할 변경 실습](/ko/guide/actions-role-change) · [승인 설정하기](#approved-writes)

```sh
npm install --strict-peer-deps --save-exact @nestarc/actions@0.2.0
```

## 승인 후 권한이 바뀐다면? {#approval-example}

승인 당시 권한의 발급 ID는 `p1`입니다. 0.2.0의 선택 기능인 `bindApproval`을 켜고 다른 조건은 그대로 둔 채, 승인 권한에 따라 실행 결과가 어떻게 달라지는지 비교해 보세요.

<ApprovalExample />

[다시 승인이 필요한 사례](/ko/blog/nestjs-ai-agent-human-approval)와 [승인 권한 발급 ID를 비교하는 방법](#approval-binding)을 확인하세요. 기존 0.1.0 정책을 유지한다면 추가 마이그레이션 없이 업그레이드할 수 있습니다.

## DB 없이 첫 조회 실행하기 {#first-read}

Git, Node.js 24.23.0, npm 11로 [배포 태그의 예제](https://github.com/nestarc/actions/blob/v0.2.0/examples/read.cjs)를 실행합니다. NestJS 앱을 새로 만들거나 모델 API 키를 준비할 필요가 없습니다.

```sh
git clone --depth 1 --branch v0.2.0 https://github.com/nestarc/actions.git
cd actions
npm ci --strict-peer-deps --ignore-scripts
npm run example
```

`{ reportId: 'report-1', status: 'ready' }`가 출력됩니다. `examples/read.cjs`의 `service.read` 호출에서만 ID를 `report-2`로 바꿔 다시 실행하세요. 첫 번째 보고서에만 접근을 허용했으므로 `FORBIDDEN`이 표시됩니다.

### 기존 NestJS 앱에 설치하기

앱 디렉터리에서 위의 `npm install` 명령을 실행하세요. Node.js `^22.23.4` 또는 `^24.22.1`, 같은 메이저 버전의 NestJS common과 core `^11.2.8` 또는 `^12.0.1`, `reflect-metadata` `^0.2.2`와 `rxjs` `^7.8.2`가 필요합니다. [TypeScript 전체 예제](/packages/actions/installation#allow-one-report)

1. `@Action`에 `mode: 'read'`와 권한 이름을 지정하고 `parse`에서 허용한 필드만 받습니다.
2. `ActionsModule.register`에 핸들러와 `authorize`를 등록합니다. 서버에서 인증된 테넌트·사용자·에이전트와 현재 위임 기록으로 `actor`를 구성합니다.
3. `actions.read(actor, 'reports.get', { reportId: 'report-1' })`을 호출하면 상태가 `ready`로 표시됩니다. 예제의 호출부만 `report-2`로 바꾸면 `FORBIDDEN`이 반환되는지 확인하세요.

## 사람의 승인이 필요한 쓰기 {#approved-writes}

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

기본 유효 시간은 5분입니다. `authorize`는 사용자와 에이전트 모두에게 해당 대상의 권한이 있는지 확인하고, 위임이나 정책이 바뀌면 새 버전을 반환해야 합니다. 검토자 신원과 승인 결정은 모델이 지정할 수 없습니다. [NestJS 12의 AI·MCP 도구 예제](https://github.com/nestarc/actions/blob/v0.2.0/examples/nest12/README.md)는 제안과 상태 조회만 도구로 제공합니다.

## 권한 재발급 후 이전 승인 차단하기 {#approval-binding}

`bindApproval`은 승인 시점에 **승인자의 권한 발급 ID**를 저장하고 실행 시점에 대조합니다. 권한을 회수했다가 같은 사람에게 다시 부여해도 새 `issuanceId`를 발급해야 합니다. [회원 역할 변경 예제](https://github.com/nestarc/actions/blob/v0.2.0/examples/role-change.cjs)와 [Prisma 예제](https://github.com/nestarc/actions/blob/v0.2.0/examples/prisma/README.md)에서 이 방식을 사용합니다.

1. 운영 중이라면 승인과 실행을 중단하고 기존 워커의 트랜잭션이 끝날 때까지 기다립니다. 작업 원장과 위임 기록, 권한 변경 이력, 기존 승인 정보를 함께 백업합니다.
2. 마이그레이션 소유자가 001 적용 후 [003-approval-bindings.sql](https://github.com/nestarc/actions/blob/v0.2.0/sql/003-approval-bindings.sql)을 실행합니다. `nestarc_approval_bindings` 테이블에 대해 앱 실행 계정에는 `SELECT, INSERT`만 허용합니다.
3. 모든 워커의 `authorize(check, tx)`에서 현재 위임과 승인 권한을 검사합니다. 권한이 없으면 `false`를 반환합니다. 권한이 있으면 커밋까지 해당 행을 잠그고, 그 행에서 발급 ID를 읽어 다음 검사를 추가합니다.

```ts
import { bindApproval } from '@nestarc/actions/postgres'

// authorize 내부에서 현재 권한을 확인한 뒤 실행합니다.
if (check.phase === 'approve' || check.phase === 'execute') {
  await bindApproval(check, tx, { issuanceId: lockedReviewer.issuanceId })
}
```

회원 ID를 재사용한다면 회원을 새로 만들 때마다 고유한 `generationId`를 발급하세요. **제안할 때부터** 위임과 미리보기 버전에 이 값을 포함하세요. 승인과 실행 때도 잠근 회원 행에서 읽은 `generationId`를 `issuanceId`와 함께 전달합니다.

승인 기록에 발급 ID가 없거나 현재 ID와 다르면 `STALE_PLAN`이 발생합니다. 기존 승인을 철회하고 새 업무 키로 다시 제안해 승인을 받으세요. 현재 권한으로 과거 기록을 채우지 마세요. 이미 실행한 작업은 결과를 보존합니다. 이전 버전으로 되돌릴 때도 테이블을 유지하고 모든 워커에서 검사가 가능할 때까지 쓰기를 중단합니다. [전환 절차와 SQL](/packages/actions/approval#approval-binding)

Docker가 있다면 첫 조회를 실행한 디렉터리에서 `npm run test:postgres`를 실행하세요. 별도의 DB 환경 변수를 지정하지 않으면 일회용 PostgreSQL 16 컨테이너로 [권한 회수와 재발급을 검증](https://github.com/nestarc/actions/blob/v0.2.0/test/postgres/roles.test.cjs)합니다.

## 응답이 끊겼을 때 {#recover-a-lost-response}

- 제안 직후 ID를 받지 못했다면 같은 주체, 작업 이름, 업무 키와 입력으로 `propose`를 다시 호출합니다. 만료돼도 업무 키는 남습니다.
- 실행 결과를 모르면 `get`으로 기존 ID를 조회합니다. `executed`이면 저장된 `result`를 사용합니다. `rejected`나 `revoked`이면 중단합니다.
- `expired`이거나 `STALE_PLAN` 오류가 나면 사용자의 의사를 다시 확인하고 새 업무 키로 제안해 승인을 받습니다.
- 외부 서비스가 실제로 처리했는지는 수신 측 기록으로 확인합니다. 발송 측의 `SENT`만으로는 수신 성공을 판단할 수 없습니다.

## 다른 패키지와 함께 사용하기

새로 [Tenancy 0.17.0](/ko/packages/tenancy/)을 도입하면 워커에 `TenancyContext`와 `TenancyService`를 함께 주입할 수 있습니다. 워커가 이미 Prisma 트랜잭션을 열었다면 [`tenancyTransactionCallback()`으로 테넌트를 설정](/ko/packages/tenancy/#upgrade-to-0-17-0)하고 전달받은 `tx`로 업무 쿼리를 실행하세요.

[Idempotency 1.2.0](/ko/packages/idempotency/)의 PostgreSQL 저장소를 쓰면 HTTP 핸들러가 같은 세션에서 진행 중인 `ActionTransaction`에 [`withLeaseInTransaction()`으로 참여](/ko/packages/idempotency/#upgrade-to-1-2-0)할 수 있습니다. 트랜잭션을 연 쪽에서 커밋을 확인한 뒤 응답하세요. HTTP 키가 달라져도 같은 변경 요청에는 같은 `businessKey`를 사용합니다.

[공개 배포판 조합 테스트](https://github.com/nestarc/actions/blob/v0.2.0/test/consumers/README.md#verify-published-packages)는 NestJS 11과 12에서 다음 네 버전을 확인합니다. 필요한 기능만 골라서 연동할 수 있습니다.

- [Tenancy 0.16.7](/ko/packages/tenancy/)로 요청과 워커에서 테넌트를 확인하고 업무 테이블에도 격리를 적용합니다.
- [Idempotency 1.1.0](/ko/packages/idempotency/)로 HTTP 중복 요청을 처리합니다. 캐시가 사라져도 업무 키를 유지하고 응답을 재사용하기 전에 현재 권한을 검사합니다.
- [Audit Log 0.9.1](/ko/packages/audit-log/)로 실제 변경과 책임 주체를 같은 트랜잭션에서 기록합니다.
- [Outbox 0.5.0](/ko/packages/outbox/)에서 실패 추적 SQL을 적용하면 검토한 실패 건에 한해 조건부 재시도가 가능합니다. 수신 측 롤백과 중복 방지 여부를 확인하고, 실패가 바뀌었거나 확인할 수 없으면 중단합니다.

## ActionsService와 주요 API {#api-reference}

아래 링크에서 각 API의 타입과 메서드를 영문으로 확인할 수 있습니다.

| 목적 | API |
|---|---|
| 핸들러와 권한 검사 함수 등록 | [`ActionsModule`](/api/actions/#api-actionsmodule) |
| 조회, 변경 제안, 승인, 실행과 결과 확인 | [`ActionsService`](/api/actions/#api-actionsservice) |
| 변경 내용과 실행 기록을 같은 트랜잭션에 저장 | [`PostgresActionStore`](/api/actions/postgres#api-postgresactionstore) |
| 승인자의 권한 발급 ID 대조 | [`bindApproval`](/api/actions/postgres#api-bindapproval) |

[승인과 복구 예제](/packages/actions/approval) · [전체 API](/api/actions/modules) · [PostgreSQL 어댑터](/api/actions/postgres)
