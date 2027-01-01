---
title: "Configure NestJS Pagination with Prisma"
description: "Install @nestarc/pagination 0.4.0, configure NestJS 12 and Prisma, and update custom counts for extended model delegates."
---

# Installation

For an existing NestJS project using PostgreSQL and Prisma 7, apply the [Prisma 7.10.1 npm overrides](/guide/prisma-7#install-the-postgresql-adapter) before installing.

```bash
npm install --save-exact --strict-peer-deps @nestarc/pagination@0.4.0 \
  @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 pg@8.23.1
npm install --save-dev --save-exact --strict-peer-deps prisma@7.10.1
```

Use matching `@nestjs/common` and `@nestjs/core` versions in `^10.0.0 || ^11.0.0 || ^12.0.1`, plus `@prisma/client` 5/6/7, `reflect-metadata` and `rxjs`. For an existing Prisma 5 or 6 project, install only `@nestarc/pagination@0.4.0` alongside your current client.

Prisma 7 is the primary development and CI target. For a direct PostgreSQL connection, install `@prisma/adapter-pg` and `pg`, configure the `prisma-client` generator and `prisma.config.ts`, and import from your generated output. See [Prisma 7 Setup](/guide/prisma-7).

## Upgrading to 0.4.0 {#upgrading-to-0-4-0}

Both `paginate()` and `PaginateService.paginate()` now accept model delegates from Prisma `$extends` clients. Pass the model, such as `extended.product`, to keep the extension active for both reads and counts.

### Update custom counts

A custom `countQuery` returns a `Promise<number>`. The callback’s `delegate.count()` signature now requires `where` and excludes `select`. Pass the supplied `where` to count the same filtered results as the page. If you already call `delegate.count({ where })`, you can keep that callback.

This example uses a generated `Product` model with an `id` and a `category`. The extension records how often Prisma runs the count.

```typescript
import { paginate } from '@nestarc/pagination';
import type { PrismaClient, Product } from './generated/prisma/client.js';

export async function listBooks(prisma: PrismaClient) {
  let counts = 0;
  const extended = prisma.$extends({
    query: {
      product: {
        count({ args, query }) {
          counts++;
          return query(args);
        },
      },
    },
  });

  const page = await paginate<Product>({ path: '/books', limit: 20 }, extended.product, {
    sortableColumns: ['id'],
    defaultSortBy: [['id', 'ASC']],
    where: { category: 'books' },
    countStrategy: 'custom',
    countQuery: ({ where, delegate }) => delegate.count({ where }),
  });

  return { page, counts };
}
```

The example runs one count. For a plain total, `countStrategy: 'exact'` already does this. If you need field-level counts, call the typed Prisma model directly with the same scope and filters, then return a single number from `countQuery`. Keep any tenant or access restrictions on both paths.

### NestJS 12 setup

Use `^12.0.1` for both NestJS core packages and match the HTTP adapter version. Set TypeScript `module` and `moduleResolution` to `NodeNext`, enable `experimentalDecorators` and `emitDecoratorMetadata`, and install [Swagger 12](./swagger) if you use OpenAPI decorators. NestJS 10 and 11 remain supported.

The [packed-package checks](https://github.com/nestarc/nestjs-pagination/tree/v0.4.0/test/nest12) exercise NestJS 12.0.1 and 12.7.6 on Node.js 24 with Prisma 7.10.1, PostgreSQL and Swagger 12.2.0. They compile strict ESM applications, verify the generated OpenAPI schema and follow filtered keyset links in both directions over HTTP. See the [0.4.0 changelog](https://github.com/nestarc/nestjs-pagination/blob/v0.4.0/CHANGELOG.md).

## Upgrading to 0.3.2

Version 0.3.2 includes the 0.3.1 keyset fixes and corrects offset navigation when totals are omitted. The [published release changelog](https://github.com/nestarc/nestjs-pagination/blob/09b8cf8cb7aea22b5ad7a603404d6c41fcd2f14a/CHANGELOG.md) records the source and migration details.

- With `countStrategy: 'none'`, offset pagination fetches one extra row to decide whether `links.next` exists and returns at most the requested limit. `totalItems` and `totalPages` are omitted, and `links.last` is always `null`. Its public TypeScript type is now `string | null`; check it before rendering or following a last-page link.
- Keyset `before` requests return the immediately preceding page in the requested order. Cursors include every effective sort column; restart from the first page if a saved older cursor lacks a sort value. Send only one of `after` or `before` per request; supplying both returns HTTP 400.
- Keyset exact/custom totals describe the entire result set matching the base conditions, filters, and search, rather than the rows remaining after the cursor. Calls through `PaginateService` now apply module-level `withTotalCount`; override it per endpoint with `withTotalCount: false` or `countStrategy: 'none'` when totals are unnecessary.

The unused `withLinks` and `fieldNamingStrategy` module options are deprecated. Links remain included and metadata remains camelCase. The [benchmark measurements](./benchmark) cover version 0.3.0.

## Module Options

### forRoot

```typescript
PaginationModule.forRoot({
  defaultLimit: 20,
  maxLimit: 100,
  defaultPaginationType: 'offset',
  defaultSortBy: [['createdAt', 'DESC']],
})
```

### forRootAsync

```typescript
PaginationModule.forRootAsync({
  imports: [ConfigModule],
  useFactory: (config: ConfigService) => ({
    defaultLimit: config.get('PAGINATION_DEFAULT_LIMIT', 20),
    maxLimit: config.get('PAGINATION_MAX_LIMIT', 100),
  }),
  inject: [ConfigService],
})
```

## PaginateService

`PaginateService` merges module options, `@PaginateDefaults` metadata, and per-endpoint config (highest priority wins):

```typescript
@Controller('users')
export class UserController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly paginateService: PaginateService,
  ) {}

  @Get()
  @PaginateDefaults({ defaultLimit: 10, maxLimit: 50 })
  async findAll(@Paginate() query: PaginateQuery) {
    return this.paginateService.paginate(
      query,
      this.prisma.user,
      { sortableColumns: ['id', 'name', 'createdAt'] },
      this.findAll,
    );
  }
}
```

Priority: `config` (per-endpoint) > `@PaginateDefaults` (per-handler) > `forRoot()` (global)

Pass the decorated handler as the fourth argument when using `@PaginateDefaults`, as above. Module defaults apply only through the injected service; calling the standalone function does not read Nest's module configuration.

## PaginateConfig

```typescript
const config: PaginateConfig<User> = {
  // Required
  sortableColumns: ['id', 'name', 'email', 'createdAt'],

  // Sorting
  defaultSortBy: [['createdAt', 'DESC']],
  nullSort: 'last',

  // Search
  searchableColumns: ['name', 'email'],

  // Filtering
  filterableColumns: {
    role: ['$eq', '$in'],
    age: ['$gt', '$gte', '$lt', '$lte'],
    createdAt: ['$gte', '$lte', '$btw'],
  },

  // Relations (Prisma include)
  relations: { profile: true },

  // Column selection (Prisma select)
  select: ['id', 'name', 'email'],

  // Pagination
  paginationType: 'offset',     // 'offset' | 'cursor'
  cursorColumn: 'id',            // default: 'id'
  cursorStrategy: 'prisma',      // 'prisma' | 'keyset'
  defaultLimit: 20,
  maxLimit: 100,
  withTotalCount: false,         // cursor mode: include total count
  countStrategy: 'exact',        // 'exact' | 'none' | 'custom'; takes precedence

  // Base where condition
  where: { isActive: true },
};
```

> When both `select` and `relations` are set, relations are merged into the select object to avoid Prisma's include/select conflict.

An explicit `countStrategy` takes precedence over `withTotalCount`. Without one, offset requests count by default; cursor requests count only when `withTotalCount` is enabled. Use `countStrategy: 'none'` for count-free traversal or `countStrategy: 'custom'` with a `countQuery` callback for application-owned totals. For non-unique sorting, follow the [keyset configuration](./offset-vs-cursor#keyset-cursors-for-non-unique-ordering) and include a unique tie-breaker.

## Standalone Usage

`paginate()` works without creating a Nest application or registering a NestJS module. The package still imports its NestJS peers, so keep the required peer dependencies installed. Pass endpoint limits and ordering explicitly; this function does not inherit `PaginationModule` options:

```typescript
import { paginate } from '@nestarc/pagination';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

const result = await paginate(
  { page: 1, limit: 20, path: '/users' },
  prisma.user,
  {
    sortableColumns: ['id', 'name', 'createdAt'],
    defaultSortBy: [['createdAt', 'DESC'], ['id', 'DESC']],
    paginationType: 'offset',
    defaultLimit: 20,
    maxLimit: 100,
  },
);
```

## Testing Utilities

```typescript
import { createPaginateQuery, TestPaginationModule } from '@nestarc/pagination/testing';

// Test module
const module = await Test.createTestingModule({
  imports: [TestPaginationModule.register({ defaultLimit: 10 })],
  providers: [UserService],
}).compile();

// Query factory
const query = createPaginateQuery({
  page: 1,
  limit: 10,
  sortBy: [['createdAt', 'DESC']],
  path: '/users',
});
```
