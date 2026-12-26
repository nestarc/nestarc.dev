---
title: NestJS와 Prisma로 목록 API에 페이지네이션 적용하기
description: "@nestarc/pagination 0.4.0으로 목록을 페이지 번호나 커서로 조회하세요. NestJS 12 설정, Prisma 확장 클라이언트 사용법과 countQuery 변경 사항을 설명합니다."
---

# NestJS와 Prisma로 목록 API에 페이지네이션 적용하기

`@nestarc/pagination` **0.4.0**은 NestJS의 목록 조회 요청을 Prisma 쿼리로 바꾸고 결과(`data`), 페이지 정보(`meta`), 이동 링크(`links`)를 반환합니다. 원하는 페이지 번호로 바로 이동하는 관리 화면에는 오프셋 방식을, 목록을 이어 보는 피드에는 커서 방식을 사용하세요.

## 설치하기

Prisma를 쓰는 NestJS 앱에서 다음 명령으로 설치하고 실제 의존성 버전을 확인하세요.

```bash
npm install --save-exact @nestarc/pagination@0.4.0
npm ls @nestarc/pagination @nestjs/common @nestjs/core @prisma/client
```

NestJS 10·11 또는 `^12.0.1`, Prisma 5·6·7을 지원합니다. `reflect-metadata`와 `rxjs`도 필요합니다. [NestJS 12 예제](https://github.com/nestarc/nestjs-pagination/blob/v0.4.0/test/nest12/app/check.ts)에서는 다음과 같이 설정합니다.

- `@nestjs/common`, `@nestjs/core`와 HTTP 어댑터의 버전을 맞춥니다.
- TypeScript의 `module`과 `moduleResolution`을 `NodeNext`로 지정하고 `experimentalDecorators`와 `emitDecoratorMetadata`를 켭니다.
- OpenAPI 문서를 생성할 때는 `@nestjs/swagger` 12를 설치합니다.

## 필터를 유지하며 다음 페이지 조회하기

숫자 기본 키 `id`와 문자열 `category`를 가진 `Item` 모델을 가정합니다. 아래 컨트롤러는 기존 앱의 `PrismaService`가 제공하는 `item`을 사용합니다. 컨트롤러를 등록한 모듈의 `imports`에 `PaginationModule.forRoot({ maxLimit: 2, withTotalCount: true })`를 추가하세요.

```ts
import { Controller, Get } from '@nestjs/common';
import { Paginate, PaginateService, type PaginateQuery } from '@nestarc/pagination';
import { PrismaService } from './prisma.service.js';
import type { Item } from './generated/client.js';

@Controller('items')
export class ItemsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pages: PaginateService,
  ) {}

  @Get()
  list(@Paginate() query: PaginateQuery) {
    return this.pages.paginate<Item>(query, this.prisma.item, {
      paginationType: 'cursor',
      cursorStrategy: 'keyset',
      cursorColumns: ['id'],
      sortableColumns: ['id'],
      defaultSortBy: [['id', 'ASC']],
      filterableColumns: { category: ['$eq'] },
    });
  }
}
```

카테고리가 `a`인 항목의 ID가 0, 2, 4라면 `GET /items?limit=20&filter.category=$eq:a` 요청으로 다음 결과를 확인할 수 있습니다.

1. 모듈의 `maxLimit`이 적용되어 첫 페이지에는 ID 0과 2만 나옵니다. 필터에 맞는 전체 건수인 `meta.totalItems`는 3입니다.
2. 응답의 `links.next`를 따라가면 ID 4가 나옵니다. 마지막 페이지이므로 이번 응답의 `links.next`는 `null`입니다.
3. 두 번째 응답의 `links.previous`를 따라가면 ID 0과 2가 처음과 같은 순서로 나옵니다.

정렬 조건과 필터를 그대로 유지하세요. 커서를 직접 전달할 때는 `after`와 `before` 중 하나만 사용합니다. 둘 다 보내거나 허용하지 않은 `filter.id`를 사용하면 HTTP 400을 반환합니다.

생성 시각이 같은 행이 있다면 [키셋 커서(영문)](/packages/pagination/offset-vs-cursor#keyset-cursors-for-non-unique-ordering)에 `createdAt`과 고유한 `id`를 함께 지정하세요. 정렬 열은 `null`이 없어야 합니다. 응답의 `data`에서 제외한 열도 정렬에 사용하면 커서에 값이 들어갑니다. 기본 커서는 Base64url로 인코딩하므로 클라이언트에 공개해도 되는 열만 허용하세요.

## 0.4.0으로 업그레이드하기 {#upgrading-to-0-4-0}

0.4.0부터 NestJS 12를 지원합니다. 독립 함수 `paginate()`와 주입받은 `PaginateService` 모두 Prisma `$extends`로 확장한 클라이언트의 모델을 받을 수 있습니다. 모듈에 등록한 기본값은 `PaginateService`에만 적용됩니다.

사용자 정의 `countQuery`의 반환 타입은 `Promise<number>`입니다. 콜백에서 `delegate.count({ where })`를 호출하면 목록과 같은 조건으로 건수를 집계합니다. 이제 `where`가 필수이고 `select`를 전달할 수 없습니다. 필드별 집계가 필요하면 앱의 Prisma 클라이언트로 같은 테넌트 범위와 필터를 적용해 집계하고 필요한 숫자 하나를 반환하세요.

```ts
import { paginate } from '@nestarc/pagination';
import type { Item } from './generated/client.js';

// extended는 prisma.$extends(...)의 반환값입니다.
const page = await paginate<Item>({ path: '/items' }, extended.item, {
  sortableColumns: ['id'],
  where: { category: 'a' },
  countStrategy: 'custom',
  countQuery: ({ delegate, where }) => delegate.count({ where }),
});
```

전체 건수만 필요하다면 `countStrategy: 'exact'`를 사용하세요. 커서 위치와 관계없이 기본 조건, 필터, 검색에 맞는 모든 행을 셉니다. 오프셋 방식에서 전체 건수가 필요 없다면 `countStrategy: 'none'`으로 설정하세요. 이때 `links.last`는 항상 `null`이며, `links.next`가 `null`이 될 때까지 목록을 이어서 조회합니다.

[0.4.0 업그레이드 안내(영문)](/packages/pagination/installation#upgrading-to-0-4-0) · [사용자 목록 만들기(영문)](/guide/pagination-quick-start) · [필터와 정렬(영문)](/packages/pagination/filters-sorting) · [변경 이력](https://github.com/nestarc/nestjs-pagination/blob/v0.4.0/CHANGELOG.md)
