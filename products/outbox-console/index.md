---
title: Nestarc Outbox Console for NestJS
description: Inspect failed Outbox events by tenant, request one retry with a reason and check worker status and request history in your own NestJS app.
---

<script setup>
import ConsoleActions from '../../.vitepress/theme/components/ConsoleActions.vue'
</script>

# Nestarc Outbox Console

Find a failed event and request a retry without giving operators database access. The console runs in your NestJS app and uses your existing login, tenant permissions and Outbox worker.

<ConsoleActions page="product" />

<img src="/outbox-console-preview.png" width="1440" height="920" alt="Outbox Console showing a tenant’s failed events alongside the selected event and its retry history">

## Try one recovery

The demo uses sample events and a simulated worker. The console interface is in Korean. Refreshing the demo page resets your changes.

1. Choose **아크미** (Acme). Open a failed `invoice.issued` event and inspect the last error.
2. Select **재처리 요청** (request retry). Check the tenant and event ID, enter a short reason and confirm once.
3. **재처리 접수** confirms that Outbox queued the event. Refresh the event to see whether the worker finished. **작업 이력** shows the operator, time, reason and request ID.

If the response is lost, open **확인 필요** and look up your original request ID before deciding whether another retry is appropriate.

## What your team controls

Your application decides which tenants each operator can read and which event types are safe to retry. A viewer can inspect the same history without write access. The console displays an error summary and keeps raw event payloads and headers out of the browser.

The console queues one failed event at a time. Your worker handles delivery. A completed publication still needs verification in the receiving system if the customer is waiting for a business result.

## Check compatibility

The current release candidate targets NestJS 11 with Express, PostgreSQL and [@nestarc/outbox 0.4.1](/packages/outbox/). Install the private package, create a history table and connect your host session. The UI and API share the host origin at `/admin/outbox`.

[Read the installation guide](/products/outbox-console/docs/) · [Review the recovery workflow](/guide/retry-failed-outbox-events)
