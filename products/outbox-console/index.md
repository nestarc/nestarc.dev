---
layout: page
sidebar: false
title: Nestarc Outbox Console for NestJS
description: Inspect failed Outbox events by tenant, request one retry with a reason and check worker status and request history in your own NestJS app.
---

<script setup>
import OutboxOverview from '../../.vitepress/theme/components/OutboxOverview.vue'
</script>

<OutboxOverview>
<template #intro>

# Outbox Console {#nestarc-outbox-console}

Investigate failed events and request retries in your NestJS app without giving operators database access.

</template>
<template #recovery>

## Recover a failed event {#try-one-recovery}

Try these steps with sample events and a simulated worker. Refresh the demo to start over.

</template>
<template #event>

### Find the failure

Select **Acme** and open the first `invoice.issued` event. The last error shows that the receiving service timed out.

</template>
<template #retry>

### Request a retry

Check the tenant and event ID. Select **Request retry**, enter a reason and confirm once to queue the event.

</template>
<template #history>

### Check the outcome

Refresh the event to check the worker’s status. **Activity history** shows who requested the retry, when and why.

</template>
<template #operations>

<details>
<summary>Before retrying a live event</summary>

Check the receiving system first. A timeout can occur after the receiver has processed the event. Retry only when you know it is safe, then verify the result with the receiver. If the retry response is lost, look up the original request ID in **Needs review**.

Your app controls which tenants operators can view and which event types they can retry. Viewers can read the history. The browser receives an error summary and never receives raw payloads or headers.

</details>

</template>
<template #install>

## Install in your NestJS app {#check-compatibility}

Outbox Console 1.1.2 adds support for [@nestarc/outbox](/packages/outbox/) 0.4.2 and 0.5.0. If you use 0.4.1, you can upgrade the console first and keep your existing worker.

The console runs on NestJS 11 with Express, PostgreSQL and `pg` 8. It uses your existing login and tenant permissions. If you already applied migration 001, keep the retry history table and its grants. No new migration is required.

</template>
</OutboxOverview>
