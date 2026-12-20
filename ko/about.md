---
title: Nestarc 소개
pageClass: actions-guide
description: "Nestarc가 NestJS 백엔드에서 AI 에이전트의 작업을 안전하게 실행하도록 돕는 방법과 오픈소스 SaaS 패키지, 문서 검토 절차, 배포판 확인 방법을 소개합니다."
---

# Nestarc 소개

Nestarc는 개발팀이 자체 NestJS 백엔드에서 AI 에이전트의 작업을 안전하게 실행할 수 있도록 오픈소스 도구를 만듭니다. 대표 프로젝트인 [`@nestarc/actions`](/ko/packages/actions/)는 현재 **Preview** 단계입니다. Actions로 위임 권한을 검증하고, 사람이 승인한 변경을 실행한 뒤 그 결과를 확인할 수 있습니다.

## 승인 후 권한이 바뀐다면?

에이전트가 회원을 관리자로 지정하자고 제안했습니다. 담당자는 이를 승인했지만 실행 전에 승인 권한을 잃었습니다. 워커가 회원에게 관리자 권한을 부여해도 될까요?

워커는 실행 직전에 애플리케이션의 정책에 따라 위임 권한과 승인자의 권한, 변경 내용을 다시 확인합니다. 승인자에게 권한이 없으면 회원의 역할은 그대로 유지됩니다. 권한을 부여할 때마다 고유한 발급 ID를 만들고 `bindApproval`로 검사하면, [권한을 되찾은 뒤에도 새 승인을 요구](/ko/packages/actions/#approval-binding)할 수 있습니다.

검사를 통과하면 워커는 역할 변경과 실행 기록을 하나의 PostgreSQL 트랜잭션에 저장합니다. 응답이 끊겨도 [`actionId`로 실행 결과를 조회](/ko/packages/actions/#recover-a-lost-response)할 수 있습니다.

[권한에 따른 실행 결과 비교하기](/ko/packages/actions/#approval-example) · [DB 없이 첫 조회 실행하기](/ko/packages/actions/#first-read) · [역할 변경 승인하기](/ko/packages/actions/#approved-writes)

## SaaS 패키지와 개발 도구

Actions는 단독으로 사용하거나 [다른 SaaS 패키지](/ko/packages/)와 조합할 수 있습니다. 각 패키지는 Actions 없이도 사용할 수 있습니다.

- Tenancy로 [멀티테넌트 API를 구축](/ko/getting-started#saas-api)하고 [RBAC(영문)](/packages/rbac/)로 역할별 권한을 관리합니다.
- [Idempotency](/ko/packages/idempotency/)로 중복 요청을 처리하고 [Audit Log](/ko/packages/audit-log/)로 누가 무엇을 변경했는지 기록합니다.
- [Outbox](/ko/packages/outbox/)로 발송할 이벤트를 저장하고 [Inbox](/ko/packages/inbox/)로 수신한 이벤트의 중복 처리를 막습니다.

[전체 패키지 비교(영문)](/packages/)에서 버전과 지원 상태를 확인하세요. 별도의 Labs 도구인 [mcp-guard(영문)](/tools/mcp-guard/)는 MCP 서버에 연결하기 전에 설정 파일에서 과도한 권한을 검사합니다.

## 관리 주체와 저자 {#maintainers-and-authorship}

이름이 비슷한 다른 프로젝트와 구분하려면 공식 사이트 [nestarc.dev](https://nestarc.dev/ko/), [nestarc GitHub 조직(영문)](https://github.com/nestarc), [npm의 @nestarc 배포판(영문)](https://www.npmjs.com/org/nestarc)을 확인하세요.

**nestarc** 조직이 문서와 패키지 참조 자료를 관리합니다. 저자와 검토자의 이름은 각자의 역할이 공개된 경우에만 표기합니다. 패키지별 유지보수 내역은 저장소의 이슈, 풀 리퀘스트, 릴리스 커밋과 변경 이력에서 확인할 수 있습니다.

## 문서와 기술 검토 {#editorial-and-technical-review}

기술 블로그 글에는 게시일, 최근 검토일과 적용 버전을 표시합니다. 예제와 설명은 해당 배포판, 자동 생성된 API 문서, 호환성 정보와 대조합니다. 벤치마크 결과를 재현하는 절차도 검토합니다. 성능 수치는 실제 애플리케이션 환경에 따라 달라질 수 있습니다.

- **Supported** 패키지는 지속적으로 유지보수하며 호환성 정보와 운영 요건을 문서로 제공합니다.
- **Preview** 패키지는 이미 배포됐지만 API나 운영 조건이 바뀔 수 있습니다. 도입 전에 운영 환경의 요구 사항을 충족하는지 확인하세요.

모든 패키지는 애플리케이션에 맞게 테스트하고 보안과 법적 요건을 검토한 뒤 운영 계획을 세우세요.

## 오류 제보와 배포판 확인 {#corrections-and-verification}

예제나 호환성 정보에 오류가 있다면 해당 패키지의 [GitHub 저장소(영문)](https://github.com/nestarc)에 이슈를 등록하세요. 기능을 검증할 때는 사용 중인 버전의 패키지 문서와 [API 참조(영문)](/api/)를 읽고, 연결된 소스 코드와 npm 배포판을 대조하세요.

일반적인 질문은 [커뮤니티(영문)](/community/)와 [자주 묻는 질문](/ko/faq)에서 확인하세요.
