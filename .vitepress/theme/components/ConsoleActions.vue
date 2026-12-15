<script setup>
import { inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { useData } from 'vitepress'
import { visitOffer } from '../console-offer.mjs'

const { page } = defineProps({ page: { type: String, required: true } })
const { lang } = useData()
const ko = lang.value === 'ko'
const base = ko ? '/ko' : ''
const origin = new URL(import.meta.env.VITE_CONSOLE_ORIGIN || 'https://console.nestarc.dev').origin
const source = ref(page === 'docs' || page === 'products' ? page : 'direct')
const getSource = inject('consoleVisitSource', () => source.value)
const offer = ref(null)
const loading = ref(false)
const request = new AbortController()
const link = path => origin + path + '?src=' + source.value
const local = path => base + path

onMounted(async () => {
  source.value = getSource()
  if (page !== 'product' && page !== 'pricing') return
  loading.value = true
  const timer = setTimeout(() => request.abort(), 8000)
  try {
    offer.value = await visitOffer(origin, page, source.value, ko ? 'ko-KR' : 'en-US', request.signal)
  } finally {
    clearTimeout(timer)
    loading.value = false
  }
})
onBeforeUnmount(() => request.abort())
</script>

<template>
  <a v-if="page === 'docs'" :href="link('/portal')" rel="noreferrer">{{ ko ? '고객 포털' : 'customer portal' }}</a>
  <template v-else>
    <p>
      <strong><a class="console-demo" :href="link('/demo/outbox-console/')" rel="noreferrer">{{ ko ? '샘플 데모 열기' : 'Try the demo' }}</a></strong>
      · <a v-if="page === 'product'" :href="local('/products/outbox-console/docs/')">{{ ko ? '설치 안내' : 'Installation guide' }}</a>
      <a v-else :href="local('/products/outbox-console/')">{{ ko ? '제품 살펴보기' : 'Explore Outbox Console' }}</a>
      <template v-if="page !== 'pricing'"> · <a :href="local('/pricing/')">{{ ko ? '가격 및 라이선스' : 'Pricing and licensing' }}</a></template>
    </p>
    <template v-if="page !== 'products'">
      <div class="console-offer" aria-live="polite">
        <template v-if="offer">
          <p>
            <strong v-if="offer.sandbox">Paddle Sandbox · </strong><strong>{{ offer.price }}</strong> · {{ ko ? '일회성 결제' : 'One-time payment' }} ·
            <a class="console-buy" :href="link('/checkout')" rel="noreferrer">{{ ko ? 'Paddle에서 구매하기' : 'Buy with Paddle' }}</a>
          </p>
          <p>
            <a :href="offer.terms" rel="noreferrer">{{ ko ? '이용 약관' : 'Terms' }}</a> ·
            <a :href="offer.refund" rel="noreferrer">{{ ko ? '환불 정책' : 'Refund policy' }}</a> ·
            <a :href="offer.privacy" rel="noreferrer">{{ ko ? '개인정보 처리방침' : 'Privacy policy' }}</a>
          </p>
        </template>
        <p v-else-if="loading">{{ ko ? '결제 가능 여부 확인 중…' : 'Checking checkout availability…' }}</p>
        <p v-else>
          {{ page === 'pricing'
            ? (ko ? '위 금액은 예고 가격입니다.' : 'The amount above is the announced price.')
            : (ko ? '예고 가격은 제품 1개당 US$99 일회성 결제입니다.' : 'The announced price is US$99 once per product.') }}
          {{ ko ? '현재 온라인 결제를 이용할 수 없습니다.' : 'Online checkout is currently unavailable.' }}
        </p>
      </div>
    </template>
    <p>
      <a :href="base + '/support/?product=outbox-console'">{{ ko ? '구매 문의 및 고객 지원' : 'Sales and support' }}</a> ·
      <a :href="link('/portal')" rel="noreferrer">{{ ko ? '고객 포털' : 'Customer portal' }}</a>
    </p>
  </template>
</template>

<style scoped>
/* Keep support links below the price and policy rows while the offer loads. */
.console-offer { min-height: 72px; }
@media (max-width: 540px) {
  .console-offer { min-height: 100px; }
}
.vp-doc a.console-demo {
  display: inline-block;
  color: var(--vp-button-brand-text);
  background: var(--vp-button-brand-bg);
  text-decoration: none;
  padding: 6px 18px;
  border-radius: 20px;
  font-size: 15px;
  font-weight: 600;
  margin: 0 4px 4px 0;
}
.vp-doc a.console-demo:hover { background: var(--vp-button-brand-hover-bg); }
.vp-doc a.console-buy { font-weight: 600; }
</style>
