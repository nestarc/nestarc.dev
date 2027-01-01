---
title: NestJS 멀티테넌시와 PostgreSQL RLS
description: "@nestarc/tenancy 0.18.0에서 Prisma 트랜잭션 자동 감지를 대체하는 방법과 독립 설치, 워커의 TenancyContext 주입, PostgreSQL RLS 격리 검증을 설명합니다."
---

# NestJS 멀티테넌시와 PostgreSQL RLS

이미 고객사별 트랜잭션을 관리하고 있다면 [CI에서 `tenancy doctor`로 Prisma RLS를 검사](/ko/guide/prisma-rls-check)하세요. 개발 의존성만 추가해 앱 계정으로 두 고객사의 조회 결과를 대조할 수 있습니다.

`@nestarc/tenancy` **0.18.0**은 앱이 접근 권한을 확인한 테넌트의 ID를 Prisma 트랜잭션에 전달합니다. PostgreSQL은 해당 ID와 행 수준 보안(RLS) 정책에 따라 애플리케이션 역할이 읽거나 변경할 수 있는 행을 결정합니다.

쿼리에서 고객사 조건을 빠뜨렸을 때 어떤 주문이 보이는지 확인하세요. CI에서는 정책 누락을 검사하고, 실제 DB에서는 두 고객사의 행이 분리되는지 검증할 수 있습니다.

[직접 구현과 비교](/ko/guide/nestjs-prisma-tenant-isolation#compare) · [버전 확인](/ko/guide/nestjs-prisma-tenant-isolation#compatibility) · [두 고객사로 검증](/ko/guide/nestjs-prisma-tenant-isolation#verify) · [AI 에이전트 사용 가이드(영문)](/packages/tenancy/agent-guide)

## 0.18.0으로 업그레이드하기 {#upgrade-to-0-18-0}

`^0.17.0` 범위에는 0.18.0이 포함되지 않습니다. 아래 설치 명령으로 버전을 명시하고 잠금 파일을 검토하세요. 0.17.0과 Node.js 및 peer 의존성 조건이 같고, 기존 트랜잭션 코드를 변경할 필요가 없습니다.

- [Prisma 스키마에서 검사 대상 읽기](/ko/guide/prisma-rls-check#prisma)로 기존 CI에 `doctor --from-prisma`를 추가할 수 있습니다. 공유 모델은 명시하고 실제 마이그레이션과 검사 대상을 대조하세요.
- `tenancy check`는 공유 표시가 있는 테이블의 `GRANT SELECT`를 허용합니다. 쓰기 권한이 추가될 때 실패하게 하려면 `sharedModels`와 `readOnlySharedModels` 양쪽에 모델을 지정하고 읽기 전용 주석을 유지하세요. 실제 DB 권한도 별도로 확인하세요.
- [오프라인 도입 판단과 설정 미리보기(영문)](/packages/tenancy/cli#evaluate-and-render-offline)에서 `plan`과 `render`를 사용하세요. 버전을 되돌릴 때는 기존 잠금 파일과 CI 명령도 함께 복원하세요.

[삭제·복구와 감사 기록을 함께 처리하는 예제](/guide/prisma-extension-chaining)는 **tenancy 0.18.0, audit-log 0.9.1, soft-delete 0.7.7**을 사용합니다. 세 패키지의 공통 지원 범위는 Node.js `^22.23.4 || ^24.22.1`, NestJS 10·11, Prisma 6·7입니다. `withAuditTransaction()`에 `tenancyTransactionCallback(tenancyService, work)`를 전달하면 같은 DB 연결에 테넌트가 설정됩니다. 다른 테넌트의 행을 삭제하려 했을 때 해당 행과 감사 이력이 모두 그대로인지 확인하세요.

## 0.17.0으로 업그레이드하기 {#upgrade-to-0-17-0}

**0.17.0부터 Prisma 확장은 대화형 트랜잭션을 자동으로 감지하지 않습니다.** 앱이나 공통 설정에서 `interactiveTransactionSupport: true`를 사용했다면 **0.16.7에서 먼저** `$transaction` 호출을 아래와 같이 바꾸세요. 옵션만 삭제하면 기존 트랜잭션에 테넌트가 설정되지 않습니다.

- **일반 모델 쿼리**만 실행한다면 기존 Prisma 확장을 유지하세요. 기본값은 계속 `failClosed: true`입니다.
- **Tenancy가 트랜잭션을 열면** `tenancyTransaction(base, service, work, options)`를 호출하세요.
- **앱이 직접 트랜잭션을 열면** `tenancyTransactionCallback(service, work)`의 반환값을 `base.$transaction()`의 첫 번째 인자로 전달하세요.
- **이미 `tx`를 받았다면** 같은 트랜잭션에서 `await tenancyTransactionCallback(service, work)(tx)`를 호출하세요.

`base`는 Tenancy 확장을 적용하기 전의 Prisma 클라이언트입니다. 두 헬퍼 모두 권한을 확인한 테넌트가 필요합니다. 트랜잭션이 끝날 때까지 테넌트를 바꾸지 마세요. 모델 쿼리와 매개변수화한 SQL은 모두 `work`가 받은 `tx`로 실행하고, 쓰기 작업에는 필수 테넌트 필드를 직접 지정하세요. 기존 `tx`에 다른 테넌트가 설정돼 있으면 콜백 헬퍼가 `work` 실행 전에 거부합니다.

전환을 마친 뒤 모든 설정에서 `interactiveTransactionSupport`를 삭제하세요. 0.17.0에서는 TypeScript가 옵션 객체 리터럴의 `true`와 `false`를 모두 거부합니다. 런타임에 `true`를 전달하면 확장 생성 시 오류가 발생하고 `false`는 무시됩니다. 0.16.7에서 올릴 때 DB 스키마와 RLS 정책은 그대로 사용할 수 있습니다. [0.17.0 마이그레이션(영문)](/packages/tenancy/migration#upgrade-to-0-17-0)

::: warning 함께 설치한 패키지의 지원 범위를 확인하세요
soft-delete 0.7.5와 0.7.6이 허용하는 Tenancy 버전은 `^0.15.0 || ^0.16.0`입니다. [soft-delete를 먼저 0.7.7로 올리면](/packages/audit-log/migration#upgrade-audited-deletes-and-restores) Tenancy `^0.18.0`도 사용할 수 있습니다. 트랜잭션 코드를 전환하고 다른 패키지도 호환되면 Tenancy 0.18.0으로 바로 업그레이드하세요. soft-delete 0.7.7은 Tenancy 0.17.x와 audit-log 0.9.0을 지원하지 않습니다.

배포된 [Inbox 0.2.0](/ko/packages/inbox/)의 선택적 연동은 Tenancy `^0.16.2`만 허용합니다. NestJS 11·Prisma 7 테스트 앱에서는 아직 배포되지 않은 [Inbox 0.2.2 로컬 후보](/ko/packages/inbox/#tenancy-018)와 Tenancy 0.18.0을 함께 시험할 수 있습니다. 후보도 0.17.x는 제외합니다. [보안 수정 지원 대상](https://github.com/nestarc/nestjs-tenancy/blob/v0.18.0/SECURITY.md#supported-versions)은 0.18.x이므로 호환 버전이 배포되면 엄격한 의존성 검사를 유지하며 업그레이드하세요.
:::

## 0.18.0 설치

Node.js `^22.23.4 || ^24.22.1`, NestJS 10·11 또는 `^12.0.1`, Prisma 6·7을 지원합니다. 다른 Nestarc 패키지는 필요 없습니다.

```bash
npm install --save-exact @nestarc/tenancy@0.18.0
npm ls @nestarc/tenancy @nestjs/common @nestjs/core @prisma/client
```

`@nestarc/tenancy`와 `@nestarc/tenancy/testing`은 OpenTelemetry, 캐시, 이벤트 패키지 없이도 `skipLibCheck: false`로 타입 검사를 통과합니다. 라이브러리의 타입 선언에는 `TenancySpan`, `TenancySpanAttributes`, `TenancySpanContext`, `TenancyTraceState`를 사용할 수 있습니다. `@nestarc/tenancy/cache`를 쓸 때는 `@nestjs/cache-manager`와 `cache-manager`를 설치하세요.

## 에이전트가 위임받은 작업을 실행할 때

0.18.0에서는 `TenancyModule.forRoot()` 또는 `TenancyModule.forRootAsync()`를 한 번 등록하면 다른 모듈의 워커에서도 `TenancyContext`와 `TenancyService`를 함께 주입받을 수 있습니다. 워커에 별도 프로바이더를 등록할 필요가 없습니다.

예를 들어 [Actions](/ko/packages/actions/)로 승인한 역할 변경을 워커가 실행한다면, 시도할 때마다 서버가 사용자의 소속과 에이전트의 위임 권한을 다시 확인합니다. 주입받은 `TenancyContext`에서 `context.run(tenantId, callback)`을 호출하고, 권한을 확인한 테넌트와 저장된 작업의 테넌트를 대조하세요. 도구 입력이나 큐 메시지에서 가져온 값으로 컨텍스트를 설정하지 마세요.

아래 코드는 트랜잭션 소유자가 전달한 Prisma 클라이언트 `tx`를 사용합니다. 업무 쿼리는 모두 `work`에 전달되는 클라이언트로 실행합니다.

```ts
import { TenancyService, tenancyTransactionCallback } from '@nestarc/tenancy';
import type { Prisma } from './generated/prisma/client';

export async function runTask<T>(
  service: TenancyService,
  taskTenant: string,
  tx: Prisma.TransactionClient,
  work: (bound: Prisma.TransactionClient) => Promise<T>,
) {
  const tenant = service.getCurrentTenant();
  if (!tenant || service.isTenantBypassed() || tenant !== taskTenant) {
    throw new Error('테넌트 실행 권한을 확인할 수 없습니다.');
  }
  return tenancyTransactionCallback(service, work)(tx);
}
```

[Actions 0.2.0의 Prisma 예제](https://github.com/nestarc/actions/blob/v0.2.0/examples/prisma/src/store.ts)는 감사 로그와 업무 변경, 액션 상태, 발송할 이벤트를 한 트랜잭션에 기록합니다. 예제의 액션 원장과 [승인 권한 발급 ID를 저장하는 테이블](/ko/packages/actions/#approval-binding)은 RLS 정책에서 `nestarc.tenant_id`를 사용합니다. Tenancy의 기본값은 `app.current_tenant`이므로 예제를 적용할 때 `dbSettingKey`를 `nestarc.tenant_id`로 맞추세요.

[0.18.0의 PostgreSQL 검증 코드](https://github.com/nestarc/nestjs-tenancy/blob/v0.18.0/test/compat/fixture/templates/background.ts)는 NestJS 12.7.2와 Prisma 7.10.1에서 RLS를 강제하고 제한된 DB 역할로 두 테넌트의 작업을 동시에 실행합니다. 컨텍스트가 없거나 테넌트가 일치하지 않거나 우회가 활성화되면 쓰기가 시작되지 않습니다. 롤백과 연결 풀 재사용 후에도 다른 테넌트의 행이 보이지 않는지 검사합니다. [실행 방법](/packages/tenancy/installation#delegated-worker-transactions)

## 0.16.7과 NestJS 12

0.16.7부터 NestJS `^12.0.1`을 지원합니다. NestJS 12에서는 `@nestjs/common`과 `@nestjs/core` 버전을 맞추고 TypeScript의 `module`과 `moduleResolution`을 모두 `NodeNext`로 설정하세요. 캐시와 이벤트를 사용한다면 `@nestjs/cache-manager`는 `^12.0.5`, `@nestjs/event-emitter`는 `^12.0.3`을 지원합니다. [여섯 가지 검증 조합](/packages/tenancy/migration#verified-package-combinations)

## 0.16.6 업그레이드

- **CI 설정** — `tenancy init`과 `tenancy init --dry-run`은 표준 입력이 터미널에 연결되어 있어야 합니다. CI처럼 대화형 입력이 없는 환경에서는 종료 코드 1을 반환합니다. 터미널에서 `init`을 실행해 생성한 `tenancy-setup.sql`을 검토하세요. CI에서는 이 파일과 Prisma 스키마가 있는 프로젝트 디렉터리에서 `npx @nestarc/tenancy check`를 실행하세요. [CLI 사용법](/packages/tenancy/cli)
- **HTTP 접근 권한** — 이제 모든 HTTP 추출기 예제에 테넌트 소속 검사가 포함됩니다. `app.init()` 또는 `app.listen()` 전에 인증 미들웨어를 등록하고, 인증된 사용자의 소속 목록을 `request.user.allowedTenantIds`에 채우세요. 생성된 `onTenantResolved` 훅은 선택한 테넌트가 목록에 없으면 요청을 거부합니다. JWT를 쓸 때는 추출기가 읽는 토큰을 검증하세요. [추출기와 인증 예제](/packages/tenancy/extractors#authentication-before-tenant-extraction)
- **Prisma 트랜잭션** — `tenancyTransactionCallback()`에 넘기는 클라이언트가 `$executeRaw`를 감싼다면 숫자형 반환값을 그대로 전달하세요. `1`이면 업무 콜백이 실행되고, `0`이면 이미 다른 테넌트에 연결된 트랜잭션이라는 오류가 발생합니다. 그 밖의 값(`undefined`, 문자열 `"1"` 등)은 잘못된 행 수 오류로 구분합니다. 데이터베이스 오류는 트랜잭션을 연 쪽으로 전달됩니다. [0.16.6 마이그레이션](/packages/tenancy/migration#upgrade-to-0-16-6)

응답 스키마가 다른 버전을 동시에 배포할 때는 `tenantPrefix`와 `sharedPrefix` 양쪽에 스키마 버전을 넣으세요. 그래야 테넌트별 경로와 공유 경로 모두 해당 버전의 응답을 캐시에서 읽습니다. [캐시 가이드](/packages/tenancy/caching) · [0.16.6 릴리스 노트](https://github.com/nestarc/nestjs-tenancy/blob/v0.16.6/CHANGELOG.md)

## 0.16.5 업그레이드

0.16.4에서 올릴 때는 기존 설정, 데이터베이스 스키마와 캐시 키를 그대로 사용할 수 있습니다. 이번 패치는 `tenancy init`의 JWT 설정 예제와 패키지 문서에서 인증 순서, 캐시 키, 트랜잭션 연동 조건을 명확히 했습니다. [0.16.5 릴리스 노트](https://github.com/nestarc/nestjs-tenancy/releases/tag/v0.16.5)

- **JWT 인증** — `app.init()` 또는 `app.listen()` 전에 `app.use(authenticate)`를 등록하세요. 이 미들웨어에서 추출기가 읽을 토큰의 서명, 발급자, 대상과 유효 기간을 검증하고, 테넌트 데이터에 접근하기 전에 사용자의 소속을 확인하세요. 추출기 자체는 숫자형 `exp`가 만료됐거나 숫자형 `nbf`가 미래이면 `null`을 반환합니다. [JWT 추출기와 인증 예제](/packages/tenancy/extractors#jwt-claim)
- **사용자별 응답** — 같은 테넌트의 사용자는 기본적으로 같은 경로의 캐시를 공유합니다. 내 프로필처럼 호출자에 따라 달라지는 응답은 캐시를 건너뛰거나, 기본 캐시 키에 인증된 사용자 ID와 응답을 바꾸는 권한을 포함하세요. [캐시 설정 예제](/packages/tenancy/caching#responses-that-vary-by-user)
- **Prisma 트랜잭션** — 직접 열 때는 `tenancyTransaction()`을 쓰고, 다른 구성 요소가 열 때는 `tenancyTransactionCallback()`을 전달하세요. 후자의 트랜잭션 클라이언트를 감싸는 경우 `$executeRaw`가 반환한 행 수를 숫자로 그대로 전달해야 합니다. 테넌트 설정 결과가 정확히 한 행일 때만 업무 콜백이 실행됩니다. [트랜잭션 예제](/packages/tenancy/installation#use-a-transaction-opened-by-audit-log)

## 0.16.4에서 삭제·복구와 감사 기록을 함께 처리하기

`audit-log@0.8.0`과 `soft-delete@0.7.6`을 함께 쓰면 `withAuditTransaction()`이 트랜잭션을 엽니다. 여기에 0.16.4에서 추가된 `tenancyTransactionCallback(tenancyService, work)`를 전달하세요. `work`가 실행되기 전에 같은 연결에 현재 테넌트가 설정됩니다. 감사 기록을 저장하는 데 실패하면 앞서 실행한 업무 변경과 감사 기록도 함께 롤백됩니다.

soft-delete 0.7.6에서 audit-log 0.8.0 지원을 추가했습니다. 당시 PostgreSQL RLS 격리와 롤백을 검증한 조합은 tenancy 0.16.4, audit-log 0.8.0, soft-delete 0.7.6입니다. 테스트는 Node.js 22.23.4/24.22.1과 Prisma 6.19.3/7.10.1에서 실행했습니다. [0.7.6 검증 코드](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.6/test/consumer-audit-lifecycle/verify.mjs)

일반 조회용 클라이언트에는 기존 tenancy 확장을 적용합니다. 감사용 클라이언트는 같은 기본 Prisma 클라이언트에 audit 확장과 soft-delete 확장을 순서대로 적용해 만드세요. 하나의 트랜잭션에서는 권한을 확인한 테넌트 하나만 사용하고, 행을 추가할 때는 테넌트 필드를 명시하세요. [통합 가이드](/guide/prisma-extension-chaining) · [0.18.0 트랜잭션 예제](/packages/tenancy/installation#use-a-transaction-opened-by-audit-log)

## 0.16.2 보안 업데이트

0.16.2에서 Node.js 요구사항을 `^22.23.4 || ^24.22.1`로 올렸습니다. 당시 NestJS 10/11과 Prisma 6/7 지원 범위는 유지했습니다. Node 26 지원은 선언되어 있지 않습니다. 애플리케이션, 컨테이너, 워커가 실제로 실행하는 Node 바이너리를 업데이트하고 프로세스를 재시작해야 합니다. tenancy 패키지 설치만으로 Node에 내장된 Brotli 디코더가 패치되지는 않습니다.

애플리케이션의 `body-parser` 의존성도 1.x는 **1.20.9 이상**, 2.x는 **2.4.0 이상**으로 업데이트하고 `npm ls body-parser --all`로 확인하세요. 각 호출자와 호환되는 major 버전을 유지해야 하며, 소스 저장소의 overrides는 소비자 애플리케이션에 전파되지 않습니다.

`TenantResourceKey`는 빈 문자열이나 ASCII 숫자(`0`–`9`)만으로 된 `separator`를 생성자에서 거부합니다. 기본 `:`와 유효한 구분자는 기존 키 형식을 유지합니다. 영향을 받는 설정은 패키지 업그레이드 전에 모든 reader와 writer를 중지하고, 캐시는 테넌트 권한이 확인된 데이터에서 다시 만들며, 영속 리소스는 별도로 검증한 테넌트 소유권에 따라 이전하세요. 모호한 기존 키를 분리해 소유자를 추정하거나 새 키가 없을 때 이전 키로 fallback해서는 안 됩니다.

0.16.1에서 업데이트할 때 데이터베이스 스키마나 RLS 정책 마이그레이션은 필요하지 않습니다. [0.16.2 업그레이드 순서](/packages/tenancy/migration#upgrade-to-0-16-2)와 [리소스 키 이전 절차](/packages/tenancy/non-http-resources#migrating-tenant-resource-key-separators)를 참고하세요.

## 반드시 확인할 점

- HTTP에서는 기본으로 테넌트 ID의 UUID 형식을 검사합니다. 다른 형식이나 존재 확인이 필요하면 `validateTenantId`를 설정합니다. RPC의 테넌트 ID 검증은 선택 사항입니다.
- `TenancyModule.forRoot()` 등록만으로 Prisma 쿼리가 격리되지는 않습니다. 일반 모델 쿼리에는 `createPrismaTenancyExtension()`으로 만든 확장 클라이언트를 사용하고, 대화형 트랜잭션과 직접 작성한 SQL은 [트랜잭션 헬퍼](#upgrade-to-0-17-0)로 처리하세요.
- 테이블 소유자 우회를 막아야 한다면 `FORCE ROW LEVEL SECURITY`와 운영 DB 역할을 함께 검토합니다.
- 배치와 큐 작업은 HTTP 요청 밖에서 실행되므로 `TenancyContext.run()`으로 컨텍스트를 명시하고, `missingContext: { policy: 'warn' | 'throw' }`로 누락을 관찰하거나 차단합니다.
- 배포 전에 `npx @nestarc/tenancy check`로 생성 SQL과 스키마를 대조합니다. 적용 후에는 실제 애플리케이션 DB 역할로 `doctor`를 실행합니다. `doctor --active`를 실행할 때는 검사할 테이블에 데이터가 있는 서로 다른 두 테넌트의 ID를 `--tenant-a`와 `--tenant-b`로 지정하세요. 행 격리와 커밋·롤백 후 컨텍스트 해제까지 검사합니다. [실행 예제](/packages/tenancy/cli#audit-the-live-database)
- tenancy가 트랜잭션을 열 때는 `tenancyTransaction()`에 `maxWait`, `timeout`, 격리 수준을 전달할 수 있습니다. audit-log가 열 때는 `withAuditTransaction()`에서 트랜잭션 옵션을 설정합니다.

[전체 설치 문서](/packages/tenancy/installation) · [CLI와 live doctor](/packages/tenancy/cli) · [비HTTP 리소스 보호](/packages/tenancy/non-http-resources) · [PostgreSQL RLS 공식 문서](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

## 0.16 업그레이드

0.15 이하에서 업그레이드한다면 0.16.0의 변경사항도 적용해야 합니다. 현재 배포에는 0.16.2에서 상향한 Node.js 요구사항을 적용하세요. lifecycle event의 raw `request` 필드는 제거되었으므로 `requestSummary`를 사용합니다. TEXT/UUID tenant 컬럼에 맞춘 정책과 비어 있지 않은 컨텍스트를 요구하는 restrictive RLS guard가 생성됩니다. 기존 배포도 SQL diff와 정책 이름을 검토한 뒤 재적용하고 `check`와 `doctor`로 확인해야 합니다.

RPC에는 명시적인 `TenantIdValidator`를 연결하고 producer 인증과 테넌트 권한도 확인합니다. 0.16.3부터 누락된 컨텍스트의 진단 훅과 tenancy 이벤트 리스너는 비동기 작업의 Promise를 반환하면 거부 사유가 로그에 기록됩니다. [버전별 마이그레이션](/packages/tenancy/migration#upgrade-to-0-16-4)
