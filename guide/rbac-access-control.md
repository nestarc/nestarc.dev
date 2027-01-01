---
description: "Compose @nestarc/tenancy, api-keys, rbac, and audit-log into a fail-closed NestJS access-control workflow."
---

# Production Access Control with RBAC

This recipe implements the tenant, subject, permission, and resource boundaries explained in [Why Your NestJS RBAC Breaks in Multi-Tenant Apps](/blog/nestjs-rbac-breaks-multi-tenant-apps).

This recipe combines four independent concerns without collapsing them into one guard:

| Layer | Responsibility |
|-------|----------------|
| `@nestarc/tenancy` | Resolve and isolate the current tenant. |
| `@nestarc/api-keys` | Authenticate machine credentials and enforce coarse scopes. |
| `@nestarc/rbac` | Authorize tenant, global, and resource-scoped actions. |
| `@nestarc/audit-log` | Record policy mutations and denied decisions for review. |

Keep the order explicit: authenticate the subject, resolve the tenant, then evaluate RBAC. Database RLS remains the final data-isolation boundary.

::: info One module registration
The configuration snippets below isolate one concern at a time. Combine their `storage`, `tenantResolver`, `subjectResolver`, and `auditLogger` properties into a single `RbacModule.forRoot()` or `forRootAsync()` call in the application.
:::

## 1. Resolve the current compatibility boundary

::: info Supported single-process boundary
The shared peer ranges for Tenancy 0.18.0, API Keys 0.4.0, RBAC 0.2.2 and Audit Log 0.9.1 cover NestJS 10, 11 and 12.0.1+ within 12.x, with Prisma 6/7. Use Node `^22.23.4 || ^24.22.1` and TypeScript 5.3+ or the higher minimum required by your Prisma version. For NestJS 12, use `NodeNext` for both TypeScript `module` and `moduleResolution`.
:::

For the Prisma 6 client used below, apply the [Prisma 6.19.3 npm overrides](/guide/prisma-7#existing-prisma-6-projects) before installing. If you already use Prisma 7, keep your existing client and follow [Prisma 7 Setup](/guide/prisma-7) for explicit generated output, a matching PostgreSQL adapter, and audit-log's `prismaModule` option.

```bash
npm install --save-exact --strict-peer-deps @nestarc/tenancy@0.18.0 @nestarc/api-keys@0.4.0 @nestarc/rbac@0.2.2 @nestarc/audit-log@0.9.1 @prisma/client@6.19.3
npm install --save-dev --save-exact --strict-peer-deps prisma@6.19.3
```

Review the [API Keys 0.4 checklist](/packages/api-keys/installation#upgrade-to-0-4) and [RBAC identity reconciliation](/packages/rbac/guards-permissions#http-identity-reconciliation-in-0-2-2) before upgrading existing credentials or middleware. Exact API-key tenant identities must agree across authentication, tenancy, and RBAC. The [tenancy 0.16.2 upgrade sequence](/packages/tenancy/migration#upgrade-to-0-16-2) also requires updating the application's Node runtime and HTTP parser graph; installing tenancy does not apply its repository overrides to this application.

## 2. Define one permission contract

Centralize the persisted permission strings and import this contract from guards, seeds, and service checks:

```ts
import { defineRbacPermissions } from '@nestarc/rbac';

export const permissions = defineRbacPermissions(
  {
    reports: {
      read: 'reports.read',
      export: 'reports.export',
    },
    projects: {
      inviteMember: 'project.member.invite',
    },
  } as const,
  { validateDuplicates: true },
);
```

## 3. Register fail-closed RBAC

Use Prisma storage for multi-instance production deployments and start with strict defaults:

```ts
import {
  createStrictRbacOptions,
  RbacModule,
} from '@nestarc/rbac';
import { PrismaRbacStorage } from '@nestarc/rbac/prisma';

RbacModule.forRoot(
  createStrictRbacOptions({
    storage: new PrismaRbacStorage(prisma),
  }),
);
```

Strict options require authorization metadata, require tenant context by default, deny storage failures, and validate tenant boundaries on writes. Mark intentionally public handlers with `@SkipRbac()`.

## 4. Connect tenant context

Pass the tenant ID already resolved by your tenancy layer:

```ts
import { RbacModule, createStrictRbacOptions } from '@nestarc/rbac';
import { createTenancyTenantResolver } from '@nestarc/rbac/integrations/tenancy';

RbacModule.forRoot(
  createStrictRbacOptions({
    storage,
    tenantResolver: createTenancyTenantResolver(
      () => tenancyContext.getTenantId(),
    ),
  }),
);
```

Do not derive the authorization tenant independently from untrusted route data. Let authentication and tenancy middleware establish it first, and keep PostgreSQL RLS enabled for tenant-owned models.

## 5. Map API keys to RBAC subjects

`ApiKeysGuard` validates the credential and attaches API key context. The RBAC adapter maps that context to an `api_key` subject:

```ts
import { RbacModule, createStrictRbacOptions } from '@nestarc/rbac';
import { createApiKeySubjectResolver } from '@nestarc/rbac/integrations/api-keys';

RbacModule.forRoot(
  createStrictRbacOptions({
    storage,
    subjectResolver: createApiKeySubjectResolver(),
  }),
);
```

Apply authentication before authorization and require both the coarse API key scope and the domain permission:

```ts
import { ApiKeysGuard, RequireScope } from '@nestarc/api-keys';
import { Can, RbacGuard } from '@nestarc/rbac';

@UseGuards(ApiKeysGuard, RbacGuard)
@RequireScope('reports', 'read')
@Can(permissions.reports.read, { tenant: 'required' })
@Get('reports')
listReports() {
  return this.reports.list();
}
```

When the same application also supports user sessions, compose a custom `subjectResolver` that tries the API key resolver and then maps the authenticated user. Do not let an unvalidated request object become an RBAC subject.

For [delegated actions](/packages/actions/), check the principal's and agent's permissions against the same tenant and resource. Keep review and approval behind separate authenticated endpoints. At execution, recheck both the delegation and the reviewer's current permission.

What if the reviewer lost that permission and later regained it? The same user ID can pass a fresh role check. To prevent an old approval from authorizing the change, give each grant of reviewer authority a fresh `issuanceId`. In your host policy, [bind the approval to that issuance](/packages/actions/approval#approval-binding) and check it again at execution.

## 6. Audit policy changes and denials

Connect RBAC to the structural `AuditService.log()` API:

```ts
import { createAuditLogRbacLogger } from '@nestarc/rbac/integrations/audit-log';

RbacModule.forRoot(
  createStrictRbacOptions({
    storage,
    auditLogger: createAuditLogRbacLogger({
      auditLog: auditService,
      source: 'rbac',
    }),
  }),
);
```

The adapter records role, permission, and binding changes as successes and denied decisions as failures. It strips secret-shaped metadata before forwarding events. Keep raw tokens, request headers, request bodies, and identity-provider payloads out of custom audit metadata as well.

The adapter calls `AuditService.log()`. Using the [manual transaction helper](/packages/audit-log/manual-logging) elsewhere does not automatically put RBAC mutations and adapter logging in one transaction.

On NestJS 10/11, you can add soft-delete 0.7.7 to Tenancy 0.18.0 and Audit Log 0.9.1 for [audited deletes and restores](/guide/prisma-extension-chaining). Soft-delete 0.7.7 excludes NestJS 12. On the dedicated lifecycle client, pass `tenancyTransactionCallback()` to `withAuditTransaction()` so the mutation and its audit record share the same RLS tenant and transaction.

## 7. Seed roles and verify boundaries

```ts
await rbac.createRole({
  tenantId: '550e8400-e29b-41d4-a716-446655440000',
  key: 'report-viewer',
  permissions: [permissions.reports.read],
});

await rbac.assignRole({
  tenantId: '550e8400-e29b-41d4-a716-446655440000',
  subject: {
    type: 'api_key',
    id: 'key_1',
    tenantId: '550e8400-e29b-41d4-a716-446655440000',
  },
  roleKey: 'report-viewer',
});
```

Before rollout, verify:

- a valid key in the correct tenant and role is allowed;
- a valid key without the required scope is denied by `ApiKeysGuard`;
- a scoped key without the RBAC permission is denied by `RbacGuard`;
- a cross-tenant subject or resource binding is rejected;
- missing tenant and missing resource context fail closed;
- denial reasons and policy mutations reach audit storage without secrets.

Use [`expectRbacMatrix()`](/packages/rbac/testing#scenario-and-matrix-helpers) to keep these combinations compact and deterministic.

## Next steps

- [Typed Permissions & Strict Mode](/packages/rbac/typed-permissions)
- [RBAC Integrations](/packages/rbac/integrations)
- [Prisma Storage](/packages/rbac/prisma-storage)
- [Adding an Audit Trail](/guide/audit-trail)
