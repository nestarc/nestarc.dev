<script setup>
defineProps({ name: { type: String, required: true } })
const paths = {
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  external: 'M5 19 19 5M7 5h12v12',
  play: 'M5 4a1 1 0 0 1 1.5-.87L21 12 6.5 20.87A1 1 0 0 1 5 20Z',
  layers: 'M2 7 12 2l10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',
  terminal: 'm3 5 7 7-7 7m11 0h7',
  event: 'M14 2H5a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9l-7-7Zm0 0v7h7M7 13h10M7 17h10',
  retry: 'M21 4v6h-6M3 20v-6h6M3 9a9.4 9.4 0 0 1 18 1M21 15a9.4 9.4 0 0 1-18-1',
  history: 'm2 5 2 2 3-4m-5 9 2 2 3-4m-5 9 2 2 3-4M11 5h11m-11 7h11m-11 7h11',
}
</script>

<template>
  <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path :d="paths[name]" />
  </svg>
</template>
