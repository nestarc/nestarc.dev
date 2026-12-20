---
description: "NestJS 백엔드에서 @nestarc/actions로 AI 에이전트의 위임 권한을 검증하고, 사람이 승인한 변경과 실행 기록을 PostgreSQL에 함께 저장하세요. 오픈소스 SaaS 패키지도 살펴보세요."
layout: home
pageClass: actions-home

hero:
  name: nestarc
  text: AI 에이전트의 작업을 안전하게 실행하세요.
  tagline: NestJS 백엔드에서 @nestarc/actions로 위임 권한을 확인하고, 사람이 승인한 변경과 실행 기록을 PostgreSQL에 함께 저장하세요.
  actions:
    - theme: brand
      text: Actions 체험하기
      link: /ko/getting-started#agent-actions
    - theme: alt
      text: 패키지 비교 (영문)
      link: /packages/
    - theme: alt
      text: SaaS 시작하기
      link: /ko/getting-started#saas-api

features:
  - title: 변경 제안 검토하기
    details: 에이전트가 회원의 역할 변경을 제안합니다. 담당자는 테넌트와 대상 회원, 현재 역할과 새 역할을 확인한 뒤 승인 여부를 결정합니다.
    link: /ko/packages/actions/#approved-writes
    linkText: 역할 변경 승인하기
  - title: 실행 직전에 다시 확인하기
    details: 워커가 위임 권한과 승인자의 권한, 회원 정보의 버전을 다시 확인합니다. 변경 내용이 달라졌다면 새로 승인을 받아야 합니다.
    link: /ko/packages/actions/#approval-binding
    linkText: Actions 0.2.0 설정하기 (Preview)
  - title: 실행 결과 조회하기
    details: 역할 변경과 실행 기록을 하나의 PostgreSQL 트랜잭션에 저장합니다. 응답이 끊겨도 actionId로 기존 결과를 조회할 수 있습니다.
    link: /ko/packages/actions/#recover-a-lost-response
    linkText: 응답이 끊겼을 때 대처하기
---

<script setup>
import '../.vitepress/theme/home.css'
import HomeToolCard from '../.vitepress/theme/components/HomeToolCard.vue'
import PackageCards from '../.vitepress/theme/components/PackageCards.vue'
</script>

## Actions와 함께 쓰는 SaaS 패키지 {#왜-nestarc인가}

Actions는 단독으로 사용할 수 있습니다. 백엔드에 필요한 기능만 오픈소스 NestJS 패키지로 추가하세요.

- **접근 제어** — [Tenancy](/ko/packages/tenancy/)로 고객사별 데이터를 격리하고 [RBAC(영문)](/packages/rbac/)로 역할 변경을 승인할 권한이 있는지 확인합니다.
- **데이터 변경** — [Idempotency](/ko/packages/idempotency/)로 중복 HTTP 요청을 처리하고 [Audit Log](/ko/packages/audit-log/)로 누가 무엇을 바꿨는지 기록합니다.
- **이벤트 전달** — [Outbox](/ko/packages/outbox/)로 역할 변경과 이벤트를 함께 저장합니다. [Inbox](/ko/packages/inbox/)로 중복 수신을 처리하고 [Outbox Console](/ko/products/outbox-console/)에서 전달 실패 원인을 확인합니다.

## SaaS 패키지 라인업 {#패키지-라인업}

멀티테넌트 서비스에 필요한 패키지는 Actions 없이도 사용할 수 있습니다. **Supported** 패키지는 호환성 정보와 운영 가이드를 지속적으로 관리합니다. **Preview** 패키지는 API나 운영 조건이 바뀔 수 있습니다.

<div class="package-actions">
  <a href="/ko/packages/">한국어 핵심 가이드</a>
  <a href="/packages/">모든 패키지 비교 (영문)</a>
  <a href="/ko/guide/adoption-roadmap">도입 로드맵</a>
</div>

<PackageCards locale="ko" />

## 멀티테넌트 SaaS 가이드

[PostgreSQL 행 수준 보안으로 시작](/ko/getting-started#saas-api)하거나 [멀티테넌트 NestJS API 튜토리얼(영문)](/guide/multi-tenant-saas)을 따라 해 보세요. Prisma를 사용한다면 [호환성(영문)](/guide/prisma-7)과 [테넌트 격리와 감사 로그를 함께 적용하는 방법(영문)](/guide/prisma-extension-chaining)을 확인하세요.

## 도구

<HomeToolCard locale="ko" />
