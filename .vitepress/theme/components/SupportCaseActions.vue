<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useData } from 'vitepress'

const props = defineProps({
  ticket: { type: Object, required: true },
  purchase: Object,
  salesEnabled: Boolean,
  portalUrl: String,
  admin: Boolean,
  busy: Boolean,
})
const emit = defineEmits(['change'])
const { lang } = useData()
const t = (en, ko) => lang.value === 'ko' ? ko : en
const linking = ref(false)
const confirming = ref(false)
const input = ref(null)
const code = ref('')
const invalid = ref(false)
const canLink = computed(() => props.salesEnabled && !props.admin && !props.purchase &&
  props.ticket.product === 'outbox-console' && props.ticket.status === 'open' && !props.ticket.deletionApprovedAt)
const supportStatus = computed(() => ({
  active: t('Technical support active', '기술 지원 기간 내'),
  expired: t('Technical support expired', '기술 지원 기간 만료'),
  revoked: t('Purchase revoked', '구매 취소됨'),
  unavailable: t('Purchase linked. Status temporarily unavailable.', '구매 내역이 연결되었습니다. 지금은 상태를 확인할 수 없습니다.'),
})[props.purchase?.status])
const expiry = computed(() => props.purchase?.expiresAt
  ? new Date(props.purchase.expiresAt).toLocaleDateString(t('en-US', 'ko-KR'), { dateStyle: 'medium' })
  : '')
const portal = computed(() => {
  if (!props.portalUrl) return null
  try {
    const url = new URL(props.portalUrl)
    return url.protocol === 'https:' || (url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
      ? url.href : null
  } catch { return null }
})

function dismiss() {
  confirming.value = linking.value = invalid.value = false
  code.value = ''
}

watch([() => props.ticket.deletionRequestedAt, () => props.ticket.deletionApprovedAt, canLink], dismiss)

function toggleLink() {
  const open = !linking.value
  dismiss()
  linking.value = open
  if (open) nextTick(() => input.value?.focus())
}
function submitCode() {
  if (!canLink.value || props.busy) return
  const value = code.value.trim()
  // Only the short-lived support code may be sent to this endpoint.
  if (!/^ocs_[A-Za-z0-9_-]{24}$/.test(value)) {
    code.value = ''
    invalid.value = true
    input.value?.focus()
    return
  }
  code.value = ''
  invalid.value = false
  emit('change', { code: value }, 'purchase')
}
function toggleConfirm() {
  const open = !confirming.value
  dismiss()
  confirming.value = open
}
function deleteAction(action) {
  if (props.busy || props.ticket.deletionApprovedAt || (action !== 'cancel' && !confirming.value)) return
  dismiss()
  emit('change', { action }, 'deletion')
}
</script>

<template>
  <div class="sc-tools" @keydown.esc="dismiss">
    <p v-if="ticket.deletionApprovedAt" role="status" class="sc-readonly">
      {{ t('Deletion approved. This case and its attachments are queued for permanent deletion.', '삭제가 승인되었습니다. 문의와 첨부파일은 순차적으로 영구 삭제됩니다.') }}
    </p>
    <template v-else>
      <div v-if="salesEnabled && purchase" class="sc-proof">
        <strong :class="{ 'sc-staff': purchase.status === 'active' }">{{ supportStatus }}</strong>
        <span v-if="purchase.version">{{ t('Version', '버전') }} {{ purchase.version }}</span>
        <span v-if="expiry && ['active', 'expired'].includes(purchase.status)">{{ t('Support end date', '지원 종료일') }} {{ expiry }}</span>
        <span v-if="admin && purchase.transactionId">{{ t('Transaction ID', '거래 ID') }} {{ purchase.transactionId }}</span>
      </div>
      <div v-if="canLink || !admin || ticket.deletionRequestedAt" class="sc-tool-row">
        <button v-if="canLink" type="button" class="sc-link" :disabled="busy" :aria-expanded="linking" @click="toggleLink">
          {{ t('Link purchase', '구매 내역 연결') }}
        </button>
        <span v-if="ticket.deletionRequestedAt" role="status">{{ t('Deletion requested', '삭제 요청 중') }}</span>
        <button v-if="ticket.deletionRequestedAt && !admin" type="button" :disabled="busy" @click="deleteAction('cancel')">
          {{ t('Cancel request', '삭제 요청 취소') }}
        </button>
        <button v-else type="button" class="sc-delete"
          :disabled="busy" :aria-expanded="confirming" @click="toggleConfirm">
          {{ admin ? t('Approve deletion', '삭제 승인') : t('Request deletion', '삭제 요청') }}
        </button>
      </div>
      <form v-if="canLink && linking" class="sc-panel" @submit.prevent="submitCode">
        <p>
          {{ t('Optional. Your purchase includes 12 months of technical support.', '구매 내역 연결은 선택 사항입니다. 구매 시 12개월간 기술 지원이 포함됩니다.') }}
          <a v-if="portal" :href="portal" target="_blank" rel="noreferrer">{{ t('Get a code in the customer portal', '고객 포털에서 코드 받기') }} ↗</a>
        </p>
        <label for="sc-code">{{ t('One-time support code', '일회용 지원 코드') }}</label>
        <div class="sc-code-row">
          <input ref="input" id="sc-code" v-model="code" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"
            :disabled="busy" :aria-invalid="invalid" aria-describedby="sc-code-hint" placeholder="ocs_…" required @input="invalid = false">
          <button type="submit" class="sc-primary" :disabled="busy || !code.trim()">{{ t('Verify code', '코드 확인') }}</button>
        </div>
        <p id="sc-code-hint">{{ t('Use only the code starting with ocs_. Never enter your license key.', 'ocs_로 시작하는 코드만 입력하세요. 라이선스 키는 입력하지 마세요.') }}</p>
        <p v-if="invalid" class="sc-warning" role="alert">{{ t('Check the one-time code from the portal.', '포털에서 받은 일회용 코드를 확인하세요.') }}</p>
      </form>
      <div v-if="confirming" class="sc-panel" role="group" aria-labelledby="sc-delete-heading">
        <strong id="sc-delete-heading">{{ admin ? t('Approve permanent deletion?', '영구 삭제를 승인할까요?') : t('Request permanent deletion?', '영구 삭제를 요청할까요?') }}</strong>
        <p>{{ admin
          ? t('Approval queues the entire conversation and its attachments for deletion. You cannot undo this.', '승인하면 대화 전체와 첨부파일이 삭제 대기 상태가 되며 되돌릴 수 없습니다.')
          : t('You can cancel until an administrator approves. After approval, this conversation and all attachments will be permanently deleted.', '관리자가 승인하기 전까지 취소할 수 있습니다. 승인 후 대화 전체와 첨부파일이 영구 삭제됩니다.') }}</p>
        <div class="sc-choices-row">
          <button type="button" class="sc-secondary" :disabled="busy" @click="dismiss">{{ t('Cancel', '취소') }}</button>
          <button type="button" class="sc-secondary sc-danger" :disabled="busy" @click="deleteAction(admin ? 'approve' : 'request')">
            {{ admin ? t('Confirm approval', '삭제 승인 확정') : t('Confirm request', '삭제 요청 확정') }}
          </button>
        </div>
      </div>
    </template>
  </div>
</template>
