<script setup>
import { inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { useData } from 'vitepress'
import { consoleLink, visitOffer } from '../console-offer.mjs'

const { page } = defineProps({ page: { type: String, required: true } })
const { lang } = useData()
const ko = lang.value === 'ko'
const base = ko ? '/ko' : ''
const origin = new URL(import.meta.env.VITE_CONSOLE_ORIGIN || 'https://console.nestarc.dev').origin
const source = ref(page === 'products' ? page : 'direct')
const getSource = inject('consoleVisitSource', () => source.value)
const offer = ref(null)
const request = new AbortController()
const link = path => consoleLink(origin, path, source.value, lang.value)
const landing = import.meta.env.VITE_CONSOLE_LANDING_URL || '/'

onMounted(async () => {
  source.value = getSource()
  if (page !== 'product') return
  const timer = setTimeout(() => request.abort(), 8000)
  try {
    offer.value = await visitOffer(origin, source.value, ko ? 'ko-KR' : 'en-US', request.signal)
  } finally {
    clearTimeout(timer)
  }
})
onBeforeUnmount(() => request.abort())
</script>

<template>
  <slot :demo="link('/demo/outbox-console/')" :portal="link('/portal')" :landing="link(landing)"
    :docs="link(base + '/docs/')" :pricingUrl="link(base + '/pricing/')" />
  <div v-if="offer" class="console-offer" aria-live="polite">
    <p>
      <strong v-if="offer.sandbox">Paddle Sandbox · </strong><strong>{{ offer.price }}</strong> · {{ ko ? '일회성 결제' : 'One-time payment' }}
    </p>
    <p id="console-tax-notice">{{ offer.taxNotice }}</p>
    <p>
      <a class="console-buy" :href="link('/checkout')" rel="noreferrer" aria-describedby="console-tax-notice">{{ ko ? 'Paddle에서 구매하기' : 'Buy with Paddle' }}</a> ·
      <a :href="offer.terms" rel="noreferrer">{{ ko ? '이용 약관' : 'Terms' }}</a> ·
      <a :href="offer.refund" rel="noreferrer">{{ ko ? '환불 정책' : 'Refund policy' }}</a> ·
      <a :href="offer.privacy" rel="noreferrer">{{ ko ? '개인정보 처리방침' : 'Privacy policy' }}</a>
    </p>
  </div>
</template>
