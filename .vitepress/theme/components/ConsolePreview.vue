<script setup>
import { computed, ref } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const ko = computed(() => lang.value === 'ko')
const src = computed(() => ko.value ? '/outbox-console-preview-ko.png' : '/outbox-console-preview-en.png')
const description = computed(() => ko.value
  ? 'Outbox Console에서 invoice.issued 이벤트의 마지막 오류와 재처리 이력을 확인하는 화면'
  : 'Outbox Console showing the last error and retry history for a failed invoice.issued event')
const dialog = ref(null)
</script>

<template>
  <button
    type="button"
    class="console-preview"
    aria-haspopup="dialog"
    :aria-label="ko ? 'Outbox Console 화면 확대' : 'Enlarge Outbox Console screenshot'"
    @click="dialog.showModal()"
  >
    <img :src="src" :alt="description" width="1440" height="920">
    <span class="expand" aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M15 4h5v5M20 4l-6 6M9 20H4v-5m0 5 6-6" />
      </svg>
    </span>
  </button>
  <dialog ref="dialog" class="preview-dialog"
    :aria-label="ko ? 'Outbox Console 확대 화면' : 'Outbox Console screenshot'"
    @click.self="dialog.close()">
    <div class="preview-bar">
      <span>Outbox Console</span>
      <button type="button" autofocus :aria-label="ko ? '닫기' : 'Close'" @click="dialog.close()">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M6 6l12 12M6 18 18 6" />
        </svg>
      </button>
    </div>
    <div class="preview-scroll" tabindex="0" role="region"
      :aria-label="ko ? '스크롤하여 전체 화면 보기' : 'Scroll to explore the full screenshot'">
      <img :src="src" :alt="description" width="1440" height="920">
    </div>
  </dialog>
</template>

<style scoped>
.console-preview {
  position: relative;
  display: block;
  width: 100%;
  min-width: 0;
  align-self: center;
  overflow: hidden;
  border-radius: 12px;
  box-shadow: 0 16px 44px -14px rgb(77 40 153 / 28%);
  cursor: zoom-in;
}
.console-preview img { width: 100%; }
.console-preview:focus-visible { outline: 3px solid #9673ff; outline-offset: 4px; }
.expand {
  position: absolute;
  right: 12px;
  bottom: 12px;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 1px solid rgb(255 255 255 / 28%);
  border-radius: 9px;
  color: white;
  background: rgb(24 23 32 / 92%);
}
.console-preview:is(:hover, :focus-visible) .expand { background: #6341bc; }
.preview-dialog {
  width: min(1440px, 100vw - 32px);
  max-width: none;
  max-height: none;
  margin: auto;
  padding: 0;
  border: 0;
  border-radius: 12px;
  background: #17161e;
  color: #fff;
  overflow: hidden;
  color-scheme: dark;
}
.preview-dialog::backdrop { background: rgb(10 8 20 / 75%); }
.preview-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 4px 0 16px;
  font-size: 14px;
  font-weight: 600;
}
.preview-bar button { display: grid; place-items: center; width: 44px; height: 44px; }
.preview-bar button:hover { color: #c9b5ff; }
.preview-scroll {
  overflow: auto;
  overscroll-behavior: contain;
  max-height: calc(100vh - 76px);
  max-height: calc(100dvh - 76px);
}
.preview-scroll img { width: 100%; min-width: 1120px; }
.preview-dialog :focus-visible { outline: 2px solid #c9b5ff; outline-offset: -3px; }
</style>
