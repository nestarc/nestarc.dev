---
title: NestJS 실패 이벤트 운영 도구 Nestarc Outbox Console
description: 기존 NestJS 앱에서 고객사별 실패 이벤트를 찾아 사유와 함께 한 건씩 재처리하고 워커 상태와 작업 이력을 확인하세요.
---

<script setup>
import ConsoleActions from '../../../.vitepress/theme/components/ConsoleActions.vue'
</script>

# Nestarc Outbox Console

운영자가 데이터베이스에 직접 접속하지 않고도 실패한 이벤트를 찾아 재처리를 요청할 수 있습니다. 콘솔은 기존 NestJS 앱에서 실행되며 사내 로그인, 고객사별 권한과 Outbox 워커를 그대로 사용합니다.

<ConsoleActions page="product" />

<img src="/outbox-console-preview.png" width="1440" height="920" alt="고객사별 실패 이벤트 목록 옆에 선택한 이벤트의 상세 정보와 재처리 이력을 표시한 Outbox Console">

## 실패 이벤트 한 건 복구해 보기

데모에서는 샘플 이벤트와 모의 워커를 사용합니다. 페이지를 새로 열면 변경 사항이 초기화됩니다.

1. **아크미**를 선택하고 실패한 `invoice.issued` 이벤트를 열어 마지막 오류를 확인합니다.
2. **재처리 요청**을 누릅니다. 고객사와 이벤트 ID를 대조하고 사유를 입력한 뒤 한 번만 제출합니다.
3. **재처리 접수**는 이벤트가 대기열에 들어갔다는 뜻입니다. 상세를 새로고침해 워커 처리 결과를 확인하세요. **작업 이력**에는 작업자, 요청 시각, 사유와 요청 ID가 남습니다.

응답이 끊겼다면 **확인 필요**에서 원래 요청 ID를 조회한 뒤 다시 요청할지 판단하세요.

## 운영 권한과 처리 범위

회사에서 운영자별로 조회 가능한 고객사와 재처리를 허용할 이벤트 유형을 지정합니다. 조회 전용 담당자도 같은 이력을 읽을 수 있습니다. 화면에는 오류 요약을 제공하며 원본 이벤트 내용과 헤더는 브라우저에 전달하지 않습니다.

콘솔은 실패한 이벤트를 한 번에 한 건씩 대기열에 넣습니다. 실제 전달은 기존 워커가 담당합니다. 워커가 발행을 마친 뒤 고객이 기다리는 업무까지 완료됐는지는 수신 시스템에서 확인하세요.

## 설치 환경 확인

현재 출시 후보 버전은 NestJS 11과 Express, PostgreSQL, [@nestarc/outbox 0.4.1](/ko/packages/outbox/)을 지원합니다. 비공개 패키지를 설치하고 작업 이력 테이블과 기존 로그인 세션을 연결하세요. 콘솔 화면과 API는 기존 앱의 `/admin/outbox` 경로에서 제공됩니다.

[설치 안내 읽기](/ko/products/outbox-console/docs/) · [실패 이벤트 복구 절차 살펴보기](/ko/guide/retry-failed-outbox-events)
