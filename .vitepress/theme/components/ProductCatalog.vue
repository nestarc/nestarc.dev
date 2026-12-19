<script setup>
import { useData } from 'vitepress'
import ConsoleActions from './ConsoleActions.vue'
import ProductIcon from './ProductIcon.vue'
import './products.css'

const { lang } = useData()
const ko = lang.value === 'ko'
const base = ko ? '/ko' : ''
</script>

<template>
  <main class="product-page product-catalog">
    <header><slot name="intro" /></header>
    <section class="product-feature">
      <div class="feature-copy">
        <slot name="featured" />
        <p class="license">{{ ko ? '자체 호스팅 · 상용 라이선스' : 'Self-hosted · Commercial license' }}</p>
        <ConsoleActions page="products" v-slot="{ demo, portal }">
          <div class="product-buttons">
            <a class="product-button" :href="base + '/products/outbox-console/'">
              {{ ko ? 'Outbox Console 살펴보기' : 'Explore Outbox Console' }} <ProductIcon name="arrow" />
            </a>
            <a :href="demo" rel="noreferrer">
              {{ ko ? '데모 체험하기' : 'Try the demo' }} <ProductIcon name="external" />
            </a>
          </div>
          <div class="product-links">
            <a :href="base + '/support/?product=outbox-console'">{{ ko ? '구매 문의 및 고객 지원' : 'Sales and support' }}</a>
            <a :href="portal" rel="noreferrer">
              {{ ko ? '고객 포털' : 'Customer portal' }} <ProductIcon name="external" />
            </a>
          </div>
        </ConsoleActions>
      </div>
      <div class="feature-art">
        <img src="/outbox-layers.png" width="1254" height="1254" alt="" fetchpriority="high">
      </div>
    </section>
    <section class="product-resources">
      <slot name="resources" />
      <div class="resource">
        <span><ProductIcon name="layers" /></span>
        <div><slot name="packages" /></div>
        <a :href="base + '/packages/'">
          {{ ko ? '패키지 둘러보기' : 'Browse packages' }} <ProductIcon name="arrow" />
        </a>
      </div>
      <div class="resource">
        <span><ProductIcon name="terminal" /></span>
        <div><slot name="tool" /></div>
        <a href="/tools/mcp-guard/" hreflang="en">
          {{ ko ? '도구 살펴보기 (영문)' : 'Explore tool' }} <ProductIcon name="arrow" />
        </a>
      </div>
    </section>
  </main>
</template>
