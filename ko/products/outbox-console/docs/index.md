---
title: NestJS에 Nestarc Outbox Console 설치하기
description: "비공개 배포 파일의 체크섬을 검증하고 PostgreSQL과 기존 로그인 세션을 연결한 뒤 스테이징에서 실패 이벤트 한 건을 복구하고 작업 이력을 확인합니다."
---

<script setup>
import ConsoleActions from '../../../../.vitepress/theme/components/ConsoleActions.vue'
</script>

# NestJS에 Nestarc Outbox Console 설치하기

이 안내는 **1.0.0-rc.1** 기준입니다. 기존 NestJS 11 앱이 `/admin/outbox`에서 콘솔 화면을, `/admin/outbox/api/v1`에서 JSON API를 제공합니다. 콘솔은 앱의 로그인 세션과 기존 Outbox 워커를 사용합니다.

**Express**, **PostgreSQL**, [`@nestarc/outbox` 0.4.1](/ko/packages/outbox/)을 사용하는 스테이징 앱에서 시작하세요. 테스트용 고객사 한 곳, 재처리 담당자 계정과 조회 전용 계정, 테스트 이벤트 한 건을 준비합니다. 이벤트는 중복 전달돼도 문제가 없는 테스트 환경으로 보내세요.

## 1. 배포 파일 확인과 설치

먼저 <ConsoleActions page="docs" />에서 같은 버전의 비공개 `.tgz` 파일과 `SHA256SUMS`를 받아 한 폴더에 둡니다. 이 예시에서는 앱 루트 아래의 `vendor/outbox-console/`을 사용합니다. 해당 폴더에서 운영체제에 맞는 명령을 실행하세요.

::: code-group
```sh [macOS]
shasum -a 256 -c SHA256SUMS
```

```sh [Linux]
sha256sum -c SHA256SUMS
```
:::

설치할 파일 이름 옆에 `OK`가 표시될 때만 진행하세요. 검증에 실패하면 배포 경로에서 두 파일을 다시 받습니다. **앱 루트**로 돌아와 아래 명령을 실행합니다. 이미 `pg@8`을 사용 중이라면 설치 명령에서 `pg@8`을 생략하세요.

```sh
npm ls @nestarc/outbox
npm install ./vendor/outbox-console/nestarc-outbox-console-nestjs-1.0.0-rc.1.tgz pg@8
```

배포 파일은 비공개 저장소에 보관합니다. CI에서 `npm ci`를 실행하기 전에 잠금 파일에 기록된 경로에 배포 파일을 준비하세요.

## 2. 재처리 이력 테이블 생성

이력 데이터베이스에 접속할 배포용 계정의 연결 문자열을 `CONSOLE_MIGRATION_DATABASE_URL`에 설정합니다. 앱 루트에서 패키지에 포함된 마이그레이션을 실행하세요.

```sh
psql -X -v ON_ERROR_STOP=1 --dbname="$CONSOLE_MIGRATION_DATABASE_URL" \
  --file=node_modules/@nestarc/outbox-console-nestjs/sql/001-console-history.sql
```

스키마와 테이블 소유자 계정으로 앱 실행에 필요한 권한을 부여합니다. 아래 `console_runtime`은 앱의 이력 연결 풀이 사용하는 PostgreSQL 역할 이름으로 바꾸세요.

```sql
GRANT USAGE ON SCHEMA nestarc_outbox_console TO console_runtime;
GRANT SELECT, INSERT (tenant_id, actor_id, request_id, event_id, reason),
      UPDATE (outcome, completed_at)
ON TABLE nestarc_outbox_console.retry_requests TO console_runtime;
```

같은 데이터베이스에 쓰기가 가능한 자동 커밋 방식의 `pg.Pool`을 연결합니다. 호스트 앱이 풀을 생성하고 종료 시 닫습니다. 재배포할 때도 이력을 보존하세요. 이력 행을 삭제하면 해당 요청 ID의 중복 실행을 막는 기록도 사라집니다.

## 3. 호스트 세션과 워커 연결

아래 `HostOperationsModule`과 `HostOperations`는 호스트 앱에 맞게 교체할 예시입니다. 모듈에서 호스트 제공자를 내보내고, 이미 구성한 Outbox 모듈의 `OutboxTenantAdminService`를 팩터리에 주입할 수 있도록 연결하세요.

```ts
import { Module } from '@nestjs/common'
import { OutboxTenantAdminService } from '@nestarc/outbox'
import { OutboxConsoleModule, type OutboxConsoleOptions } from '@nestarc/outbox-console-nestjs'
import { HostOperations, HostOperationsModule } from './host-operations.module'

@Module({
  imports: [
    OutboxConsoleModule.registerAsync({
      imports: [HostOperationsModule],
      inject: [HostOperations, OutboxTenantAdminService],
      useFactory: (host: HostOperations, outbox: OutboxTenantAdminService): OutboxConsoleOptions => ({
        origin: host.publicOrigin,
        database: host.historyPool,
        outbox,
        resolveSession: request => host.resolveConsoleSession(request),
        loginPath: '/login',
        retryableEventTypes: [],
      }),
    }),
  ],
})
export class AppModule {}
```

- `origin`에는 브라우저에서 접속하는 주소의 프로토콜, 호스트 이름과 필요한 경우 포트까지 지정합니다. 리버스 프록시 뒤에서도 외부 접속 주소를 사용합니다. `loginPath`에는 같은 출처의 로그인 경로를 설정합니다.
- 매 요청마다 호스트 세션을 확인합니다. 세션이 없거나 만료되면 `null`을 반환합니다. 유효하면 고정된 작업자 ID와 현재 고객사별 권한을 `{ actorId, tenants: [{ id, name, canRetry }] }` 형태로 반환합니다. 조회 전용 계정에는 `canRetry: false`를 지정합니다.
- 처음에는 `retryableEventTypes`를 비워 두고 조회부터 확인하세요. 핸들러와 수신 시스템이 중복 전달을 처리할 수 있는 이벤트만 정확한 유형 이름으로 추가합니다.

호스트가 전역 접두사를 사용한다면 앱 시작 코드에서 기존 예외 목록에 콘솔 예외를 추가합니다.

```ts
import { OUTBOX_CONSOLE_API_PREFIX_EXCLUSION } from '@nestarc/outbox-console-nestjs'

app.setGlobalPrefix('api', { exclude: [OUTBOX_CONSOLE_API_PREFIX_EXCLUSION] })
```

호스트에 로그인한 뒤 `GET /admin/outbox/api/v1/context` 응답의 `connection` 값이 `"ready"`이고 허용된 고객사 목록이 맞는지 확인합니다. 호스트가 컨트롤러 응답을 공통 형식으로 감싸더라도 콘솔 API의 JSON은 그대로 유지하세요.

## 4. 스테이징에서 이벤트 한 건 복구

1. 조회 전용 계정으로 `/admin/outbox`를 열고 테스트 고객사를 선택합니다. 실패 이벤트를 열람할 수 있고 재처리 요청은 할 수 없는지 확인합니다.
2. 테스트 실패 원인을 해결합니다. `retryableEventTypes`에 해당 이벤트의 정확한 유형 이름을 추가하고 앱을 다시 배포합니다. `canRetry: true`인 담당자 계정으로 로그인합니다.
3. `FAILED` 이벤트를 열고 고객사, 이벤트 ID와 유형을 대조합니다. **재처리 요청**을 눌러 사유를 1~500자로 입력한 뒤 한 번만 제출하고 요청 ID를 기록합니다.
4. **재처리 접수**(`applied`)는 대기열에 들어갔다는 뜻입니다. 상세를 새로고침해 워커 상태를 확인하세요. `SENT`는 워커가 처리 또는 발행을 마쳤다는 뜻입니다. 이후 업무 결과는 수신 시스템에서 확인합니다.
5. **작업 이력**의 작업자, 시각, 사유, 요청 ID와 접수 결과를 대조합니다. 호스트를 재시작한 뒤 조회 전용 계정으로 이벤트 ID 전체를 검색합니다. 같은 이력이 보이는지, 기존 호스트 경로도 동작하는지 확인합니다.

::: warning 응답을 받지 못했을 때
`202 unconfirmed`가 표시되거나 응답이 끊기면 원래 요청한 계정으로 같은 고객사를 선택하세요. **확인 필요 → 내 재처리 요청 조회**에 원래 **요청 ID**를 입력합니다. 기록이 늦게 보일 수 있으므로 결과가 불확실할 때는 다시 제출하지 마세요. 운영 담당자와 함께 워커와 수신 시스템의 처리 기록을 대조합니다.
:::

## 문제 해결과 지원

| 증상 | 확인할 항목 |
| --- | --- |
| `unconfigured` | 모듈을 기본으로 가져오면 미연결 화면이 표시됩니다. 3단계의 연결 설정을 확인하세요. |
| `401` 또는 `403` | 다시 로그인하세요. 재처리가 거절되면 고객사별 권한, 허용 유형과 프록시가 전달한 출처를 확인하세요. |
| 컨텍스트 조회 시 HTML 또는 `404` 반환 | 프록시 경로와 전역 접두사 예외 설정을 확인하세요. |
| `503 UNAVAILABLE` | 응답에 `error.diagnostic`이 있으면 확인하세요. `HISTORY_*`는 마이그레이션, 권한과 쓰기 가능한 연결 풀을, `OUTBOX_*`는 고객사별 관리 서비스와 데이터베이스 연결을 점검합니다. |

설치한 패키지의 `README.md`에는 업그레이드와 복구 절차가, `OPERATIONS.ko.md`에는 운영자 안내가, `example/README.md`에는 로컬 예제 실행 방법이 있습니다.

[Nestarc 고객 지원](/ko/support/?product=outbox-console)에 문의할 때는 콘솔과 호스트 버전, 실패한 단계, HTTP 상태와 진단 코드만 정리해 주세요. 인증 정보, 개인정보, 이벤트 원문과 원본 로그는 제외하세요.

[Outbox Console 소개](/ko/products/outbox-console/?src=docs) · [English installation guide](/products/outbox-console/docs/)
