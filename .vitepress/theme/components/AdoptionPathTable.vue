<script setup>
import { adoptionPaths } from '../../../data/package-catalog.mjs'

defineProps({
  view: {
    type: String,
    default: 'overview',
    validator: (value) => value === 'overview' || value === 'roadmap',
  },
})
</script>

<template>
  <table aria-label="Recommended package adoption path" data-catalog-surface="adoption-table" tabindex="0">
    <thead>
      <tr>
        <th scope="col">Path</th>
        <th scope="col">{{ view === 'roadmap' ? 'Goal' : 'Add this layer' }}</th>
        <th scope="col">Packages</th>
        <th v-if="view === 'overview'" scope="col">Use when</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="stage in adoptionPaths" :key="stage.step">
        <td>{{ stage.path }}</td>
        <td>{{ stage.label }}</td>
        <td>
          <template v-for="(pkg, index) in stage.packages" :key="pkg.slug">
            <span v-if="index > 0">, </span>
            <a
              :href="`/packages/${pkg.slug}/`"
              data-catalog-surface="adoption-table"
              :data-catalog-package="pkg.slug"
              :data-version="pkg.version"
              :data-status="pkg.supportStatus"
            >{{ pkg.slug }}</a>
          </template>
        </td>
        <td v-if="view === 'overview'">{{ stage.useWhen }}</td>
      </tr>
    </tbody>
  </table>
</template>
