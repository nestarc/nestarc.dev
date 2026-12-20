---
title: "NestJS에서 AI 에이전트가 제안한 변경은 언제 다시 승인해야 할까요?"
description: "AI 에이전트가 제안한 역할 변경을 승인한 뒤 담당자가 권한을 잃었다가 되찾았습니다. @nestarc/actions와 PostgreSQL로 이전 승인을 차단하고, 응답이 끊겼을 때는 실행 기록을 조회하는 방법을 알아봅니다."
date: 2026-12-20
reviewed: 2026-12-20
author: nestarc
featured: true
pageClass: actions-guide
versionScope: "@nestarc/actions 0.2.0, NestJS 11.2.8, Node.js 24.23.0, npm 11, PostgreSQL 16"
---

# NestJS에서 AI 에이전트가 제안한 변경은 언제 다시 승인해야 할까요?

오전 10시, 고객 지원용 AI 에이전트가 Acme의 일반 회원 한 명을 관리자로 승격하자고 제안합니다. 담당자 마야는 대상 회원과 새 역할을 확인하고 **승인**을 누릅니다. 10시 1분에 관리자가 마야를 승인자 그룹에서 제외했다가 1분 뒤에 다시 추가합니다.

10시 3분에 워커가 요청을 처리할 차례입니다. 마야에게는 지금 승인 권한이 있습니다. 회원의 역할은 그대로이고 요청도 아직 유효합니다. 워커가 승격을 진행해도 될까요?

그룹에서 제외되면 아직 실행하지 않은 요청에 대한 승인도 효력을 잃는 정책이라면 **다시 승인을 받아야 합니다.** 현재 권한만 확인하면 마야가 잠시 권한을 잃었던 사실을 놓칩니다. 워커는 마야가 승인 당시 보유했던 권한이 지금까지 유지됐는지 확인해야 합니다.

[브라우저에서 세 가지 결과를 비교](/ko/packages/actions/#approval-example)하거나 [PostgreSQL 테스트를 실행](#run-the-test)해 보세요.

## 에이전트에는 제안과 조회만 허용하기

NestJS 앱에서 에이전트가 쓸 수 있는 도구를 두 가지로 제한합니다. 하나는 역할 변경을 제안하고, 다른 하나는 처리 상태와 결과를 조회합니다. [담당자의 승인과 워커의 실행](/ko/packages/actions/#approved-writes)은 각각 별도로 인증한 경로에서 처리합니다. [NestJS 12의 AI·MCP 예제(영문)](https://github.com/nestarc/actions/blob/v0.2.0/examples/nest12/README.md)에서는 모의 모델로 이 구성을 확인할 수 있습니다.

모델이 전달하는 값은 회원 ID와 새 역할뿐입니다. 서버가 테넌트와 요청자, 에이전트의 신원과 위임 범위를 확인해 `actor`를 구성하고 요청에 업무 키 `businessKey`를 부여합니다.

```ts
const proposal = await actions.propose(actor, 'members.changeRole', businessKey, {
  memberId: 'member-1',
  role: 'admin',
})
```

회원의 역할은 아직 `member`입니다. 담당자에게 테넌트와 `proposal.actionId`로 조회한 변경 전후의 미리보기를 보여 주세요. 담당자가 직접 승인한 경우에만 서버가 `actions.decide(reviewer, actionId, 'approve')`를 호출합니다. 이때도 역할은 바뀌지 않습니다.

나중에 워커가 원래 위임 정보로 `actions.execute(actor, actionId)`를 호출합니다. 워커는 위임과 승인 권한, 만료 시각, 회원 정보의 버전을 다시 확인합니다. 검사를 통과하면 핸들러가 전달받은 `tx`로 회원의 역할을 변경하고, Actions가 같은 PostgreSQL 트랜잭션에 실행 기록을 저장합니다.

## 승인 당시의 권한 발급 ID 확인하기

승인 권한을 부여할 때마다 고유한 `issuanceId`를 발급합니다. 마야가 승인할 때의 발급 ID는 `p1`, 그룹에 다시 들어왔을 때의 발급 ID는 `p2`입니다. 사용자 ID와 권한 이름은 그대로입니다.

[`@nestarc/actions`](/ko/packages/actions/) 0.2.0에서는 앱의 권한 검사 정책에 `bindApproval`을 추가할 수 있습니다. 먼저 현재 권한을 검사하고 필요한 권한이 하나라도 없으면 `false`를 반환합니다. 권한 검사에 사용한 행은 커밋할 때까지 잠가 두고, 서버가 잠근 승인자 권한 행에서 발급 ID를 읽습니다.

```ts
import { bindApproval } from '@nestarc/actions/postgres'

// authorize(check, tx)에서 현재 권한을 확인한 뒤 실행합니다.
if (check.phase === 'approve' || check.phase === 'execute') {
  await bindApproval(check, tx, { issuanceId: lockedReviewer.issuanceId })
}
```

승인 시에는 승인 결정과 발급 ID를 같은 트랜잭션에 저장합니다. 실행 시에는 저장된 ID를 현재 권한의 발급 ID와 대조합니다. 다른 조건이 모두 같다면 [역할 변경 예제(영문)](https://github.com/nestarc/actions/blob/v0.2.0/examples/role-change.cjs)의 결과는 다음과 같습니다.

| 워커가 확인한 마야의 승인 권한 | 결과 | 회원 역할 |
|---|---|---|
| 기존 권한 `p1` 유지 | `executed` | `admin` |
| 권한 회수 | `FORBIDDEN` | `member` |
| 새 권한 `p2` 부여 | `STALE_PLAN` | `member` |

그룹을 통해 권한을 부여한다면 마야의 실제 승인 권한이 사라졌다가 다시 생길 때마다 새 ID를 발급하세요. 그룹 자체의 고정 ID를 쓰면 마야가 그룹에서 제외됐던 사실을 구분할 수 없습니다.

## PostgreSQL 테스트 실행하기 {#run-the-test}

Git, Node.js 24.23.0, npm 11과 Docker를 준비하세요. `ACTIONS_TEST_DATABASE_URL`을 설정하지 않으면 테스트가 일회용 PostgreSQL 16 컨테이너를 시작합니다. [DB 없이 첫 조회](/ko/packages/actions/#first-read)를 이미 실행했다면 같은 디렉터리에서 마지막 명령만 실행하세요.

```sh
git clone --depth 1 --branch v0.2.0 https://github.com/nestarc/actions.git
cd actions
npm ci --strict-peer-deps --ignore-scripts
npm run test:postgres
```

출력에서 `rechecks reissued human permission even when all original columns are supplied after approval`을 찾으세요. [테스트 코드(영문)](https://github.com/nestarc/actions/blob/v0.2.0/test/postgres/roles.test.cjs)는 승인자의 권한 행을 삭제한 뒤 모든 열에 원래 값을 넣어 다시 삽입합니다. 이때 예제의 데이터베이스 트리거가 새 발급 ID를 부여합니다.

테스트는 워커가 `STALE_PLAN`으로 실행을 중단했는지, 역할 변경과 Outbox 이벤트, 실행 기록이 모두 0건인지 확인합니다.

## 재승인과 실행 결과 조회 구분하기

**승인 권한을 새로 부여한 경우**에는 마야가 이전에 승인한 요청을 그대로 실행할 수 없습니다. 사용자가 여전히 회원 승격을 원하는지 확인한 뒤 새 업무 키로 다시 제안하고 승인을 받으세요.

**워커가 실행 결과를 보내다가 연결이 끊긴 경우**에는 원래 요청자와 위임 정보로 `actions.get(actor, actionId)`를 호출해 [실행 기록을 조회](/ko/packages/actions/#recover-a-lost-response)하세요. 조회 권한인 `inspect`도 확인해야 합니다. 상태가 `executed`이면 마야에게 다시 승인을 요청할 필요 없이 저장된 결과를 반환합니다. [역할 변경 실습](/ko/guide/actions-role-change)에서 PostgreSQL에 승격 기록이 한 건만 남는지 확인해 보세요.

기존 0.1.0 정책과 원장을 그대로 쓰는 앱에서는 추가 마이그레이션 없이 업그레이드할 수 있습니다. [권한 발급 ID 검사](/ko/packages/actions/#approval-binding)를 도입한다면 001에 이어 `003-approval-bindings.sql`을 적용하고 승인과 실행을 처리하는 모든 코드에 새 정책을 적용하세요. 실행을 기다리는 요청에 발급 ID가 없다면 기존 승인을 철회하고 다시 제안해야 합니다. [전환 절차와 SQL(영문)](/packages/actions/approval#approval-binding)
