<script setup>
import { packageCatalog } from '../../../data/package-catalog.mjs'
import { packageLink } from '../../package-locales.mjs'

const props = defineProps({
  locale: {
    type: String,
    default: 'en',
    validator: (value) => value === 'en' || value === 'ko',
  },
})

const cards = packageCatalog.map(pkg => ({ ...pkg, ...packageLink(pkg.slug, props.locale) }))
</script>

<template>
  <div class="package-grid" data-catalog-surface="home-packages">
    <a
      v-for="pkg in cards"
      :key="pkg.slug"
      class="package-card"
      :href="pkg.link"
      data-catalog-surface="home-packages"
      :data-catalog-package="pkg.slug"
      :data-version="pkg.version"
      :data-status="pkg.supportStatus"
    >
      <span class="status">{{ pkg.supportStatus }} · v{{ pkg.version }}</span>
      <span class="title">{{ pkg.text }}</span>
      <p>{{ pkg.homeSummary[locale] }}</p>
    </a>
  </div>
</template>
