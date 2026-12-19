<script setup>
import { useData } from 'vitepress'
import ConsoleActions from './ConsoleActions.vue'
import ConsolePreview from './ConsolePreview.vue'
import ProductIcon from './ProductIcon.vue'
import './products.css'

const { lang } = useData()
const ko = lang.value === 'ko'
const base = ko ? '/ko' : ''
const support = base + '/support/?product=outbox-console'
const pricing = ko ? '가격 및 라이선스' : 'Pricing and licensing'
const installation = ko ? '설치 안내' : 'Installation guide'
const contact = ko ? '구매 문의 및 고객 지원' : 'Sales and support'
</script>

<template>
  <main class="product-page outbox-overview">
    <ConsoleActions page="product" v-slot="{ demo, portal, landing, docs, pricingUrl }">
      <header class="outbox-hero">
        <div>
          <slot name="intro" />
          <div class="product-buttons">
            <a v-if="landing" class="product-button" :href="landing" rel="noreferrer">
              {{ ko ? '제품 사이트 방문' : 'Visit product site' }} <ProductIcon name="external" />
            </a>
            <a class="product-button" :class="{ secondary: landing }" :href="demo" rel="noreferrer">
              <ProductIcon name="play" /> {{ ko ? '데모 체험하기' : 'Try the demo' }} <ProductIcon name="external" />
            </a>
            <a v-if="!landing" class="product-button secondary" :href="pricingUrl" rel="noreferrer">
              {{ pricing }} <ProductIcon name="external" />
            </a>
          </div>
          <div class="product-links">
            <a v-if="landing" :href="pricingUrl" rel="noreferrer">{{ pricing }} <ProductIcon name="external" /></a>
            <a :href="docs" rel="noreferrer">{{ installation }} <ProductIcon name="external" /></a>
            <a v-if="!landing" :href="support">{{ contact }}</a>
          </div>
        </div>
        <ConsolePreview />
      </header>
      <section class="outbox-recovery">
        <slot name="recovery" />
        <ol>
          <li v-for="step in ['event', 'retry', 'history']" :key="step">
            <ProductIcon :name="step" />
            <slot :name="step" />
          </li>
        </ol>
        <slot name="operations" />
        <a :href="base + '/guide/retry-failed-outbox-events'">
          {{ ko ? '실패 이벤트 복구 가이드 읽기' : 'Read the recovery guide' }} <ProductIcon name="arrow" />
        </a>
      </section>
      <section class="outbox-install">
        <div>
          <slot name="install" />
          <a :href="docs" rel="noreferrer">{{ installation }} <ProductIcon name="external" /></a>
        </div>
        <div class="outbox-contact">
          <a :href="support">{{ contact }}</a>
          <a :href="portal" rel="noreferrer">{{ ko ? '고객 포털' : 'Customer portal' }} <ProductIcon name="external" /></a>
        </div>
      </section>
    </ConsoleActions>
  </main>
</template>
