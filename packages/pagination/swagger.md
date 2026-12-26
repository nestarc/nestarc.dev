---
description: "Auto-document paginated endpoints in Swagger with @nestarc/pagination decorators and @nestjs/swagger."
---

# Swagger

Install a version of `@nestjs/swagger` compatible with your NestJS application to generate OpenAPI documentation. The [0.4.0 manifest](https://github.com/nestarc/nestjs-pagination/blob/v0.4.0/package.json) leaves Swagger optional and declares no version range.

For [NestJS 12](./installation#nestjs-12-setup), install `@nestjs/swagger@^12`. The [release example](https://github.com/nestarc/nestjs-pagination/blob/v0.4.0/test/nest12/app/check.ts) checks the cursor parameters, response reference and DTO schema with Swagger 12.2.0.

Register each response DTO with `@ApiExtraModels()`. The pagination decorators create a `$ref` to the DTO but do not register it in `components.schemas`:

```typescript
import { Controller, Get } from '@nestjs/common';
import { ApiExtraModels } from '@nestjs/swagger';
import {
  ApiCursorPaginatedResponse,
  ApiPaginatedResponse,
  Paginate,
  type PaginateQuery,
} from '@nestarc/pagination';

@ApiExtraModels(UserDto)
@Controller('users')
export class UserController {
  @Get()
  @ApiPaginatedResponse(UserDto)          // offset response schema
  async findAll(@Paginate() query: PaginateQuery) { ... }

  @Get('stream')
  @ApiCursorPaginatedResponse(UserDto)    // cursor response schema
  async findAllCursor(@Paginate() query: PaginateQuery) { ... }
}
```

Alternatively, pass `extraModels: [UserDto]` as the third argument to `SwaggerModule.createDocument()`. Ensure DTO properties have Swagger metadata, through `@ApiProperty()` or the Nest Swagger CLI plugin.

These decorators document response and query shapes; they do not select the runtime pagination strategy. Configure `paginationType: 'cursor'` for a cursor endpoint so its first request uses cursor mode even without `after` or `before`.

If `@nestjs/swagger` is not installed, decorators are no-ops.
