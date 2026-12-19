<script setup>
import { computed, ref } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const locale = computed(() => lang.value === 'ko' ? 'ko' : 'en')
const selected = ref('reissued')
const scenarios = {
  unchanged: {
    result: 'executed',
    en: { label: 'Unchanged', message: 'The permission still has ID p1. The worker grants admin access and saves the receipt.' },
    ko: { label: '유지', message: '발급 ID가 승인 당시와 같은 p1입니다. 워커가 회원에게 관리자 권한을 부여하고 실행 결과를 저장합니다.' },
  },
  withdrawn: {
    result: 'FORBIDDEN',
    en: { label: 'Withdrawn', message: 'The reviewer no longer has permission. The host denies execution and the member keeps their role.' },
    ko: { label: '회수', message: '승인자에게 현재 권한이 없습니다. 서버가 실행을 거부하고 회원의 역할은 그대로 유지됩니다.' },
  },
  reissued: {
    result: 'STALE_PLAN',
    en: { label: 'Reissued', message: 'The new permission has ID p2. The approval was for p1, so the role stays unchanged. Start a new proposal.' },
    ko: { label: '회수 후 재부여', message: '새 권한의 발급 ID는 p2입니다. 승인 당시의 p1과 달라 역할은 바뀌지 않습니다. 새로 제안하고 다시 승인받으세요.' },
  },
}
const current = computed(() => scenarios[selected.value])
</script>

<template>
  <fieldset class="approval-example">
    <legend>{{ locale === 'ko' ? '실행 시점의 승인 권한' : 'Reviewer permission at execution' }}</legend>
    <div class="choices">
      <label v-for="(item, key) in scenarios" :key="key">
        <input v-model="selected" type="radio" name="reviewer-permission" :value="key">
        <span>{{ item[locale].label }}</span>
      </label>
    </div>
    <div role="status" aria-atomic="true">
      <code :class="selected">{{ current.result }}</code>
      <p>{{ current[locale].message }}</p>
    </div>
  </fieldset>
</template>

<style scoped>
.approval-example {
  min-width: 0;
  margin: 20px 0;
  padding: 12px 18px 18px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  word-break: keep-all;
}
legend { padding: 0 6px; font-size: 14px; font-weight: 600; }
.choices { display: flex; gap: 4px; margin-bottom: 16px; }
label { position: relative; flex: 1; cursor: pointer; }
input { position: absolute; opacity: 0; }
span {
  display: grid;
  height: 100%;
  min-height: 44px;
  place-items: center;
  padding: 6px;
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 14px;
  font-weight: 500;
  text-align: center;
}
label:hover span { background: var(--vp-c-default-soft); }
input:checked + span { background: var(--vp-c-brand-2); color: white; }
input:focus-visible + span { outline: 2px solid var(--vp-c-text-1); outline-offset: 2px; }
.approval-example code.withdrawn { color: var(--vp-c-danger-1); background: var(--vp-c-danger-soft); }
.approval-example code.reissued { color: var(--vp-c-warning-1); background: var(--vp-c-warning-soft); }
.approval-example p { margin: 6px 0 0; line-height: 1.6; }
@media (max-width: 380px) {
  .choices { flex-direction: column; }
}
</style>
