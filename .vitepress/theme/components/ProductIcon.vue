<script setup>
defineProps({ name: { type: String, required: true } })
const paths = {
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  layers: 'M2 7 12 2l10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',
  terminal: 'm3 5 7 7-7 7m11 0h7',
}
</script>

<template>
  <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path :d="paths[name]" />
  </svg>
</template>
