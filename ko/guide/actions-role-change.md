---
title: "NestJS Actions 실습: 역할 변경 승인부터 응답 유실 후 복구까지"
description: "@nestarc/actions 0.2.0과 PostgreSQL로 회원 승격을 승인하고 워커의 응답이 끊긴 뒤 같은 actionId로 역할이 한 번만 변경됐는지 확인하세요."
pageClass: actions-guide
---

<script setup>
import RoleChangeLab from '../../.vitepress/theme/components/RoleChangeLab.vue'
</script>

# 회원의 역할이 바뀌었을까요? {#try-it}

담당자가 `member-1`의 관리자 승격을 승인했지만 워커가 응답하지 않습니다. [`@nestarc/actions`](/ko/packages/actions/) **0.2.0 · Preview**로 이 요청을 추적해 봅니다.

먼저 승인 권한을 유지하고, 다음에는 회수하거나 재발급해 보세요. [PostgreSQL 실습으로 이동](#run-the-test)

<RoleChangeLab />

## 1. 조회 권한 확인하기 {#first-read}

Git, Node.js 24.23.0, npm 11을 준비하세요. 첫 조회에는 DB, NestJS 앱, 모델 API 키가 필요 없습니다. [시작하기](/ko/getting-started#agent-actions)를 마쳤다면 기존 `actions` 디렉터리를 그대로 사용하세요.

```sh
git clone --depth 1 --branch v0.2.0 https://github.com/nestarc/actions.git
cd actions
npm ci --strict-peer-deps --ignore-scripts
npm run example
```

`{ reportId: 'report-1', status: 'ready' }`가 출력됩니다. [examples/read.cjs](https://github.com/nestarc/actions/blob/v0.2.0/examples/read.cjs)에서 `service.read`에 전달하는 ID만 `report-2`로 바꾸고 `npm run example`을 다시 실행하세요. 허용 범위를 벗어나 `FORBIDDEN`이 발생합니다. 확인한 뒤 ID를 `report-1`로 되돌리세요.

보고서 조회 권한으로는 회원의 역할을 바꿀 수 없습니다. 다음 실습에서는 `tenant-a`에서 역할 변경을 별도로 위임합니다.

## 2. PostgreSQL 실습 실행하기 {#run-the-test}

Docker를 시작하세요. 1단계에서 받은 **v0.2.0 소스 디렉터리** 안에 <a href="/examples/actions-role-change-0.2.0.cjs" download="role-change-lab.test.cjs">실습 파일을 내려받아</a> `test/postgres/role-change-lab.test.cjs`로 저장하세요. 아래 코드를 복사해도 됩니다. 이 파일은 해당 버전의 [테스트 환경 설정](https://github.com/nestarc/actions/blob/v0.2.0/test/postgres/fixture.cjs)과 [역할 변경 핸들러](https://github.com/nestarc/actions/blob/v0.2.0/examples/role-change.cjs)를 사용합니다.

::: details 실습 파일 전체 코드 보기 및 복사
<<< @/public/examples/actions-role-change-0.2.0.cjs{js}
:::

`actions` 디렉터리에서 다음 명령을 실행하세요. macOS와 Linux의 POSIX 셸 기준입니다. 이 명령에서만 `ACTIONS_TEST_DATABASE_URL`을 해제해 일회용 PostgreSQL 16 컨테이너를 사용합니다. 시나리오마다 별도 스키마에 마이그레이션 001과 003을 적용합니다. 테스트가 끝나면 컨테이너가 삭제됩니다.

```sh
node --check test/postgres/role-change-lab.test.cjs &&
  env -u ACTIONS_TEST_DATABASE_URL npm run test:postgres
```

PostgreSQL 테스트 전체를 실행합니다. 출력에서 `role-change lab`으로 시작하는 **세 가지 테스트**를 찾으세요. 보이지 않으면 파일 경로와 `.test.cjs` 확장자를 확인하세요. 시나리오마다 다른 UUID가 발급되므로 한 시나리오 안에서 같은 ID를 따라가세요.

## 3. 제안과 승인 직후 비교하기 {#review}

`role-change lab / unchanged`를 찾으세요. 서버가 이번 요청에 업무 키 `ticket-1`을 부여합니다. 에이전트는 변경을 제안하고 처리 상태를 조회할 수 있습니다. 테스트에서는 에이전트와 담당자에게 서로 다른 신원을 부여합니다.

```js
const { actionId } = await service.propose(actor, 'members.changeRole', 'ticket-1', {
  memberId: 'member-1', role: 'admin',
})
```

제안 직후 응답을 받지 못했다면 같은 요청자와 위임 정보, 업무 키, 입력으로 다시 제안하세요. 원래의 `actionId`가 반환됩니다. 승인 전에 실행을 시도하면 `APPROVAL_REQUIRED`가 발생합니다.

실제 앱에서는 담당자를 별도로 인증하세요. `service.review(reviewer, actionId)`로 대상 회원 `member-1`, 변경 전후 역할 `member → admin`, 승인 기한을 보여 줍니다. 담당자가 확인한 뒤에만 `service.decide(reviewer, actionId, 'approve')`를 호출하세요. 테스트는 제안과 승인 직후에 각각 회원 테이블을 조회합니다.

```text
pending role=member changes=0 outbox=0 executions=0
approved role=member changes=0 outbox=0 executions=0
```

## 4. 커밋 후 응답이 끊겼을 때 {#recover}

[별도 워커 프로세스](https://github.com/nestarc/actions/blob/v0.2.0/test/postgres/process.cjs)가 `service.execute(actor, actionId)`를 호출합니다. 위임 범위, 승인자의 현재 권한, 만료 시각과 회원 정보 버전을 다시 확인합니다. 핸들러는 전달받은 `tx`로 회원 역할을 변경하고 Outbox에 이벤트를 추가합니다. PostgreSQL이 두 변경과 실행 기록을 함께 커밋하면 워커는 결과를 보내기 전에 종료됩니다. 이 테스트의 종료 코드 **42**는 응답 유실을 재현하기 위해 지정한 값입니다.

원래 위임 정보와 같은 ID로 실행 기록을 조회하세요. 조회할 때도 `inspect` 권한이 필요합니다.

```js
const receipt = await service.get(actor, actionId)
if (receipt.state === 'executed') {
  console.log(receipt.result)
}
```

```text
worker exit=42
executed role=admin changes=1 outbox=1 executions=1
{"memberId":"member-1","role":"admin"}
executed role=admin changes=1 outbox=1 executions=1
```

첫 번째 `executed`는 조회 결과입니다. 테스트에서는 중복 처리 여부를 검증하려고 같은 ID로 `execute`를 한 번 더 호출합니다. 두 번째 `executed`에서도 **역할 변경 1건, 대기 중인 이벤트 1건, 실행 완료 기록 1건**이 유지됩니다. 제안과 승인 이력은 별도로 남습니다.

실제 앱에서 `executed`가 확인되면 **저장된 결과를 반환**하세요. `approved`는 승인이 기록된 상태로, 실행은 신뢰하는 워커가 맡습니다. `rejected`나 `revoked`이면 중단하세요. 상태를 조회할 수 없다면 [결과를 확인할 때까지 재시도를 보류](/ko/packages/actions/#recover-a-lost-response)하세요.

Outbox에 저장한 이벤트를 외부 서비스가 처리했는지는 [수신 측 기록](/ko/guide/retry-failed-outbox-events)으로 확인합니다.

## 5. 승인 후 담당자의 권한 바꾸기 {#failures}

나머지 두 테스트는 **승인이 끝난 뒤** 담당자의 권한을 변경합니다. 실행 결과와 역할 변경 횟수를 비교하세요.

| 시나리오 | 워커 실행 결과 | 역할 변경 |
|---|---|---|
| `unchanged` | 승인 당시 권한이 유효해 실행됩니다. 조회로 `executed`를 확인합니다. | 1건 |
| `withdrawn` | 승인 권한이 없어 `FORBIDDEN`으로 중단됩니다. | 0건 |
| `reissued` | 새 권한의 발급 ID가 승인 당시와 달라 `STALE_PLAN`으로 중단됩니다. | 0건 |

실행이 차단된 두 경우 모두 회원은 `member`이고 세 가지 집계는 모두 0입니다. 이 예제에서 기존 결정은 `approved`로 남습니다. 담당자의 권한을 회수하는 것과 `decide(..., 'revoke')`로 승인 자체를 철회하는 것은 서로 다른 작업입니다.

재발급 후 기존 승인을 차단하려면 선택 기능인 [`bindApproval`과 마이그레이션 003](/ko/packages/actions/#approval-binding)이 필요합니다. 권한이 없으면 중단하세요. `STALE_PLAN`이면 사용자의 의사를 다시 확인하고 새 업무 키로 제안해 승인을 받으세요.

## 다음 단계 {#next-steps}

- [에이전트·담당자·워커의 호출 경로를 분리](/ko/packages/actions/#approved-writes)하고 [위임받은 역할 변경의 감사 이력(영문)](/guide/audit-trail#delegated-role-changes)을 남겨 보세요.
- [회수했던 권한을 다시 부여한 사례](/ko/blog/nestjs-ai-agent-human-approval#run-the-test)에서 이전 승인이 차단되는 이유를 확인하세요.
- [멀티테넌트 SaaS API를 만들거나](/ko/getting-started#saas-api) [필요한 패키지만 선택](/ko/packages/)할 수 있습니다.
