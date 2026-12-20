<script setup>
import { computed } from 'vue'
import { useData } from 'vitepress'
import ApprovalExample from './ApprovalExample.vue'

const { lang } = useData()
const ko = computed(() => lang.value === 'ko')
</script>

<template>
  <section class="home-approval" aria-labelledby="approval-title">
    <h2 id="approval-title">{{ ko ? '지금도 승인이 유효할까요?' : 'Is the approval still valid?' }}</h2>
    <p v-if="ko">
      담당자가 회원을 관리자로 지정하자는 AI의 제안을 승인했습니다.
      이 예제에서는 선택 기능인 <code>bindApproval</code>로 승인자의 권한 발급 ID가 여전히 <code>p1</code>인지 확인합니다.
    </p>
    <p v-else>
      A reviewer approved an agent’s proposal to make a member an admin.
      The optional <code>bindApproval</code> check ties that approval to the reviewer’s original permission ID <code>p1</code>.
    </p>
    <ApprovalExample />
    <a :href="ko ? '/ko/blog/nestjs-ai-agent-human-approval' : '/blog/nestjs-ai-agent-human-approval'">
      {{ ko ? '역할 변경 예제 따라 하기' : 'Walk through the role change' }}
      <span class="vpi-arrow-right" aria-hidden="true" />
    </a>
  </section>
</template>

<style scoped>
.home-approval {
  width: 100%;
  padding: clamp(18px, 2.2vw, 30px);
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  text-align: left;
  font-size: 15px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
  overflow-wrap: anywhere;
}
h2 {
  margin-bottom: 8px;
  color: var(--vp-c-text-1);
  font-weight: 650;
  font-size: 22px;
  line-height: 1.3;
  letter-spacing: -0.02em;
}
code { color: var(--vp-c-text-1); font-size: 0.9em; }
a {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--vp-c-brand-1);
  font-size: 14px;
  font-weight: 600;
}
a:hover { text-decoration: underline; text-underline-offset: 4px; }
.approval-example {
  border: 0;
  margin: 18px 0 12px;
  padding: 0;
}
.approval-example :deep(legend) { padding: 0 0 8px; color: var(--vp-c-text-1); }
.approval-example :deep([role="status"]) {
  min-height: 7.6em;
  padding: 14px 16px;
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  font-size: 14px;
}
.approval-example :deep(code) {
  padding: 3px 6px;
  font-size: 13px;
  font-weight: 600;
  border-radius: 4px;
}
.approval-example :deep(.unchanged) {
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}
</style>
