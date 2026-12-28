---
title: "NestJS AI 에이전트 작업과 SaaS API 가이드"
description: "NestJS에서 @nestarc/actions로 AI 에이전트의 권한을 확인하고 회원 역할 변경을 승인한 뒤 실행 결과를 조회하세요. 테넌트 격리, 감사 로그, 이벤트 전달 가이드도 제공합니다."
pageClass: actions-guide
outline: [2, 3]
---

# NestJS AI 에이전트와 SaaS 가이드

[`@nestarc/actions`](/ko/packages/actions/)(**Preview**)로 AI 에이전트가 NestJS 백엔드에서 어떤 데이터를 조회하거나 변경할 수 있는지 제어하세요.

**[Actions 실습](/ko/getting-started#agent-actions)** · [도입 로드맵](/ko/guide/adoption-roadmap) · [SaaS 가이드](#saas-guides)

## 에이전트 작업 실행하기 {#agent-actions}

[역할 변경 실습](/ko/guide/actions-role-change)에서 제안부터 응답 유실 후 결과 조회까지 따라 하거나 아래에서 필요한 단계를 선택하세요.

1. DB나 모델 API 키 없이 [보고서 한 건을 조회](/ko/packages/actions/#first-read)하세요. `report-1`만 허용했으므로 `report-2`를 요청하면 `FORBIDDEN`이 표시됩니다.
2. [회원 역할 변경을 승인](/ko/packages/actions/#approved-writes)하세요. 에이전트가 회원을 관리자로 지정하자고 제안하면 담당자가 검토합니다. 워커는 실행 직전에 위임 권한과 승인자의 권한, 회원 정보를 다시 확인합니다.
3. [승인자의 권한이 바뀌면 어떻게 되는지 비교](/ko/packages/actions/#approval-example)하세요. 권한을 회수했다가 다시 부여해도 이전 승인을 차단하려면 `bindApproval`로 [승인 당시의 권한 발급 ID를 검사](/ko/packages/actions/#approval-binding)하세요.
4. [응답이 끊겼을 때 실행 결과를 조회](/ko/packages/actions/#recover-a-lost-response)하세요. `actionId`로 실행 기록을 찾아 PostgreSQL에 역할 변경이 반영됐는지 확인합니다.

외부 서비스로 이벤트를 전달했다면 수신 측 기록을 별도로 확인하세요. 수신 측에서 이전 작업을 롤백했고 중복 처리를 방지할 수 있다면 [담당자가 승인한 실패 건만 재시도](/ko/guide/retry-failed-outbox-events#approved-retry)할 수 있습니다.

## SaaS 가이드 {#saas-guides}

각 SaaS 패키지는 Actions 없이도 사용할 수 있습니다. [간단한 API로 테넌트 격리를 실습](/ko/getting-started#saas-api)하거나 [한국어 핵심 가이드](/ko/packages/)와 [전체 패키지 비교(영문)](/packages/)에서 필요한 기능을 찾으세요.

### API 만들기

- [테넌트 격리와 PostgreSQL RLS](/ko/packages/tenancy/) · [멀티테넌트 작업 관리 API 만들기(영문)](/guide/multi-tenant-saas)
- [NestJS 앱을 변경하지 않고 CI에서 Prisma RLS 검사하기](/ko/guide/prisma-rls-check)
- [Prisma 7 설정과 패키지 호환성 확인(영문)](/guide/prisma-7)
- [API 응답 형식 통일하기(영문)](/guide/safe-response-quick-start) · [필터와 페이지네이션 적용하기](/ko/packages/pagination/) · [사용자 목록 API 실습(영문)](/guide/pagination-quick-start)
- [HTTP 요청 재시도와 PostgreSQL 중복 쓰기 방지](/ko/packages/idempotency/#upgrade-to-1-2-0)
- [패키지 7개를 조합한 SaaS API 예제(영문)](/guide/example-saas-api) · [GitHub 소스(영문)](https://github.com/nestarc/example-saas-api)

### 접근 제어와 변경 이력 관리

- [RBAC로 테넌트와 리소스별 권한 확인하기(영문)](/guide/rbac-access-control)
- [감사 로그 남기기](/ko/packages/audit-log/) · [회원 역할 변경 기록하기(영문)](/guide/audit-trail) · [삭제·복구와 감사 기록을 함께 저장하기(영문)](/guide/prisma-extension-chaining)
- [기능 플래그 설정하기](/ko/packages/feature-flag/) · [기능을 단계적으로 배포하기(영문)](/guide/feature-flags-rollout)

### 이벤트 전달과 문제 해결

- [아웃박스](/ko/packages/outbox/) · [웹훅 발송](/ko/packages/webhook/) · [아웃박스부터 BullMQ와 웹훅까지 주문 추적하기(영문)](/guide/async-delivery-workflow)
- [아웃박스 이벤트 실패 원인을 조사하고 재시도 방법 선택하기](/ko/guide/retry-failed-outbox-events)
- [테넌트 격리, 감사 로그, 위임 요청과 Prisma 확장 문제 해결(영문)](/guide/troubleshooting)
