<script setup>
import { computed, nextTick, ref } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const ko = computed(() => lang.value === 'ko')
const stage = ref(0)
const permission = ref('unchanged')
const choices = ref(null)
const blocked = computed(() => stage.value === 3 && permission.value !== 'unchanged')
const step = computed(() => blocked.value ? 'blocked' : ['start', 'pending', 'approved', 'unknown', 'executed'][stage.value])
const done = computed(() => blocked.value || step.value === 'executed')
const resetLabel = computed(() => ko.value ? '처음부터' : 'Reset')
const steps = computed(() => ko.value
  ? ['에이전트 제안', '담당자 승인', '워커 실행', '결과 조회']
  : ['Propose', 'Approve', 'Execute', 'Inspect'])
const messages = computed(() => ko.value ? {
  start: '에이전트가 회원을 관리자로 승격하도록 제안합니다. 승인과 실행은 별도의 주체가 맡습니다.',
  pending: '담당자가 대상 회원과 변경 전후 역할을 검토합니다. 승인해도 회원 역할은 그대로입니다.',
  approved: '승인 당시 권한 발급 ID는 p1입니다. 워커는 실행 직전에 bindApproval로 현재 발급 ID를 대조합니다.',
  unknown: '워커의 응답이 끊겼습니다. 원래 위임 정보와 같은 actionId로 실행 기록을 조회하세요.',
  executed: 'get()으로 저장된 결과를 확인했습니다. 회원의 역할은 한 번만 바뀌었습니다.',
  withdrawn: '담당자의 승인 권한이 회수돼 워커가 역할을 변경하기 전에 중단했습니다.',
  reissued: '재발급된 권한 p2는 승인 당시의 p1과 다릅니다. 변경이 여전히 필요하면 새로 제안하고 승인받으세요.',
} : {
  start: 'The agent can propose a promotion. A person approves it and a separate worker applies it.',
  pending: 'Review the member and both roles. Approving the proposal leaves the current role unchanged.',
  approved: 'The permission ID was p1 at approval. Before execution the worker uses bindApproval to check the current ID.',
  unknown: 'The worker’s response was lost. Inspect the same actionId under the original delegation.',
  executed: 'get() returned the stored result. The role changed once.',
  withdrawn: 'The reviewer lost approval rights. The worker stopped before changing the role.',
  reissued: 'The new permission p2 differs from p1 at approval. If the change is still needed, propose it again for fresh approval.',
})

function reset() {
  stage.value = 0
  permission.value = 'unchanged'
}

async function advance() {
  if (done.value) return reset()
  stage.value++
  if (step.value === 'approved') {
    await nextTick()
    choices.value?.querySelector('input:checked')?.focus({ preventScroll: true })
  }
}
</script>

<template>
  <section class="role-change-lab" :data-step="step" :aria-label="ko ? '역할 변경 실습' : 'Role change exercise'">
    <div class="caption">{{ ko ? '브라우저 시뮬레이션 · DB 연결 없음' : 'Browser simulation · No database calls' }}</div>
    <div class="request"><code>ticket-1</code> <strong>member-1</strong> member → admin</div>
    <div class="steps" aria-hidden="true">
      <span v-for="(label, i) in steps" :key="label" :class="{ active: i < stage, failed: blocked && i === 2 }">
        {{ label }}
      </span>
    </div>
    <div role="status" aria-atomic="true">
      <strong v-if="blocked" class="error">{{ permission === 'withdrawn' ? 'FORBIDDEN' : 'STALE_PLAN' }}</strong>
      <strong v-else-if="step === 'unknown'">{{ ko ? '응답 유실' : 'Response lost' }}</strong>
      <strong v-else-if="stage">{{ step }}</strong>
      <strong v-else>{{ ko ? '역할 변경 요청' : 'Role change request' }}</strong>
      <p>{{ messages[blocked ? permission : step] }}</p>
      <div class="facts">
        <span>actionId <b>{{ stage ? 'act-01' : '—' }}</b></span>
        <span>{{ ko ? '현재 역할' : 'Current role' }} <b>{{ step === 'unknown' ? '?' : step === 'executed' ? 'admin' : 'member' }}</b></span>
        <span>{{ ko ? '변경 횟수' : 'Changes' }} <b>{{ step === 'unknown' ? '?' : step === 'executed' ? 1 : 0 }}</b></span>
      </div>
    </div>
    <fieldset v-if="step === 'approved'" ref="choices">
      <legend>{{ ko ? '승인 후 담당자의 권한' : 'Reviewer permission after approval' }}</legend>
      <div class="choices">
        <label v-for="(label, key) in (ko
          ? { unchanged: '유지', withdrawn: '회수', reissued: '재발급' }
          : { unchanged: 'Unchanged', withdrawn: 'Withdrawn', reissued: 'Reissued' })" :key="key">
          <input v-model="permission" type="radio" name="lab-permission" :value="key">
          <span>{{ label }}</span>
        </label>
      </div>
    </fieldset>
    <div class="controls">
      <button type="button" class="primary" :class="done ? 'reset' : 'advance'" @click="advance">
        {{ done ? resetLabel : step === 'unknown' ? (ko ? 'get()으로 결과 조회' : 'Inspect with get()') : steps[stage] }}
      </button>
      <button v-if="stage && !done" type="button" class="reset" @click="reset">{{ resetLabel }}</button>
    </div>
  </section>
</template>

<style scoped>
.role-change-lab {
  margin: 20px 0;
  padding: clamp(14px, 3vw, 22px);
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.55;
  overflow-wrap: anywhere;
  word-break: keep-all;
}
.caption, .facts, .steps { color: var(--vp-c-text-2); font-size: 13px; }
.request, .controls { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 12px; }
.request { margin: 6px 0 18px; font-size: 16px; }
.steps, .choices { display: flex; gap: 5px; text-align: center; }
.steps span { flex: 1; padding: 5px 1px; border-top: 3px solid var(--vp-c-divider); }
.steps .active { border-color: var(--vp-c-brand-2); color: var(--vp-c-text-1); }
.steps .failed { border-color: var(--vp-c-danger-1); }
[role="status"] { margin-top: 10px; padding: 14px; border-radius: 8px; background: var(--vp-c-bg-soft); }
[role="status"] p { margin: 4px 0 12px; line-height: 1.6; }
.error { color: var(--vp-c-danger-1); }
.facts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; border-top: 1px solid var(--vp-c-divider); padding-top: 10px; }
.facts b { display: block; font: 600 14px/1.5 var(--vp-font-family-mono); color: var(--vp-c-text-1); }
fieldset { min-width: 0; margin: 14px 0 0; padding: 0; border: 0; }
legend { padding: 0; font-weight: 600; margin-bottom: 6px; }
label { position: relative; flex: 1; cursor: pointer; }
input { position: absolute; opacity: 0; }
label span, button { display: grid; place-items: center; min-height: 44px; border-radius: 6px; font-weight: 600; }
label span { height: 100%; background: var(--vp-c-bg-soft); padding: 4px; }
button { padding: 6px 14px; }
label:hover span, button:hover { background: var(--vp-c-default-soft); }
input:checked + span, .primary { background: var(--vp-c-brand-2); color: white; }
input:checked + span::before { content: '✓'; position: absolute; left: 8px; }
.choices label span { padding-inline: 18px; }
.primary:hover { background: #065f46; }
input:focus-visible + span, button:focus-visible { outline: 2px solid var(--vp-c-text-1); outline-offset: 2px; }
.controls { margin-top: 16px; }
@media (max-width: 420px) {
  :lang(en) .choices { flex-direction: column; }
}
@media (max-width: 380px) {
  .choices { flex-direction: column; }
  .steps, .facts { font-size: 12px; }
}
</style>
