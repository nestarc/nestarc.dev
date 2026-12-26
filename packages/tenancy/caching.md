---
description: "Scope NestJS response cache keys by tenant with TenantCacheInterceptor and SharedTenantCache."
---

# Tenant-Aware Caching

PostgreSQL RLS protects database rows, but it does not protect Redis, in-memory response caches, or other application cache stores. If two tenants hit the same route and the cache key is only the URL, an unscoped response cache can leak one tenant's data to another tenant.

Install the optional cache runtime that matches your Nest version. The [0.17.0 compatibility checks](./migration#verified-package-combinations) include these combinations.

```bash
# NestJS 10
npm install @nestjs/cache-manager@2.0.0 cache-manager@5.0.0

# NestJS 11
npm install @nestjs/cache-manager@3.1.3 cache-manager@7.2.8

# NestJS 12
npm install @nestjs/cache-manager@12.0.5 cache-manager@7.2.8
```

Register Nest caching alongside the tenancy module. Keep core tenancy imports from `@nestarc/tenancy`:

```typescript
import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { TenancyModule } from '@nestarc/tenancy';

@Module({
  imports: [
    CacheModule.register(),
    TenancyModule.forRoot({
      tenantExtractor: 'X-Tenant-Id',
    }),
  ],
})
export class AppModule {}
```

Use [`TenantCacheInterceptor`](/api/tenancy/cache#tenantcacheinterceptor) from the cache subpath on routes that should cache per tenant.

```typescript
import { CacheTTL } from '@nestjs/cache-manager';
import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { TenantCacheInterceptor } from '@nestarc/tenancy/cache';

@Controller('products')
export class ProductsController {
  @UseInterceptors(TenantCacheInterceptor)
  @CacheTTL(60_000) // 60 seconds; Nest/cache-manager TTLs are milliseconds
  @Get()
  findAll() {
    return this.productsService.findAll();
  }
}
```

By default, the interceptor turns Nest's base cache key into `tenant:{tenantIdLength}:{tenantId}:{baseCacheKey}`. The length prefix keeps tenant IDs containing `:` or another configured separator from colliding with opaque Nest cache keys. The base cache key is the same key Nest's `CacheInterceptor` would have used, including any `@CacheKey()` override.

## Responses that vary by user

Members of the same tenant share the default cache entry for a given route key. For a route such as `GET /profile` that returns the signed-in user's profile, skip response caching. With route-level registration, leave the interceptor off that route. With a global interceptor, a subclass can return `undefined` from `getBaseCacheKey(context)` for that route to skip both cache lookup and storage.

If you do cache a personalized response, include the verified user's ID and any authorization scope that changes the response in the base key. Preserve Nest's route key when overriding `getBaseCacheKey()` so different resources stay distinct. The interceptor adds the tenant prefix. Invalidate affected entries when permissions change, or include a permission revision in the key. With `@nestjs/cache-manager` 2.x, keep the key calculation synchronous.

## Shared Cache Entries

For routes where the response is intentionally public or shared across tenants, opt in with `@SharedTenantCache()` from `@nestarc/tenancy/cache`:

```typescript
import { CacheTTL } from '@nestjs/cache-manager';
import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { BypassTenancy } from '@nestarc/tenancy';
import { SharedTenantCache, TenantCacheInterceptor } from '@nestarc/tenancy/cache';

@Controller('catalog')
export class CatalogController {
  @BypassTenancy()
  @SharedTenantCache()
  @UseInterceptors(TenantCacheInterceptor)
  @CacheTTL(300_000) // 5 minutes; TTL is in milliseconds
  @Get()
  publicCatalog() {
    return this.catalogService.publicCatalog();
  }
}
```

`@SharedTenantCache()` affects cache keys only: shared routes use `shared:{baseCacheKey}` instead of a tenant-prefixed key. It does not bypass `TenancyGuard`, clear tenant context, or authorize access. If a public route should skip the tenant-required guard, it still needs `@BypassTenancy()`.

## Global Interceptor

To apply tenant-aware caching globally, register the interceptor as an `APP_INTERCEPTOR`. Optional cache interceptor settings are provided through the cache subpath token:

```typescript
import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { CacheModule } from '@nestjs/cache-manager';
import { TenancyModule } from '@nestarc/tenancy';
import {
  TENANT_CACHE_INTERCEPTOR_OPTIONS,
  TenantCacheInterceptor,
  type TenantCacheInterceptorOptions,
} from '@nestarc/tenancy/cache';

const responseSchema = 'v2';

@Module({
  imports: [
    CacheModule.register(),
    TenancyModule.forRoot({
      tenantExtractor: 'X-Tenant-Id',
    }),
  ],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: TenantCacheInterceptor },
    {
      provide: TENANT_CACHE_INTERCEPTOR_OPTIONS,
      useValue: {
        hashTenantId: true,
        tenantPrefix: `products-tenant-${responseSchema}`,
        sharedPrefix: `products-shared-${responseSchema}`,
      } satisfies TenantCacheInterceptorOptions,
    },
  ],
})
export class AppModule {}
```

## Rolling deployments

When a response schema changes and old and new instances share a cache store, give each schema its own `tenantPrefix` and `sharedPrefix`, as in the provider above. Instances serving v2 use the same pair of prefixes. Requests handled by a v1 instance continue to read its own entries. The shared prefix covers routes marked with `@SharedTenantCache()`, including public catalog responses.

If an update invalidates cached data during the rollout, expire the affected entries for each schema version still serving traffic. [Tagged cache configuration example](https://github.com/nestarc/nestjs-tenancy/blob/v0.17.0/README.md#separating-response-caches-during-a-rolling-deployment)

## Missing tenant context

Version 0.15 connects `TenantCacheInterceptor` to the shared non-HTTP missing-context policy. Configure it once on `TenancyModule`:

```typescript
TenancyModule.forRoot({
  tenantExtractor: 'X-Tenant-Id',
  missingContext: { policy: 'throw' },
});
```

`ignore` skips caching when tenant context is missing; `warn` also reports `tenant.context_missing` and skips caching. Neither policy falls back to an unscoped cache key. `throw` raises `TenantContextMissingError` before cache access. Shared routes annotated with `@SharedTenantCache()` remain an explicit exception and use their intentional shared key.

For arbitrary Redis keys or search indexes outside Nest response caching, use [Non-HTTP Resources](./non-http-resources).
