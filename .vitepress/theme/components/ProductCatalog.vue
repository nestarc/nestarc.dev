<script setup>
import { useData } from 'vitepress'
import ProductIcon from './ProductIcon.vue'
import './products.css'

const { lang } = useData()
const ko = lang.value === 'ko'
const base = ko ? '/ko' : ''
</script>

<template>
  <main class="product-page product-catalog">
    <header><slot name="intro" /></header>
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
