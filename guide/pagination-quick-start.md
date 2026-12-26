---
title: "Add Cursor and Offset Pagination to a NestJS Prisma API"
description: "Paginate a NestJS users endpoint with Prisma, allow selected filters and sort fields, and follow cursor links to load the next page of a feed."
---

# Quick Start: pagination

Use offset pagination for a sortable `GET /users` list and cursor pagination for a `GET /users/feed` endpoint. Both routes use the same Prisma model.

If you have not chosen a pagination strategy yet, compare the trade-offs in [Cursor vs Offset Pagination in Prisma](/blog/cursor-vs-offset-pagination-prisma).

## What You Get

```bash
# Offset pagination with filters and sorting
GET /users?page=2&limit=10&sortBy=name:ASC&filter.role=$eq:admin

# Cursor pagination for infinite scroll
GET /users/feed?limit=20
# Continue with the returned links.next URL, which contains a real cursor.
```

Response includes pagination metadata:

```json
{
  "data": [...],
  "meta": {
    "itemsPerPage": 10,
    "totalItems": 142,
    "currentPage": 2,
    "totalPages": 15,
    "sortBy": [["name", "ASC"]]
  },
  "links": {
    "first": "/users?page=1&limit=10",
    "previous": "/users?page=1&limit=10",
    "current": "/users?page=2&limit=10",
    "next": "/users?page=3&limit=10",
    "last": "/users?page=15&limit=10"
  }
}
```

## Step 1: Install

```bash
npm install --save-exact @nestarc/pagination@0.4.0
```

Use NestJS 10, 11 or `^12.0.1` with Prisma 5, 6 or 7. For NestJS 12, follow the [NodeNext and decorator setup](/packages/pagination/installation#nestjs-12-setup).

## Step 2: Register the Module

Set the default and maximum page sizes for both routes. See [pagination module options](/packages/pagination/installation#module-options) to configure these limits asynchronously.

```typescript
// app.module.ts
import { Module } from '@nestjs/common';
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

## Step 3: Add to a Controller

```typescript
// users/users.controller.ts
import { Controller, Get } from '@nestjs/common';
import { Paginate, type PaginateQuery, PaginateService } from '@nestarc/pagination';
import { PrismaService } from '../prisma.service.js';

@Controller('users')
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly paginateService: PaginateService,
  ) {}

  @Get()
  findAll(@Paginate() query: PaginateQuery) {
    return this.paginateService.paginate(
      query,
      this.prisma.user,
      {
        sortableColumns: ['id', 'name', 'email', 'createdAt'],
        defaultSortBy: [['createdAt', 'DESC']],
        searchableColumns: ['name', 'email'],
        filterableColumns: {
          role: ['$eq', '$in'],
          createdAt: ['$gte', '$lte'],
        },
      },
    );
  }

  @Get('feed')
  findFeed(@Paginate() query: PaginateQuery) {
    return this.paginateService.paginate(query, this.prisma.user, {
      paginationType: 'cursor',
      sortableColumns: ['id'],
      defaultSortBy: [['id', 'ASC']],
    });
  }
}
```

The feed uses cursor mode from its first request, even without `after` or `before`. Follow `links.next` from that response; the package encodes the cursor, so a raw record ID or invented string is not valid. For timestamp-sorted feeds, use the [keyset strategy](/packages/pagination/offset-vs-cursor#keyset-cursors-for-non-unique-ordering).

If your Prisma service exposes a `$extends` client, pass its model delegate, such as `this.prisma.client.user`, in both handlers. Version 0.4.0 also accepts extended delegates in standalone `paginate()`. See [custom counts](/packages/pagination/installation#update-custom-counts) if you supply your own `countQuery`.

## Step 4: Test It

```bash
# Basic pagination
curl "http://localhost:3000/users?page=1&limit=5"

# With sorting
curl "http://localhost:3000/users?sortBy=name:ASC"

# With filtering
curl "http://localhost:3000/users?filter.role=\$eq:admin"

# With search
curl "http://localhost:3000/users?search=alice"

# Cursor-based (for infinite scroll)
curl "http://localhost:3000/users/feed?limit=20"
# Request the returned links.next URL to fetch the next page.
```

## Available Filter Operators

The example above allows `$eq` and `$in` on `role`, plus `$gte` and `$lte` on `createdAt`. To use other filters from this table, add the corresponding fields and operators to `filterableColumns`.

| Operator | Prisma Equivalent | Example |
|----------|-------------------|---------|
| `$eq` | `equals` | `filter.role=$eq:admin` |
| `$ne` | `not` | `filter.role=$ne:admin` |
| `$gt` | `gt` | `filter.age=$gt:18` |
| `$gte` | `gte` | `filter.age=$gte:18` |
| `$lt` | `lt` | `filter.age=$lt:65` |
| `$lte` | `lte` | `filter.age=$lte:65` |
| `$in` | `in` | `filter.role=$in:admin,editor` |
| `$nin` | `notIn` | `filter.role=$nin:guest` |
| `$ilike` | `contains` with `mode: 'insensitive'` | `filter.name=$ilike:ali` |
| `$null` | `null` | `filter.deletedAt=$null` |
| `$not:null` | `{ not: null }` | `filter.verifiedAt=$not:null` |
| `$btw` | `gte` + `lte` | `filter.age=$btw:18,65` |

::: warning Security
With `filterableColumns` configured, only listed columns and operators are accepted; disallowed filters throw a 400 error. Omitting the option ignores request filters, while `{}` rejects every requested filter. This allowlist does not authorize rows: enforce tenant and access predicates in the server-controlled `where` option.
:::

## Next Steps

- [Offset vs Cursor Pagination](/packages/pagination/offset-vs-cursor) — when to use which
- [Filters & Sorting](/packages/pagination/filters-sorting) — advanced filter patterns
- [Swagger Integration](/packages/pagination/swagger) — auto-document paginated endpoints
- [Adoption Roadmap](/guide/adoption-roadmap) — what to add next
