---
description: "Add cursor, keyset, or offset pagination to a NestJS API with Prisma. Follow response links, filter and sort results, and document the endpoint in Swagger."
---

# @nestarc/pagination

`@nestarc/pagination` turns NestJS query parameters into Prisma queries and returns the data, metadata, and links for each page. Use [offset pagination](./offset-vs-cursor#offset) for numbered pages or a cursor for a feed.

The [example feed endpoint](/guide/pagination-quick-start#step-3-add-to-a-controller) sets `paginationType: 'cursor'` from the first request. With numeric IDs 1, 2, and 3 in ascending order, the response to `GET /users/feed?limit=2` includes these fields.

```json
{
  "data": [{ "id": 1 }, { "id": 2 }],
  "links": { "next": "/users/feed?limit=2&after=eyJpZCI6Mn0" }
}
```

Request the URL in `links.next` to get user 3. The final page has `links.next: null`. For timestamps that can tie, [use a keyset cursor with `createdAt` and `id`](./offset-vs-cursor#keyset-cursors-for-non-unique-ordering). See the [Prisma pagination comparison](/blog/cursor-vs-offset-pagination-prisma) for the queries and index choices.

[Install the module](./installation) or read the [0.3.2 upgrade notes](./installation#upgrading-to-0-3-2), including nullable `links.last` when counts are omitted.

## Features

- **Offset + cursor** pagination in a single API
- **Keyset cursors** for stable pagination on non-unique sort columns with tie-breakers
- **Count strategies** — exact, omitted, or custom totals for cost-aware queries
- **12 filter operators**: `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$nin`, `$ilike`, `$btw`, `$null`, `$not:null`
- **Multi-column sorting** with null positioning
- **Case-insensitive contains search** across multiple columns
- **Column/operator whitelisting** for security
- **Swagger** auto-documentation (optional)
- **Standalone** `paginate()` function — callable without creating a Nest application; the package's NestJS peers are still required
- **Prisma 7-first** compatibility, with Prisma 5 and 6 retained in the peer range
- Compatible with `@nestarc/tenancy` (RLS) and `@nestarc/soft-delete` via Prisma extension chain

## Quick Start

### Install

```bash
npm install @nestarc/pagination@0.3.2
```

Peer dependencies: `@nestjs/common`, `@nestjs/core`, `@prisma/client` 5/6/7, `reflect-metadata`, `rxjs`

Prisma 7 is the primary generated-client and CI target. Prisma 5 and 6 remain accepted peer versions for existing applications.

### 1. Register the module

```typescript
import { PaginationModule } from '@nestarc/pagination';

@Module({
  imports: [
    PaginationModule.forRoot({
      defaultLimit: 20,
      maxLimit: 100,
    }),
  ],
})
export class AppModule {}
```

### 2. Use in a controller

```typescript
import { Paginate, PaginateQuery, ApiPaginatedResponse } from '@nestarc/pagination';
import { ApiExtraModels } from '@nestjs/swagger';

@Controller('users')
@ApiExtraModels(UserDto)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @ApiPaginatedResponse(UserDto)
  async findAll(@Paginate() query: PaginateQuery) {
    return this.userService.findAll(query);
  }
}
```

For Swagger output, install `@nestjs/swagger` and register the response DTO with `@ApiExtraModels()` as above. The pagination decorator references that model's schema; see [Swagger setup](./swagger).

### 3. Use in a service

```typescript
import { PaginateService, PaginateQuery } from '@nestarc/pagination';

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pagination: PaginateService,
  ) {}

  async findAll(query: PaginateQuery) {
    return this.pagination.paginate(query, this.prisma.user, {
      sortableColumns: ['id', 'name', 'email', 'createdAt'],
      defaultSortBy: [['createdAt', 'DESC']],
      searchableColumns: ['name', 'email'],
      filterableColumns: {
        role: ['$eq', '$in'],
        createdAt: ['$gte', '$lte'],
      },
    });
  }
}
```

The injected `PaginateService` applies the defaults registered with `PaginationModule`. Standalone `paginate()` only uses the configuration passed to that call and the library's built-in defaults; see [standalone usage](./installation#standalone-usage).

With the configuration above, `GET /users?filter.role=$eq:admin&sortBy=createdAt:DESC` returns admin users ordered by creation time. See [filters and sorting](./filters-sorting) for the query syntax and how to restrict operators per column.
