---
title: "Nestarc Actions와 NestJS SaaS 패키지에 관한 자주 묻는 질문"
pageClass: actions-guide
description: "@nestarc/actions가 필요한 경우와 사람의 승인, 권한 변경, 응답 유실에 대처하는 방법을 알아보고 SaaS 패키지별 NestJS와 Prisma 호환성을 확인하세요."
---

# Nestarc 자주 묻는 질문

[승인과 실행 결과 확인](#nestarc-actions) · [패키지 호환성](#general) · [SaaS 시작하기](/ko/getting-started#saas-api)

## Actions를 도입하기 전에 {#choosing-actions}

### `@nestarc/actions`는 언제 필요한가요?

AI 에이전트가 제안한 변경을 사람이 검토하고 승인해야 할 때 [Actions](/ko/packages/actions/)를 사용하세요. 예를 들어 담당자가 회원을 관리자로 승격하는 요청을 승인한 뒤, 실행 전에 회원의 역할이 바뀔 수 있습니다. 워커는 승인된 계획과 현재 상태가 다르면 실행을 중단합니다. 변경된 내용으로 다시 제안해 승인을 받으세요.

테넌트 격리, 중복 요청 처리, 이벤트 전달만 필요하다면 [SaaS 패키지](/ko/packages/)를 골라서 쓰세요. 각 패키지는 Actions 없이도 사용할 수 있습니다.

### 기존 에이전트 프레임워크나 MCP 서버를 계속 쓸 수 있나요?

네. [NestJS 12 예제(영문)](https://github.com/nestarc/actions/blob/v0.2.0/examples/nest12/README.md)에서는 에이전트가 변경을 제안하고 상태를 조회할 수 있습니다. 모델은 회원 ID와 새 역할처럼 허용된 값만 전달하고, NestJS 백엔드가 권한 확인과 승인, 실행을 담당합니다.

### 애플리케이션에서 직접 구현할 부분은 무엇인가요?

서버에서 사용자와 에이전트, 검토자의 신원과 테넌트 소속을 확인하고 변경 요청마다 고유한 업무 키를 발급하세요. `authorize`에서 해당 대상에 대한 현재 위임과 권한을 검사하고, `preview`에 대상의 버전을 포함합니다. 실행할 때는 전달받은 트랜잭션에서 행 잠금이나 조건부 업데이트로 동시 변경을 막으세요. [핸들러와 정책 예제(영문)](/packages/actions/approval#bind-the-handler-and-policy)

### Preview 버전을 운영 환경에 도입해도 되나요?

Actions 0.2.0은 **Preview**로 배포됐으며 API와 운영 조건이 바뀔 수 있습니다. 먼저 [PostgreSQL 테스트](/ko/blog/nestjs-ai-agent-human-approval#run-the-test)로 권한을 다시 부여했을 때 선택 기능인 `bindApproval`이 이전 승인을 차단하는지 확인하세요. 도입 전에는 [검증 절차(영문)](/packages/actions/approval#verify-the-workflow)를 참고해 실제 앱의 정책과 데이터베이스 설정으로 권한 회수, 승인 후 대상 변경, 동시 실행, 응답 유실을 테스트하세요.

## 승인과 실행 결과 확인 {#nestarc-actions}

### 에이전트가 자신의 제안을 승인할 수 있나요?

[역할 변경 예제](/ko/packages/actions/#approved-writes)에서는 검토자를 별도로 인증하고 자기 승인을 거부합니다. 승인과 실행 기능은 에이전트에 노출하지 마세요. 신뢰하는 워커가 실행 직전에 위임 권한과 정책, 승인자의 권한, 변경 계획을 다시 확인합니다.

### 승인자의 권한을 회수했다가 다시 부여하면 이전 승인도 유효한가요?

권한을 회수한 상태에서는 `FORBIDDEN`으로 실행이 차단됩니다. [승인 권한 발급 ID 검사](/ko/packages/actions/#approval-binding)를 사용한다면 권한을 다시 부여할 때 새 `issuanceId`를 발급하세요. 이전 승인으로 실행하면 `STALE_PLAN`이 발생합니다. 사용자의 의사를 다시 확인하고 새 업무 키로 제안해 승인을 받으세요.

### Actions를 업그레이드하려면 003 마이그레이션이 필요한가요?

0.1.0 정책을 그대로 사용한다면 001만으로 충분합니다. 0.2.0의 역할 변경 예제처럼 `bindApproval`을 사용한다면 001에 이어 `003-approval-bindings.sql`을 적용하고 승인과 실행 양쪽에서 발급 ID를 검사하세요.

### 모델 API 키나 데이터베이스가 필요한가요?

[첫 조회 예제](/ko/packages/actions/#first-read)는 둘 다 없이 실행할 수 있습니다. 제안과 승인, 실행 결과를 저장하려면 앱에서 PostgreSQL 연결 풀을 제공하고 `001-actions.sql`을 적용하세요. Prisma는 선택 사항입니다.

### 실행 기록으로 어디까지 확인할 수 있나요?

핸들러가 전달받은 `tx`로 회원 역할을 변경하면 변경 사항과 실행 기록이 하나의 PostgreSQL 트랜잭션에서 커밋됩니다. 이메일이나 웹훅이 실제로 전달됐는지는 수신 측 기록으로 확인하세요. DB 트랜잭션을 롤백해도 이미 실행된 외부 호출은 취소되지 않습니다.

### 응답이 끊기면 같은 요청을 보내도 되나요?

- **제안 직후**에는 테넌트와 요청 주체, 작업 이름, 업무 키, 입력을 유지한 채 `propose`를 다시 호출합니다.
- **실행 결과가 불확실할 때**는 `get(actor, actionId)`로 [기존 상태를 조회](/ko/packages/actions/#recover-a-lost-response)합니다. `executed`이면 저장된 결과를 사용하고 `rejected`나 `revoked`이면 중단합니다. `expired`이면 사용자의 의사를 확인하고 새 업무 키로 다시 제안해 승인받으세요.
- **HTTP 재시도**에는 [Idempotency](/ko/packages/idempotency/)로 저장된 응답을 재사용할 수 있습니다. 응답을 돌려주기 전에 현재 권한을 확인하고, HTTP 키가 바뀌어도 같은 변경 요청에는 기존 업무 키를 유지하세요.

### 검토자가 승인한 실패 건만 다시 시도하려면 어떻게 하나요?

[Outbox 0.5.0](/ko/packages/outbox/)의 실패 추적을 켜고 테넌트별 `getFailure()` 결과를 서버에 보관하세요. 수신 측의 롤백과 중복 방지 여부를 확인한 뒤 실행 기록을 남기는 트랜잭션에서 검토한 `failureToken`으로 `retryIfUnchanged()`를 호출합니다. 토큰이 없거나 충돌이 발생하면 중단하세요. [실패 건별 재시도 절차](/ko/guide/retry-failed-outbox-events#approved-retry)

## SaaS 패키지와 호환성 {#general}

### 어떤 NestJS와 Prisma 버전을 지원하나요? {#which-nestjs-versions-are-supported}

| 패키지 | NestJS | Prisma |
| --- | --- | --- |
| [Actions](/ko/packages/actions/) 0.2.0 | `^11.2.8` 또는 `^12.0.1` | 선택 사항 |
| [Tenancy](/ko/packages/tenancy/) 0.18.0 | 10, 11 또는 `^12.0.1` | 6, 7 |
| [Pagination](/ko/packages/pagination/) 0.4.0 | 10, 11 또는 `^12.0.1` | 5, 6, 7 |
| [Idempotency](/ko/packages/idempotency/) 1.2.0 | 10, 11 또는 `^12.7.2` | 필요 없음 |
| [Audit Log](/ko/packages/audit-log/) 0.9.1 | 10, 11 또는 `^12.0.1` | 5, 6, 7 |
| [Inbox](/ko/packages/inbox/) 0.2.2 | `^11.2.8` | `^7.10.1` |

Inbox는 Tenancy 없이도 동작합니다. [Inbox 0.2.2와 함께 설치](/ko/packages/inbox/#tenancy-018)할 때는 Tenancy `^0.16.2 || ^0.18.0`을 사용하세요. 0.17.x는 지원하지 않습니다.

다른 조합은 [패키지별 지원 버전(영문)](/faq#which-nestjs-versions-are-supported)과 [Prisma 호환성 표(영문)](/guide/prisma-7#compatibility-matrix)에서 확인하세요.

### Prisma 확장을 적용한 모델로도 목록을 조회할 수 있나요?

[Pagination 0.4.0](/ko/packages/pagination/#upgrading-to-0-4-0)부터 `paginate()`와 `PaginateService`에 `$extends`로 확장한 클라이언트의 모델을 전달할 수 있습니다. 사용자 정의 `countQuery`에서는 `delegate.count({ where })`로 전체 건수를 숫자로 반환하세요.

### HTTP 응답을 저장하면 예약이 중복되지 않나요?

HTTP 키가 바뀌거나 응답이 만료되면 핸들러가 다시 실행될 수 있습니다. [Idempotency 1.2.0](/ko/packages/idempotency/#upgrade-to-1-2-0)의 PostgreSQL 저장소에서 `withLease()`를 쓰면 요청 처리권을 잃었을 때 보호 대상 변경을 롤백합니다. 재시도 시 같은 예약인지 판별할 수 있도록 고유 업무 키와 접수 번호를 예약과 함께 저장하세요.

### Tenancy 0.17.0으로 올리면 Prisma 코드를 바꿔야 하나요?

일반 모델 쿼리에는 기존 Prisma 확장을 그대로 사용하세요. `interactiveTransactionSupport: true`를 사용했다면 0.16.7에서 먼저 [트랜잭션을 여는 주체에 맞게 호출을 변경](/ko/packages/tenancy/#upgrade-to-0-17-0)한 뒤 옵션을 삭제하세요. Tenancy가 새 트랜잭션을 열면 `tenancyTransaction()`을, 앱이 직접 열면 `tenancyTransactionCallback()`을 사용합니다. `false`로 지정한 경우에는 옵션만 삭제하면 됩니다.

### 다른 테넌트의 데이터가 보이면 무엇을 확인해야 하나요?

먼저 앱의 DB 계정이 슈퍼유저이거나 RLS를 우회할 수 있는지 확인하세요. 테이블 소유자에게도 정책을 적용하려면 `FORCE ROW LEVEL SECURITY`가 필요합니다. [Tenancy](/ko/packages/tenancy/)에서 설정한 테넌트 키와 RLS 정책이 읽는 키를 일치시키고, 테넌트를 설정한 트랜잭션에서 모든 업무 쿼리를 실행하세요.

### 실행 기록이 있어도 감사 로그가 필요한가요?

작업 상태와 결과는 Actions에서 조회할 수 있습니다. 누가 누구를 대신해 어느 값을 바꿨는지 검색하려면 [Audit Log](/ko/packages/audit-log/)로 요청자와 실행자, 변경 전후 값을 업무 데이터와 같은 트랜잭션에 기록하세요.

### 같은 웹훅이 여러 번 도착하면 어떻게 처리하나요?

[Inbox](/ko/packages/inbox/)에 같은 발신처와 소비자, 테넌트 범위, 메시지 ID로 수신 내역을 저장하세요. 수신 기록이 커밋된 후에 성공 응답을 보내고, 워커는 `context.tx`에서 업무 변경과 처리 완료 상태를 함께 저장합니다. 발송할 이벤트를 업무 변경과 함께 저장할 때는 [Outbox](/ko/packages/outbox/)를 사용하세요.

### 다른 패키지의 예제와 문제 해결 방법은 어디에 있나요?

[한국어 패키지 가이드](/ko/packages/)와 [전체 패키지 비교(영문)](/packages/)에서 필요한 문서를 찾을 수 있습니다. 아래 링크는 영문 FAQ의 상세 설명으로 연결됩니다.

- [테넌트 격리](/faq#nestarc-tenancy) · [응답 형식](/faq#nestarc-safe-response) · [소프트 삭제](/faq#nestarc-soft-delete)
- [기능 플래그](/faq#nestarc-feature-flag) · [감사 로그](/faq#nestarc-audit-log) · [메시지 수신](/faq#nestarc-inbox) · [페이지네이션](/faq#nestarc-pagination)
