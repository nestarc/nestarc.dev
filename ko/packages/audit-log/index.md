---
title: NestJS에서 권한 변경 이력 남기기
description: "Audit Log 0.9.1로 역할 변경의 요청자와 실행자, 변경 전후 값, 롤백을 확인하세요. NestJS 12의 NodeNext 타입 검사와 PostgreSQL 시간대 검증이 포함됩니다."
---

# NestJS에서 권한 변경 이력 남기기

누가 회원의 역할을 `member`에서 `admin`으로 바꿨는지 확인하려면 변경 대상과 실행자, 변경 전후 값을 함께 기록하세요. `@nestarc/audit-log` **0.9.1**에서는 업무 이벤트를 직접 남기거나 PostgreSQL에서 Prisma가 변경한 필드를 자동으로 추적할 수 있습니다.

[예제 내려받기](/examples/audit-log-0.9.1.zip) · [기존 앱에 적용하기](/packages/audit-log/adoption) · [API 문서](/api/audit-log/)

새로 설치할 때는 위 예제를 사용하세요. 이전 버전의 파일은 당시 의존성을 유지하므로 최신 패치가 적용되지 않습니다.

## 한 건의 역할 변경으로 검증하기

Node.js 22.23.4 이상인 22.x 또는 24.22.1 이상인 24.x, npm, Docker Compose가 필요합니다. 예제는 NestJS 12.8.0과 Prisma 7.10.1을 사용합니다. 압축을 풀고 `audit-log-quick-start` 디렉터리에서 실행하세요. 테스트용 PostgreSQL이 로컬 포트 5433을 사용합니다.

```sh
cp .env.example .env
docker compose up -d --wait
npm ci --strict-peer-deps
npm run check:routes
npm run db:setup
npm run smoke:manual
npm run smoke
docker compose down
```

- **직접 기록**에서는 `withManualTransaction()`이 제공한 `tx`로 역할을 바꾸고 같은 콜백의 `log`로 `user.role.changed` 이벤트를 남깁니다. 앱이 변경 전후 값을 `metadata.role`에 넣습니다.
- **자동 추적**에서는 `consistency: 'atomic-required'`를 설정하고 `withAuditTransaction()`에서 변경을 실행합니다. `User.updated`의 `changes.role`에 이전 역할과 새 역할이 남습니다. 기본 Prisma 클라이언트나 직접 실행한 SQL은 자동 추적 범위 밖입니다.
- **검증 결과**에서 `actorId`와 `tenantId`, 비밀번호 마스킹, `"utc": "passed"`와 `"rollback": "passed"`를 확인하세요. 실제 앱에서는 인증한 사용자의 권한과 고객사 범위를 확인한 후에만 이력을 조회하세요.

## 에이전트가 사용자를 대신해 실행한 경우

[Actions 0.2.0](/ko/packages/actions/)의 Prisma 예제는 역할을 바꾸기 전에 [승인 권한의 발급 ID를 대조](/ko/packages/actions/#approval-binding)합니다. 승인자가 권한을 잃었다가 다시 받아도 기존 승인으로는 역할을 바꿀 수 없습니다.

실행에 성공하면 감사 기록에 에이전트를 실행자로 남기고 위임자, 위임 권한, 승인자와 정책 버전을 메타데이터에 저장합니다. 역할 변경과 실행 영수증, 감사 기록, 전송 대기 중인 Outbox 이벤트 두 건은 같은 PostgreSQL 트랜잭션에서 커밋됩니다. 같은 작업을 다시 요청해도 감사 기록은 한 건입니다. 외부 전달은 별도 워커가 처리합니다.

이 예제는 NestJS 11.2.8, tenancy 0.16.7, audit-log 0.9.1, Outbox 0.5.0을 사용합니다. 위의 독립 실행 예제에는 Actions나 Outbox 설치가 필요 없습니다.

## 0.9.1에서 달라진 점

- NestJS 12에서 TypeScript의 `module`과 `moduleResolution`을 `NodeNext`로 설정해도 `excludeRoutes`의 타입을 확인할 수 있습니다. `check:routes`는 HTTP 메서드가 있는 경로 객체를 허용하고 문자열이나 메서드가 빠진 객체를 거부하는지 검사합니다.
- PostgreSQL 세션의 시간대가 달라도 `query()`와 `scan()`의 조회 범위, `getById()`를 포함한 반환 시각이 같은 UTC 기준을 유지합니다. 예제는 한 트랜잭션에서 시간대를 UTC에서 `Asia/Seoul`로 바꿔 같은 기록의 시각을 비교합니다.

## 함께 쓰는 패키지 확인하기

기본 패키지는 NestJS 10·11·12.0.1 이상인 12.x와 Prisma 5·6·7을 지원합니다. SQL Server에서는 수동 기록과 관리형 트랜잭션, 고객사별 이력 조회를 사용할 수 있습니다. 자동 추적과 Outbox 전송은 PostgreSQL에서 지원합니다.

- [감사 기록을 Outbox로 전송하기](/packages/audit-log/atomic-outbox) 예제는 audit-log 0.9.1과 Outbox 0.4.1로 실행합니다. 소비자는 고객사와 감사 ID를 기준으로 중복 전달을 처리합니다.
- [삭제와 복구 이력 남기기](/guide/prisma-extension-chaining) 예제는 **tenancy 0.18.0, audit-log 0.9.1, soft-delete 0.7.7**을 사용합니다. 세 패키지를 함께 쓸 때는 Node.js `^22.23.4 || ^24.22.1`, NestJS 10·11, Prisma 6·7이 필요합니다. `withAuditTransaction()`에 `tenancyTransactionCallback(tenancyService, work)`를 전달하면 같은 트랜잭션에서 고객사를 설정하고 삭제 이력을 남길 수 있습니다.

soft-delete 0.7.6을 쓰고 있다면 [soft-delete를 먼저 0.7.7로 업그레이드](/packages/audit-log/migration#upgrade-audited-deletes-and-restores)하세요. 0.7.7은 NestJS 12, tenancy 0.17.x, audit-log 0.9.0을 지원하지 않습니다.

[설치](/packages/audit-log/installation) · [업그레이드](/packages/audit-log/migration) · [조회](/packages/audit-log/query-api) · [0.9.1 변경 이력](https://github.com/nestarc/nestjs-audit-log/blob/v0.9.1/CHANGELOG.md)
