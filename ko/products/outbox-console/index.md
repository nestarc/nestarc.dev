---
layout: page
sidebar: false
title: NestJS 실패 이벤트 운영 도구 Nestarc Outbox Console
description: 기존 NestJS 앱에서 고객사별 실패 이벤트를 찾아 사유와 함께 한 건씩 재처리하고 워커 상태와 작업 이력을 확인하세요.
---

<script setup>
import OutboxOverview from '../../../.vitepress/theme/components/OutboxOverview.vue'
</script>

<OutboxOverview>
<template #intro>

# Outbox Console {#nestarc-outbox-console}

운영자가 데이터베이스에 직접 접속하지 않고도 NestJS 앱에서 이벤트 실패 원인을 확인하고 재처리를 요청할 수 있습니다.

</template>
<template #recovery>

## 실패 이벤트 한 건 복구하기 {#실패-이벤트-한-건-복구해-보기}

샘플 이벤트와 모의 워커로 복구 과정을 체험해 보세요. 데모를 새로고침하면 처음부터 다시 시작할 수 있습니다.

</template>
<template #event>

### 실패 원인 찾기

**아크미**를 선택하고 첫 번째 `invoice.issued` 이벤트를 엽니다. 마지막 오류에 ‘수신 서비스 응답 시간 초과’가 표시됩니다.

</template>
<template #retry>

### 재처리 요청하기

고객사와 이벤트 ID를 확인하세요. **재처리 요청**을 누르고 사유를 입력한 뒤 한 번만 제출하면 이벤트가 대기열에 들어갑니다.

</template>
<template #history>

### 처리 결과 확인하기

이벤트 상세를 새로고침해 워커의 처리 상태를 확인하세요. **작업 이력**에는 누가 언제 어떤 이유로 재처리를 요청했는지 기록됩니다.

</template>
<template #operations>

<details>
<summary>운영 환경에서 재처리하기 전에 확인할 사항</summary>

응답 시간이 초과돼도 수신 시스템에서 이미 처리를 마쳤을 수 있습니다. 먼저 수신 기록을 확인하고 다시 전달해도 안전할 때만 재처리하세요. 처리 결과도 수신 시스템에서 확인합니다. 재처리 요청 중 응답이 끊겼다면 **확인 필요**에서 원래 요청 ID를 조회하세요.

기존 앱에서 운영자별로 조회할 수 있는 고객사와 재처리할 수 있는 이벤트 유형을 지정합니다. 읽기 전용 계정으로도 작업 이력을 볼 수 있습니다. 브라우저에는 오류 요약만 전달하며 원본 이벤트 내용과 헤더는 보내지 않습니다.

</details>

</template>
<template #install>

## NestJS 앱에 설치하기 {#설치-환경-확인}

Outbox Console 1.1.2부터 [@nestarc/outbox](/ko/packages/outbox/) 0.4.2와 0.5.0도 지원합니다. 0.4.1을 사용 중이라면 기존 워커를 유지하고 콘솔만 먼저 업데이트할 수 있습니다.

콘솔은 NestJS 11, Express, PostgreSQL, `pg` 8 환경에서 기존 로그인과 고객사별 권한을 사용합니다. 마이그레이션 001을 이미 적용했다면 추가 작업 없이 기존 재처리 이력 테이블과 접근 권한을 그대로 사용하세요.

</template>
</OutboxOverview>
