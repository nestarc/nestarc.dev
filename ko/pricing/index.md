---
title: Nestarc Outbox Console 가격 및 라이선스
description: 오픈소스 Outbox와 상용 운영 콘솔의 차이, 일회성 구매 가격, 기업 구매 문의와 구매 후 지원 경로를 확인하세요.
---

<script setup>
import ConsoleActions from '../../.vitepress/theme/components/ConsoleActions.vue'
</script>

# 가격 및 라이선스

## Outbox Console

상용 라이선스를 한 번 결제하면 자체 호스팅용 NestJS 콘솔 패키지를 받을 수 있습니다. 설치 가능한 범위는 라이선스 약관에서, 최종 결제 금액은 Paddle 결제 화면에서 확인하세요.

<ConsoleActions page="pricing" />

## 우리 팀에 필요한 기능 비교

| 구분 | 오픈소스 Outbox | Outbox Console |
| --- | --- | --- |
| 주요 기능 | 앱에서 이벤트를 저장하고 전달 | 브라우저에서 실패 원인을 확인하고 재처리 요청 |
| 사용자 | Outbox API를 사용하는 개발자 | 사내 계정으로 로그인한 운영자와 조회 전용 담당자 |
| 재처리 이력 | 운영자 작업 기록을 앱에서 직접 구현 | 작업자, 사유, 요청 ID와 접수 결과를 콘솔에서 기록 |
| 라이선스 | MIT | 일회성 상용 라이선스 |

[@nestarc/outbox](/ko/packages/outbox/)는 단독으로 사용할 수 있습니다. 콘솔을 사용하려면 이 패키지와 기존 워커가 필요합니다. 구매 전에 [설치 환경](/ko/products/outbox-console/docs/)을 확인하세요.

## 기업 구매 및 구매 후 지원

견적이 필요하거나 기존 주문에 관한 질문이 있으면 [Nestarc 고객 지원](/ko/support/?product=outbox-console)에 문의하세요. 기업 구매 시에는 배포 환경과 필요한 서류도 알려 주세요. 고객 포털에서 받은 비공개 패키지 파일과 체크섬은 함께 보관하세요.
