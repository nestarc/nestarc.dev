---
title: "NestJS에서 AI 에이전트 작업과 SaaS 패키지를 도입하는 순서"
description: "NestJS에서 @nestarc/actions로 조회 권한, 사람의 승인, 실행 직전 재검증과 응답 유실 시 복구를 시험하세요. SaaS 백엔드에 필요한 패키지도 기능별로 고를 수 있습니다."
pageClass: actions-guide
outline: [2, 3]
---

# Nestarc 도입 로드맵

에이전트가 사용자를 대신해 회원의 역할을 바꿔야 한다면 [Actions 도입 절차](#agent-actions)부터 따라 해 보세요. 테넌트 격리나 이벤트 전달이 먼저라면 [SaaS 패키지 선택](#recommended-adoption-path)으로 바로 이동하세요. 두 경로는 독립적입니다.

## Actions 도입하기 {#agent-actions}

[`@nestarc/actions`](/ko/packages/actions/) 0.2.0은 **Preview** 단계입니다. 한 가지 작업에서 권한이나 데이터가 바뀌었을 때의 동작을 검증한 뒤 적용 범위를 넓히세요.

### 1. 조회 범위 제한하기

[DB 없이 첫 조회를 실행](/ko/packages/actions/#first-read)하세요. 모델 API 키도 필요 없습니다. `report-1`을 조회하면 `ready`가 표시됩니다. 호출할 때 보고서 ID만 `report-2`로 바꾸면 `FORBIDDEN`이 나와야 합니다. 조회만 필요하다면 여기까지 적용하세요.

기존 NestJS 앱에서는 [지원 버전](/ko/faq#which-nestjs-versions-are-supported)을 확인한 뒤 Actions만 설치할 수 있습니다.

```sh
npm install --strict-peer-deps --save-exact @nestarc/actions@0.2.0
```

### 2. 역할 변경 승인하기

[회원 역할 변경 예제](/ko/packages/actions/#approved-writes)에서는 NestJS 서버가 사용자와 에이전트를 인증하고, 테넌트와 위임 범위를 확인합니다. 앱에서 `authorize` 정책과 변경 핸들러를 구현하고 PostgreSQL에 제안을 저장하세요.

에이전트에는 제안과 상태 조회만 허용합니다. 별도로 인증한 담당자가 대상 회원과 변경 전후 역할을 확인하고 승인합니다. **승인 직후에도 회원의 역할은 그대로여야 합니다.**

### 3. 실행 직전 권한 재확인하기

신뢰할 수 있는 워커가 위임 권한, 승인자의 현재 권한, 만료 시각과 회원 정보의 버전을 다시 확인합니다. 검사를 통과하면 핸들러는 전달받은 `tx`로 역할을 변경하고, Actions는 같은 PostgreSQL 트랜잭션에 실행 기록을 저장합니다.

승인 후 담당자의 권한을 회수하면 예제에서는 `FORBIDDEN`으로 실행이 중단됩니다. 권한을 되찾은 뒤에도 새 승인을 요구하려면 [선택 기능인 `bindApproval`](/ko/packages/actions/#approval-binding)을 사용하세요. 마이그레이션 003을 적용하고 승인과 실행 시점의 권한 발급 ID를 대조합니다. 권한을 다시 부여할 때 새 `issuanceId`를 발급하세요. 이전 승인으로 실행하면 `STALE_PLAN`이 발생하고 역할이 바뀌지 않아야 합니다.

[브라우저에서 세 가지 결과 비교하기](/ko/packages/actions/#approval-example) · [PostgreSQL 테스트 실행하기](/ko/blog/nestjs-ai-agent-human-approval#run-the-test) · [추가 검증 항목(영문)](/packages/actions/approval#verify-the-workflow)

### 4. 실행 결과 조회하기

[역할 변경 실습](/ko/guide/actions-role-change)에서 커밋 직후 응답이 끊긴 상황을 재현하세요. PostgreSQL에 역할 변경과 실행 기록이 각각 한 건만 남는지 확인합니다.

- 제안 직후 응답을 받지 못했다면 동일한 테넌트, 요청 주체, 작업 이름, 업무 키와 입력으로 다시 제안합니다.
- 실행 결과가 불확실하면 원래 위임 정보와 `actionId`로 [저장된 결과를 조회](/ko/packages/actions/#recover-a-lost-response)합니다. 상태가 `executed`이면 저장된 결과를 사용하세요.
- 이메일이나 웹훅이 실제로 전달됐는지는 수신 측 기록으로 별도 확인합니다. 재전송이 필요하다면 [사람이 승인한 실패 건만 재시도](/ko/guide/retry-failed-outbox-events#approved-retry)하는 절차를 따르세요.

## SaaS 패키지 선택 {#recommended-adoption-path}

Prisma에서 필터를 빠뜨리면 다른 회사의 주문이 보일 수 있나요? 설치 전에 [고객사 격리 방식과 검증 절차](/ko/guide/nestjs-prisma-tenant-isolation)를 비교하세요.

Actions 없이도 각 패키지를 사용할 수 있습니다. 새 서비스라면 [멀티테넌트 API 실습](/ko/getting-started#saas-api)부터 시작하세요. 기존 서비스라면 아래 일곱 단계 중 지금 필요한 기능만 선택하세요.

1. **API 기반** — [Tenancy](/ko/packages/tenancy/)로 고객사별 데이터를 격리합니다. [Safe Response(영문)](/packages/safe-response/)로 응답 형식을 통일하고 [Pagination](/ko/packages/pagination/)으로 목록을 나눠 조회합니다.
2. **데이터 보호** — [Prisma 소프트 삭제와 휴지통 복원](/ko/packages/soft-delete/agent-guide) 예제로 관리자 권한과 복원 범위를 확인하고, [Idempotency](/ko/packages/idempotency/)로 같은 HTTP 요청의 중복 처리를 줄입니다.
3. **변경 추적과 배포 관리** — [Audit Log](/ko/packages/audit-log/)로 변경 주체와 전후 값을 기록합니다. [API Keys(영문)](/packages/api-keys/)로 외부 클라이언트의 권한을 제한하고 [Feature Flag](/ko/packages/feature-flag/)로 고객사별 출시 범위를 정합니다.
4. **비동기 처리** — [Outbox](/ko/packages/outbox/)로 발송할 이벤트를 업무 변경과 함께 저장하고 [Inbox](/ko/packages/inbox/)로 중복 수신을 처리합니다. 백그라운드 작업에는 [Jobs(영문)](/packages/jobs/), 서명된 웹훅 발송에는 [Webhook](/ko/packages/webhook/)을 사용하세요.
5. **개인정보 관리** — [Data Subject(영문)](/packages/data-subject/)로 데이터 내보내기와 삭제 요청을 처리하고 보존 정책을 적용합니다.
6. **접근 제어** — [RBAC(영문)](/packages/rbac/)로 테넌트와 리소스별 권한을 검사합니다. 역할 변경을 승인할 수 있는 사람을 정할 때도 이 정책을 활용할 수 있습니다.
7. **지식 검색** — [RAG](/ko/packages/rag/)로 사용자가 읽을 수 있는 문서에서 답변에 인용할 구절과 출처를 찾습니다.

## 함께 설치할 때 확인할 버전

- **NestJS 12** — [Pagination 0.4.0](/ko/packages/pagination/#upgrading-to-0-4-0)은 `^12.0.1`을 지원합니다. [Idempotency 1.2.0](/ko/packages/idempotency/#upgrade-to-1-2-0)도 사용한다면 `@nestjs/common`과 `@nestjs/core`를 `^12.7.2`에 맞추세요.
- **테넌트 격리** — [Tenancy 0.18.0](/ko/packages/tenancy/#upgrade-to-0-17-0)에서는 Prisma 대화형 트랜잭션에 테넌트를 명시적으로 설정하세요. Inbox 0.2.0과 함께 설치할 때는 [Tenancy 버전 범위(영문)](/packages/tenancy/migration#check-optional-integrations)가 `^0.16.2`로 제한됩니다. NestJS 11과 Prisma 7 환경에서는 [Inbox 0.2.2 미배포 후보](/ko/packages/inbox/#tenancy-018)로 Tenancy 0.18.0 연동을 시험할 수 있습니다.
- **삭제와 감사 기록** — [Prisma 확장 적용 순서(영문)](/guide/adoption-roadmap#prisma-extension-order) 예제는 Tenancy 0.18.0, Audit Log 0.9.1, Soft Delete 0.7.7을 사용합니다. 이 조합에는 Node.js `^22.23.4 || ^24.22.1`, NestJS 10·11, Prisma 6·7이 필요합니다. Soft Delete 0.7.7은 NestJS 12, Tenancy 0.17.x, Audit Log 0.9.0을 지원하지 않습니다.
- **이벤트 전달** — [Jobs 0.4.2 연동 예제(영문)](/packages/jobs/outbox-bridge)는 Outbox 0.4.1을 사용합니다. Actions로 특정 실패 건의 재시도를 승인하려면 Outbox 0.5.0에서 실패 추적을 켜세요. Inbox 0.2.0을 함께 설치한다면 NestJS `^11.2.8`과 Prisma `^7.10.1`이 필요합니다.

[한국어 핵심 가이드](/ko/packages/) · [전체 패키지 비교(영문)](/packages/) · [단계별 설치 명령(영문)](/guide/adoption-roadmap#recommended-adoption-path) · [가이드 목록](/ko/guide/)

MCP 서버를 연결하기 전에 설정과 권한을 검사하려면 별도 개발 도구인 [mcp-guard(영문)](/tools/mcp-guard/)를 참고하세요.
