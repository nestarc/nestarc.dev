---
title: NestJS 팀을 위한 자체 호스팅 제품
description: 오픈소스 NestJS 트랜잭션 아웃박스를 사용하는 팀이 실패한 이벤트를 고객사별로 확인하고 재처리할 수 있는 상용 운영 콘솔을 소개합니다.
---

<script setup>
import ConsoleActions from '../../.vitepress/theme/components/ConsoleActions.vue'
</script>

# 제품

## Nestarc Outbox Console

고객사가 이벤트를 받지 못했다고 문의하면 운영자가 해당 이벤트를 찾아 마지막 오류를 확인하고 재처리를 요청할 수 있습니다. 다음 근무자는 누가 어떤 사유로 요청했는지 이력에서 확인합니다.

콘솔은 기존 NestJS 앱에서 실행되며 사내 로그인과 고객사별 권한을 그대로 사용합니다. 데이터베이스를 연결하기 전에 샘플 이벤트로 복구 절차를 체험해 보세요.

<ConsoleActions page="products" />

## 오픈소스 패키지

[NestJS 패키지 목록](/ko/packages/)에서 이벤트 저장과 전달을 담당하는 [@nestarc/outbox](/ko/packages/outbox/)를 확인하세요. 워커와 관리 API는 상용 콘솔을 구매하지 않아도 사용할 수 있습니다.
