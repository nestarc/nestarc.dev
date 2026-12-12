---
title: Self-hosted products for NestJS teams
description: Explore Nestarc Outbox Console, a commercial interface for operations teams using the open-source NestJS transactional outbox.
---

<script setup>
import ConsoleActions from '../.vitepress/theme/components/ConsoleActions.vue'
</script>

# Products

## Nestarc Outbox Console

When a customer asks why a delivery failed, an operator can find the event, inspect its last error and request a retry. The next person on duty can see who made the request and why.

Outbox Console runs inside your NestJS application. It uses the same login and tenant permissions as your team. Try the workflow with sample events before connecting your own database.

<ConsoleActions page="products" />

## Open-source packages

The [NestJS package catalog](/packages/) includes [@nestarc/outbox](/packages/outbox/), the library that stores and delivers events. You can run its worker and use its administrative APIs independently of the commercial console.
