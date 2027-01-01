---
title: "NestJS에서 AI 에이전트 작업과 멀티테넌트 API 시작하기"
description: "@nestarc/actions로 DB 없이 AI 에이전트의 조회 권한을 확인하세요. 사람이 승인한 역할 변경과 실행 기록은 PostgreSQL에 함께 저장합니다. Prisma와 행 수준 보안으로 멀티테넌트 API도 만들어 보세요."
pageClass: actions-guide
outline: [2, 3]
---

# 시작하기

[AI 에이전트 작업](#agent-actions)과 [멀티테넌트 SaaS API](#saas-api) 중 필요한 예제부터 시작하세요. 두 예제는 각각 독립적으로 실행할 수 있습니다.

## AI 에이전트의 권한 확인하기 {#agent-actions}

[`@nestarc/actions`](/ko/packages/actions/)(**Preview**)로 에이전트에게 보고서 한 건의 조회 권한만 부여해 봅니다. [첫 조회 예제](/ko/packages/actions/#first-read)는 Git, Node.js 24.23.0, npm 11로 실행합니다. 모델 API 키나 데이터베이스, 별도의 NestJS 앱은 필요 없습니다.

```sh
git clone --depth 1 --branch v0.2.0 https://github.com/nestarc/actions.git
cd actions
npm ci --strict-peer-deps --ignore-scripts
npm run example
```

`{ reportId: 'report-1', status: 'ready' }`가 출력됩니다. `examples/read.cjs`에서 `service.read`를 호출하는 부분의 ID만 `report-2`로 바꾸고 `npm run example`을 다시 실행하세요. 첫 번째 보고서만 허용했으므로 이번에는 `FORBIDDEN`이 표시됩니다.

이제 [회원 역할 변경 실습](/ko/guide/actions-role-change)을 진행해 보세요. [담당자가 제안을 승인](/ko/packages/actions/#approved-writes)한 직후에도 역할은 그대로입니다. 워커가 권한을 다시 확인한 뒤 역할 변경과 실행 기록을 PostgreSQL에 함께 저장합니다. 응답이 끊기면 [`actionId`로 결과를 조회](/ko/packages/actions/#recover-a-lost-response)하고 데이터베이스에서 역할이 한 번만 바뀌었는지 확인하세요.

## 멀티테넌트 SaaS API 만들기 {#saas-api}

Prisma와 PostgreSQL 행 수준 보안(RLS)을 적용한 NestJS `/users` API를 만듭니다. 두 테넌트에 사용자를 한 명씩 등록한 뒤 각 테넌트에서 자신의 사용자만 조회되는지 확인합니다.

어떤 모듈부터 도입할지 고민된다면 [도입 로드맵](/ko/guide/adoption-roadmap#recommended-adoption-path)과 [한국어 핵심 가이드](/ko/packages/)를 확인하세요. [전체 패키지 비교(영문)](/packages/)와 [단계별 설치 명령(영문)](/guide/adoption-roadmap)도 참고할 수 있습니다.

### 사전 요구사항

| 도구 | 버전 |
|------|------|
| Node.js | `^22.23.4` 또는 `^24.22.1` |
| NestJS | Tenancy 0.18.0 기준 10, 11 또는 `^12.0.1` |
| Prisma | 이 예제는 7.10.1 사용 (tenancy는 6과 7 지원) |
| PostgreSQL | RLS를 지원하고 유지보수 중인 버전. [배포 태그의 예제](https://github.com/nestarc/nestjs-tenancy/blob/v0.18.0/examples/quickstart/compose.yaml)는 16.14 사용 |

이 예제는 [@nestarc/tenancy 0.18.0](/ko/packages/tenancy/) 기준입니다. NestJS 12에서는 `@nestjs/common`과 `@nestjs/core` 버전을 맞추고 TypeScript의 `module`과 `moduleResolution`을 모두 `NodeNext`로 설정하세요. [호환성 검증(영문)](/packages/tenancy/migration#verified-package-combinations)에는 NestJS 12.7.2, Prisma 7.10.1, TypeScript 5.9.3 조합이 포함됩니다. 배포 전 실제 Node 실행 파일과 애플리케이션의 HTTP 파서 의존성을 확인하세요. [0.16.2 보안 업그레이드](/packages/tenancy/migration#upgrade-to-0-16-2)

### 1단계: 설치

기존 앱에서 `interactiveTransactionSupport: true`를 사용한다면 0.16.7에서 먼저 [Prisma 트랜잭션 호출을 변경](/ko/packages/tenancy/#upgrade-to-0-17-0)하세요. Soft Delete 0.7.6을 사용 중이라면 Tenancy 0.18.0 설치 전에 0.7.7로 올리세요. Inbox 0.2.0을 함께 사용한다면 [Inbox 0.2.2로 먼저 업그레이드](/ko/packages/inbox/#tenancy-018)하세요. NestJS 11과 Prisma 7 환경에서 Tenancy `^0.16.2 || ^0.18.0`을 지원합니다.

NestJS 앱에서 PostgreSQL과 Prisma 6 또는 7을 이미 사용한다면 Tenancy만 설치하고 실제 의존성 버전을 확인하세요.

```bash
npm install --save-exact @nestarc/tenancy@0.18.0
npm ls @nestarc/tenancy @nestjs/common @nestjs/core @prisma/client prisma
```

Prisma를 처음 도입한다면 [Prisma 7.10.1용 npm 설정(영문)](/guide/prisma-7#install-the-postgresql-adapter)의 `overrides` 두 항목을 앱의 최상위 `package.json`에 먼저 추가하세요. 기존 설정은 유지합니다. 클라이언트, PostgreSQL 어댑터, CLI를 설치한 뒤 개발 의존성까지 함께 검사하세요.

```bash
npm install --save-exact @nestarc/tenancy@0.18.0 @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1
npm install --save-dev --save-exact prisma@7.10.1
npm install --save-exact pg@8.23.1 dotenv@17.4.1
npm audit --include=dev
```

아래 코드는 Prisma 7의 생성 클라이언트와 `prisma.config.ts`를 사용합니다. 인증 미들웨어와 두 테넌트의 샘플 데이터까지 포함한 앱을 실행하려면 설치한 버전과 같은 태그를 사용하세요. [Prisma 7 설정](/guide/prisma-7) · [v0.18.0 실행 예제](https://github.com/nestarc/nestjs-tenancy/tree/v0.18.0/examples/quickstart)

### 2단계: 테이블에 RLS 활성화 {#enable-rls}

아래 예제는 RLS 정책을 직접 작성합니다. CLI를 쓴다면 [Prisma 스키마로 RLS 정책 생성하기(영문)](/packages/tenancy/installation#_1-enable-rls-on-your-postgresql-tables)를 참고해 대화형 터미널에서 `npx @nestarc/tenancy init`을 실행하고 생성된 SQL을 검토하세요. CI에서는 `tenancy-setup.sql`과 Prisma 스키마가 있는 프로젝트 디렉터리에서 `npx @nestarc/tenancy check`를 실행합니다.

이 예제는 아래 모델과 동일하지만 `tenant_id`만 없고 아직 데이터가 없는 `users` 테이블을 가정합니다. 스키마 소유자 권한으로 tenant 열, 인덱스, RLS를 추가합니다.

```sql
ALTER TABLE users ADD COLUMN tenant_id TEXT NOT NULL;
CREATE INDEX users_tenant_id_idx ON users (tenant_id);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE users FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON users
  USING (tenant_id = current_setting('app.current_tenant', true)::text);

CREATE POLICY tenant_context_guard_users ON users
  AS RESTRICTIVE
  USING (NULLIF(current_setting('app.current_tenant', true), '') IS NOT NULL)
  WITH CHECK (NULLIF(current_setting('app.current_tenant', true), '') IS NOT NULL);
```

같은 테이블을 Prisma 스키마에 노출한 뒤 클라이언트를 다시 생성합니다.

```prisma
model User {
  id       String @id @default(uuid())
  name     String
  tenantId String @map("tenant_id")

  @@index([tenantId], map: "users_tenant_id_idx")
  @@map("users")
}
```

```bash
npx prisma generate
```

Prisma Migrate를 사용한다면 임시 SQL로 실행하지 말고 열, 인덱스, RLS 구문을 하나의 마이그레이션에 함께 넣으세요.

::: warning 기존 운영 데이터가 있는 경우
`ADD COLUMN ... NOT NULL`은 빈 테이블에서만 바로 성공합니다. 기존 테이블은 nullable 열 추가 → 신뢰할 수 있는 tenant 소유권 데이터로 전체 행 backfill → 매핑 검증 → `NOT NULL` 적용 순서로 마이그레이션하세요. 서로 관련 없는 행을 하나의 임시 tenant에 넣으면 안 됩니다.
:::

::: warning
`ENABLE`과 `FORCE`가 모두 필요합니다. `FORCE`가 없으면 테이블 소유자 역할이 RLS를 우회합니다. 자세한 내용은 [멀티테넌시에서 자주 발생하는 5가지 문제](/blog/nestjs-multi-tenancy-pitfalls)를 참고하세요.
:::

### 3단계: 모듈 등록

```typescript
// app.module.ts
import { Module } from '@nestjs/common';
import { TenancyModule } from '@nestarc/tenancy';
import { PrismaService } from './prisma.service';
import { UsersController } from './users/users.controller';
import { UsersService } from './users/users.service';

@Module({
  imports: [
    TenancyModule.forRoot({
      tenantExtractor: 'X-Tenant-Id',
    }),
  ],
  controllers: [UsersController],
  providers: [PrismaService, UsersService],
})
export class AppModule {}
```

::: warning 운영 환경에서는 테넌트 접근 권한을 확인하세요
이 로컬 예제는 요청의 `X-Tenant-Id`를 그대로 사용합니다. 운영 환경에서는 `app.init()` 또는 `app.listen()` 전에 `app.use(authenticate)`를 등록해 호출자를 인증하고, 선택한 테넌트에 접근할 권한을 확인하세요. JWT에서 테넌트를 읽는다면 추출기가 읽을 토큰을 같은 미들웨어에서 검증하세요. [인증 미들웨어 예제](/packages/tenancy/extractors#authentication-before-tenant-extraction) · [헤더와 JWT 교차 검증](/packages/tenancy/lifecycle-hooks#tenant-id-forgery-prevention)
:::

### 4단계: Prisma 확장

```typescript
// prisma.service.ts
import 'dotenv/config';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';
import { TenancyService, createPrismaTenancyExtension } from '@nestarc/tenancy';

@Injectable()
export class PrismaService implements OnModuleInit {
  public readonly client;

  constructor(private readonly tenancyService: TenancyService) {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL!,
    });
    const basePrisma = new PrismaClient({ adapter });
    this.client = basePrisma.$extends(
      createPrismaTenancyExtension(tenancyService, {
        autoInjectTenantId: true,
        // Prisma 필드명을 사용합니다. SQL 열 매핑은 @map("tenant_id")이 처리합니다.
        tenantIdField: 'tenantId',
      }),
    );
  }

  async onModuleInit() {
    await this.client.$connect();
  }
}
```

마이그레이션과 RLS 설정은 스키마 소유자 자격 증명으로 실행하되, 애플리케이션은 별도의 non-owner, non-superuser 역할로 연결합니다. `CREATE ROLE`에는 PostgreSQL `CREATEROLE` 또는 superuser 권한이 필요하므로 데이터베이스 관리자나 프로비저닝 절차에서 역할을 만들고, 마이그레이션 소유자는 그 뒤 GRANT를 적용하세요.

```sql
CREATE ROLE app_user LOGIN PASSWORD 'replace-with-a-secret';
GRANT USAGE ON SCHEMA public TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE users TO app_user;
```

런타임 `DATABASE_URL`은 이 역할을 사용하도록 설정하세요(예: `postgresql://app_user:...@localhost:5432/app`). 실행 중인 애플리케이션에 스키마 소유자 자격 증명을 넣지 마세요.

자격 증명을 분리하려면 `prisma.config.ts`는 `env('MIGRATION_DATABASE_URL')`을 사용하고 위 adapter는 계속 `DATABASE_URL`을 사용하게 하세요. 전자는 스키마 마이그레이션용 소유자 연결이고, 후자는 제한된 런타임 연결입니다.

### 5단계: API 엔드포인트 생성

```typescript
// users/users.service.ts
import { Injectable } from '@nestjs/common';
import { TenancyService } from '@nestarc/tenancy';
import { PrismaService } from '../prisma.service';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenancy: TenancyService,
  ) {}

  findAll() {
    // RLS가 테넌트를 자동 필터링하므로 WHERE 절이 필요하지 않습니다
    return this.prisma.client.user.findMany();
  }

  create(name: string) {
    const tenantId = this.tenancy.getCurrentTenantOrThrow();
    return this.prisma.client.user.create({ data: { name, tenantId } });
  }
}
```

Prisma가 생성한 `UserCreateInput`에서는 `tenantId`가 여전히 필수이므로 요청 본문에서 받지 않고 해석된 tenant context 값을 전달합니다. 확장은 런타임에 같은 필드를 다시 덮어써 본문을 통한 위조를 막고 bulk write 경로도 보호합니다. 운영 환경에서는 앞서 설명한 대로 이 context를 인증하거나 교차 검증하세요.

```typescript
// users/users.controller.ts
import { Body, Controller, Get, Post } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Post()
  create(@Body('name') name: string) {
    return this.usersService.create(name);
  }
}
```

### 6단계: 확인

```bash
# tenant A 사용자 생성
curl -X POST http://localhost:3000/users \
  -H "X-Tenant-Id: 550e8400-e29b-41d4-a716-446655440000" \
  -H "Content-Type: application/json" \
  -d '{"name": "Alice"}'

# tenant B 사용자 생성
curl -X POST http://localhost:3000/users \
  -H "X-Tenant-Id: 123e4567-e89b-42d3-a456-426614174000" \
  -H "Content-Type: application/json" \
  -d '{"name": "Bob"}'

# tenant A에서는 Alice만 조회됩니다
curl http://localhost:3000/users \
  -H "X-Tenant-Id: 550e8400-e29b-41d4-a716-446655440000"
# => [{"id":"<uuid>","name":"Alice","tenantId":"550e8400-e29b-41d4-a716-446655440000"}]

# tenant B에서는 Bob만 조회됩니다
curl http://localhost:3000/users \
  -H "X-Tenant-Id: 123e4567-e89b-42d3-a456-426614174000"
# => [{"id":"<uuid>","name":"Bob","tenantId":"123e4567-e89b-42d3-a456-426614174000"}]
```

RLS 정책과 애플리케이션 역할을 위와 같이 구성하면 PostgreSQL이 애플리케이션의 수동 `WHERE` 절 없이 현재 테넌트로 쿼리를 필터링합니다.

## 다음 단계

### 에이전트에 역할 변경 위임하기

Tenancy와 [Actions 0.2.0](/ko/packages/actions/)을 함께 쓴다면 승인 권한을 회수한 뒤 다시 부여해도 [기존 승인으로 실행하지 못하게 설정](/ko/packages/actions/#approval-binding)할 수 있습니다. 같은 요청을 재시도할 때는 업무 키를 유지하고, 응답을 받지 못했다면 `actionId`로 결과를 조회하세요.

- [Tenancy](/ko/packages/tenancy/)를 사용하는 워커는 권한을 확인한 테넌트와 저장된 작업의 테넌트를 대조하고 기존 Prisma 트랜잭션에 연결합니다.
- 위의 `/users` 예제는 `app.current_tenant`를 사용합니다. Actions의 Prisma 예제를 적용할 때는 Tenancy의 `dbSettingKey`와 업무 테이블의 RLS 정책에서 모두 액션 원장과 같은 `nestarc.tenant_id`를 사용하세요.
- [Idempotency 1.2.0](/ko/packages/idempotency/)은 같은 HTTP 요청에 접수 번호를 다시 돌려줄 수 있습니다. HTTP 키가 바뀌어도 업무가 중복되지 않도록 명령 기록을 데이터베이스에 보관하세요.
- [Audit Log 0.9.1](/ko/packages/audit-log/)으로 실행 주체와 변경 내용을 기록하고, [Outbox 0.5.0](/ko/packages/outbox/)으로 커밋 후 전달할 이벤트를 같은 트랜잭션에 저장합니다.

Actions의 NestJS 요구사항은 `^11.2.8` 또는 `^12.0.1`입니다. Idempotency 1.2.0도 함께 쓴다면 NestJS 12의 하한은 **12.7.2**입니다.

[Actions 0.2.0의 패키지 통합 검사](https://github.com/nestarc/actions/blob/v0.2.0/test/consumers/README.md)는 Tenancy 0.16.7, Idempotency 1.1.0, Audit Log 0.9.1, Outbox 0.5.0을 NestJS 11.2.8과 12.7.2에 함께 설치해 검증합니다. Inbox 0.2.0을 포함한 데이터베이스 복구 예제는 NestJS 11에서 실행합니다. Inbox 0.2.0의 선택적 Tenancy 의존성 범위는 `^0.16.2`입니다.

### 다른 도입 예제

- [Pagination 0.4.0으로 목록 나눠 보기](/ko/packages/pagination/) — 앞에서 만든 `/users` API에 정렬과 필터를 추가할 때는 테넌트별로 격리된 `this.prisma.client.user`를 전달하세요.
- [삭제·복구와 감사 기록을 같은 트랜잭션에 저장하기(영문)](/guide/prisma-extension-chaining) — NestJS 10·11과 Prisma 6·7에서 Tenancy 0.18.0, Audit Log 0.9.1, Soft Delete 0.7.7을 함께 사용합니다. `withAuditTransaction()`에 `tenancyTransactionCallback()`을 전달해 같은 트랜잭션에 테넌트를 설정하세요.
- [테넌트 추출기](/packages/tenancy/extractors) — 헤더, 서브도메인, JWT, 커스텀 전략
- [라이프사이클 훅](/packages/tenancy/lifecycle-hooks) — 테넌트 해석 이벤트 처리
- [RBAC](/packages/rbac/) — 테넌트 인식 역할, 권한, 리소스 범위 guard
- [트랜잭셔널 인박스](/ko/packages/inbox/) — 웹훅·broker 재전달의 중복 DB 변경 방지와 장애 복구
- [테넌트별 RAG 문서 검색](/ko/packages/rag/) — 사용자가 읽을 수 있는 문서에서 답변에 인용할 구절 찾기
- [한국어 핵심 가이드](/ko/packages/) · [전체 SaaS 패키지의 상태와 버전 비교(영문)](/packages/)
- [멀티테넌트 SaaS 처음부터 구축하기](/guide/multi-tenant-saas) — 전체 튜토리얼

`@nestarc/mcp-guard`는 같은 npm 스코프로 배포되지만 NestJS SaaS 모듈과 분리된 도구입니다. MCP 서버와 클라이언트 설정 파일을 정적으로 검사하려면 [mcp-guard](/tools/mcp-guard/)를 참고하세요.
