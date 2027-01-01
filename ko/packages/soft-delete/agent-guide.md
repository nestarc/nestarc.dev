---
title: "NestJS와 Prisma 소프트 삭제 도입 가이드"
description: "NestJS와 Prisma로 휴지통을 만들 때 직접 구현과 @nestarc/soft-delete를 비교합니다. 관리자 복원, 삭제자 기록, 댓글 연쇄 복원의 범위를 확인하세요."
---

# NestJS와 Prisma 소프트 삭제 도입 가이드

여러 모델에 휴지통, 복원, 보존 기한을 공통으로 적용한다면 `@nestarc/soft-delete@0.7.7`을 검토하세요. 글을 복원할 때 앞서 따로 지운 댓글을 절대 되살리면 안 된다면 **연쇄 복원을 끄세요**. 부모의 삭제 시각을 기준으로 ±1초 안에 지운 댓글까지 복원될 수 있습니다.

[버전별 도입 조건(JSON)](/adoption/v1/soft-delete/0.7.7.json) · [배포본의 의존성 명세](https://github.com/nestarc/nestjs-soft-delete/blob/v0.7.7/package.json) · [English](/packages/soft-delete/agent-guide)

## 휴지통 예제 실행 {#try-it}

[휴지통 예제](/examples/soft-delete-0.7.7.zip)를 내려받고 다운로드 폴더에서 터미널을 여세요. 예제는 Node.js 24.23.0과 npm 11.21.3으로 실행하세요. 아래 주소를 `localhost` 또는 `127.0.0.1`에 준비한 일회용 PostgreSQL 데이터베이스 주소로 바꾸세요. 스키마를 만들 수 있는 계정을 사용하고 URL 쿼리 매개변수는 빼세요.

```sh
unzip soft-delete-0.7.7.zip
cd examples/trash-bin
export DATABASE_URL='postgresql://test:test@127.0.0.1:5432/soft_delete_test'
npm ci --strict-peer-deps
npm test
```

세 가지 테스트에서 비로그인 삭제 요청(401), 일반 조회 결과, `deletedBy` 기록, 일반 회원의 접근 차단(403), 관리자 복원, 30일 보존 기한에 따른 영구 삭제를 확인합니다. 예제는 `Article` 모델 하나만 사용하며 연쇄 삭제는 꺼져 있습니다.

## 직접 구현과 패키지 비교 {#compare}

| 필요한 동작 | 선택 기준 |
| --- | --- |
| 한 테이블의 몇 가지 조회에만 적용 | 저장소에서 `deletedAt`을 기록하고 일반 조회에서 지운 행을 제외하세요. 기존 코드가 아래 검사를 통과한다면 그대로 유지해도 됩니다. |
| 여러 모델에서 조회 필터, 관리자 휴지통, 복원을 공유 | 한 모델에 확장을 시험 적용하세요. 권한 검사, 작업 일정과 보존 기한은 앱에서 관리합니다. |
| `include`나 `select`로 가져온 댓글에서도 삭제한 항목 제외 | 다건 관계 조회에 Prisma 스키마 메타데이터(DMMF)를 제공하고 [`relationFilters: true`](/packages/soft-delete/relation-filters)를 설정하세요. 단건 관계와 중첩 쓰기는 별도로 처리하세요. |
| 같은 작업에서 삭제한 행만 정확히 복원 | 앱의 트랜잭션에서 삭제 작업 ID를 함께 저장하세요. [연쇄 복원](/packages/soft-delete/cascade)으로는 글보다 0.5초 먼저 따로 지운 댓글도 살아날 수 있습니다. |

## 설치 전 호환성 확인 {#install}

```sh
node --version
npm ls @nestjs/common @nestjs/core @prisma/client prisma
```

Soft Delete 0.7.7은 NestJS 10·11과 Prisma 5·6·7을 지원합니다. NestJS 12, Tenancy 0.17.x, Audit Log 0.9.0 중 하나라도 사용한다면 설치를 보류하세요. 기존 잠금 파일을 보존하고 의존성 검사를 유지하세요.

[테넌트별 감사 기록](/packages/soft-delete/installation#atomic-audit-lifecycle)이 필요하다면 Tenancy 0.18.0과 Audit Log 0.9.1을 함께 사용하세요. 이 조합에는 Node.js `^22.23.4 || ^24.22.1`, NestJS 10·11, Prisma 6·7이 필요합니다. 두 패키지는 선택 사항입니다. 이미 연동한 앱이라면 [Soft Delete부터 업그레이드하세요](/packages/soft-delete/installation#upgrade-to-0-7-7).

호환되는 기존 앱에서는 패키지만 추가하세요. 새 프로젝트는 [NestJS 11과 Prisma 7 버전을 고정한 설치 예제](/packages/soft-delete/installation#new-project)를 따르세요.

```sh
npm install --save-exact --strict-peer-deps @nestarc/soft-delete@0.7.7
npm ls @nestarc/soft-delete @nestjs/common @nestjs/core @prisma/client
```

1. 별도 테스트 DB에서 [단일 모델 예제](/packages/soft-delete/installation#quick-start)를 따라 `NULL`을 허용하는 `deletedAt`과 필요에 따라 `deletedBy`를 추가하세요. 삭제한 계정의 이메일 재사용 여부도 결정하세요.
2. 조회와 삭제, `SoftDeleteModule`에 같은 확장 클라이언트를 주입하세요. 원본 Prisma 클라이언트의 `delete()`는 행을 영구 삭제합니다. 직접 작성한 SQL과 중첩 쓰기는 별도로 확인하세요.
3. 휴지통 목록과 복원 API에는 앱의 관리자 권한 검사를 적용하세요. `@OnlyDeleted()`는 조회 필터만 바꿉니다. `actorExtractor`를 쓰려면 패키지 미들웨어보다 먼저 사용자를 인증하세요. 가드에서 처음 `req.user`를 설정하면 삭제자가 기록되지 않을 수 있습니다. 복원하면 `deletedBy`가 비워집니다.

## 휴지통 복원 확인 {#verify}

먼저 연쇄 삭제와 감사 연동을 끄세요. NestJS 통합 테스트에서 활성 `User` 한 명을 만든 뒤 해당 ID와 예제의 `prisma`, `softDelete` 서비스로 확인합니다.

```ts
const where = { id: userId }
const count = () => prisma.client.user.count({ where })
expect(await count()).toBe(1)
await prisma.client.user.delete({ where })
expect(await count()).toBe(0)
expect(await softDelete.onlyDeleted(count)).toBe(1)
await softDelete.restore('User', where)
expect(await count()).toBe(1)
expect(await softDelete.onlyDeleted(count)).toBe(0)
```

일반 사용자가 휴지통과 복원 API에 접근할 수 없는지 HTTP 요청으로 확인하고 복원 전에 `deletedBy`를 검사하세요. 연쇄 복원을 검토할 때는 글보다 0.5초와 3초 먼저 삭제한 댓글을 준비합니다. 복원 후 실제 행과 중첩 조회 결과를 각각 확인하세요. [영구 삭제](/packages/soft-delete/restore-purge)를 예약하기 전에는 보존 기한 직전과 직후의 행, 외래 키 동작을 점검하세요.

테넌트별 감사 기록을 활성화했다면 삭제와 복원에 쓰는 클라이언트의 `withAuditTransaction()`에 `tenancyTransactionCallback()`을 전달하세요. 테스트 DB에서 다른 테넌트의 행을 삭제하려고 했을 때 해당 행과 감사 기록이 모두 그대로인지 확인하세요.

## 도입 결정과 되돌리기 {#rollback}

정확한 버전, 조회 건수, 권한 검사 결과, 미지원 동작을 기록하세요. 필수 검사에 실패하면 기존 구현을 유지하세요. 배포를 되돌릴 때는 영구 삭제 작업과 쓰기를 중단하고 이전 잠금 파일을 복구하세요. 삭제된 행을 계속 숨기는 조회 경로를 배포하고 복구가 끝날 때까지 삭제 표시를 보존하세요. 이미 영구 삭제한 행은 백업에서 복구해야 합니다.
