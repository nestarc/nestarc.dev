<script setup>
import { adoptionPaths } from '../../../data/package-catalog.mjs'

const rows = adoptionPaths.flatMap(stage =>
  stage.packages.map(pkg => ({ ...pkg, path: stage.path })))
</script>

<template>
  <table aria-label="Package adoption details" data-catalog-surface="adoption-package-table" tabindex="0">
    <thead>
      <tr>
        <th scope="col">Package</th>
        <th scope="col">Path</th>
        <th scope="col">Requires Code Changes?</th>
        <th scope="col">Depends On</th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="row in rows"
        :key="row.slug"
        data-catalog-surface="adoption-package-table"
        :data-catalog-package="row.slug"
        :data-version="row.version"
        :data-status="row.supportStatus"
      >
        <td><a :href="`/packages/${row.slug}/`">{{ row.slug }}</a></td>
        <td>{{ row.path }}</td>
        <td>{{ row.requiresCodeChanges }}</td>
        <td>{{ row.dependsOn }}</td>
      </tr>
    </tbody>
  </table>
</template>
