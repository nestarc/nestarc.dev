---
title: Install Nestarc Outbox Console in NestJS
description: "Verify the private archive, connect the console to PostgreSQL and your host session, then check a retry and its audit history in staging."
---

<script setup>
import ConsoleActions from '../../../.vitepress/theme/components/ConsoleActions.vue'
</script>

# Install Nestarc Outbox Console in NestJS

This guide covers **1.0.0-rc.1**. Your NestJS 11 application serves the console at `/admin/outbox` and its JSON API at `/admin/outbox/api/v1`. The console uses your existing Outbox worker and login session.

Start with a staging application that uses **Express**, **PostgreSQL**, and [`@nestarc/outbox` 0.4.1](/packages/outbox/). Have a test tenant, an operator account, a read-only account and one test event ready. Use a test destination where repeat delivery is safe.

## 1. Verify and install the archive

Download the private `.tgz` and `SHA256SUMS` for the same release from the <ConsoleActions page="docs" />. Keep the files together. This example uses `vendor/outbox-console/` under your application root. From that directory, run the command for your system.

::: code-group
```sh [macOS]
shasum -a 256 -c SHA256SUMS
```

```sh [Linux]
sha256sum -c SHA256SUMS
```
:::

Continue only if the expected filename appears with `OK`. If verification fails, obtain a fresh pair of files through your delivery channel. From the **application root**, run the following commands. Omit `pg@8` from the install command if your app already uses it.

```sh
npm ls @nestarc/outbox
npm install ./vendor/outbox-console/nestarc-outbox-console-nestjs-1.0.0-rc.1.tgz pg@8
```

Store the archive privately. Restore it at the path recorded in your lockfile before running `npm ci` in CI.

## 2. Create the retry history table

Set `CONSOLE_MIGRATION_DATABASE_URL` to the connection string for the deployment role on the history database. Run the bundled migration from your application root.

```sh
psql -X -v ON_ERROR_STOP=1 --dbname="$CONSOLE_MIGRATION_DATABASE_URL" \
  --file=node_modules/@nestarc/outbox-console-nestjs/sql/001-console-history.sql
```

As the schema and table owner, grant the runtime role the following permissions. Replace `console_runtime` with the role used by the application's history pool.

```sql
GRANT USAGE ON SCHEMA nestarc_outbox_console TO console_runtime;
GRANT SELECT, INSERT (tenant_id, actor_id, request_id, event_id, reason),
      UPDATE (outcome, completed_at)
ON TABLE nestarc_outbox_console.retry_requests TO console_runtime;
```

Use a writable, autocommit `pg.Pool` on that database. Your application owns the pool and closes it on shutdown. Retain history across deployments. Deleting a row also removes duplicate protection for its request ID.

## 3. Connect the host session and worker

The example uses `HostOperationsModule` and `HostOperations` as placeholders for your own providers. The module must export the host provider and make the configured `OutboxTenantAdminService` available to the factory. Reuse the existing Outbox configuration.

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

- Set `origin` to the browser-facing scheme, hostname and optional port. Use the public origin behind a reverse proxy. Set `loginPath` to your same-origin login page.
- On each request, verify the host session. Return `null` for a missing or expired session. Otherwise return `{ actorId, tenants: [{ id, name, canRetry }] }` with a stable operator ID and current tenant permissions. Set `canRetry: false` for viewers.
- Leave `retryableEventTypes` empty for the first read-only check. Enable an exact event type only after confirming that its handler and downstream consumers can tolerate duplicates.

If your host sets a global prefix, append the console exclusion to your existing exclusions at bootstrap.

```ts
import { OUTBOX_CONSOLE_API_PREFIX_EXCLUSION } from '@nestarc/outbox-console-nestjs'

app.setGlobalPrefix('api', { exclude: [OUTBOX_CONSOLE_API_PREFIX_EXCLUSION] })
```

Sign in to the host. Check that `GET /admin/outbox/api/v1/context` returns `connection: "ready"` and the expected tenants. Keep this JSON response intact if your host wraps controller responses.

## 4. Recover one test event in staging

1. Open `/admin/outbox` as a viewer. Select the test tenant. Verify that you can inspect the failed event and cannot submit a retry.
2. Fix the test failure. Add the exact test event type to `retryableEventTypes`, redeploy the host and sign in as an operator with `canRetry: true`.
3. Open the `FAILED` event, check its tenant, ID and type, then choose **재처리 요청** (request retry). Enter a reason of 1–500 characters, submit once and save the request ID.
4. **재처리 접수** (`applied`) confirms that Outbox queued the event. Refresh the detail view to check the worker. `SENT` means the worker finished handling or publishing it. Verify any later business outcome in the receiving system.
5. In **작업 이력** (history), verify the operator, timestamp, reason, request ID and outcome. Restart the host and use the viewer account to look up the event by its full event ID. Confirm the same history is visible and existing host routes still work.

::: warning If the response is lost
For `202 unconfirmed` or a lost response, use the original account and tenant. Open **확인 필요 → 내 재처리 요청 조회** and enter the original **request ID**. An empty result can be temporary. Avoid submitting another retry while the outcome is uncertain. Ask your operations team to reconcile the worker and receiver records.
:::

## Troubleshooting and support

| Symptom | What to check |
| --- | --- |
| `unconfigured` | A plain module import serves the disconnected screen. Check the registration in step 3. |
| `401` or `403` | Sign in again. For a rejected retry, check the tenant grant, event type and forwarded browser origin. |
| Context returns HTML or `404` | Check the proxy mount and the global prefix exclusion. |
| `503 UNAVAILABLE` | Inspect `error.diagnostic` when present. For `HISTORY_*`, check the migration, grants and writable pool. For `OUTBOX_*`, check the tenant service and its database connection. |

The installed package includes upgrade and rollback instructions in `README.md` and a local example in `example/README.md`.

When you [contact Nestarc support](/support/?product=outbox-console), include the console and host versions, the step that failed, HTTP status and diagnostic code. Omit credentials, personal information, event payloads and raw logs.

[Outbox Console overview](/products/outbox-console/?src=docs) · [한국어 설치 안내](/ko/products/outbox-console/docs/)
