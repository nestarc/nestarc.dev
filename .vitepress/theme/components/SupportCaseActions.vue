<script setup>
import { ref, watch } from 'vue'
import { useData } from 'vitepress'

const props = defineProps({
  ticket: { type: Object, required: true },
  admin: Boolean,
  busy: Boolean,
})
const emit = defineEmits(['change'])
const { lang } = useData()
const t = (en, ko) => lang.value === 'ko' ? ko : en
const confirming = ref(false)

function dismiss() {
  confirming.value = false
}

watch([() => props.ticket.deletionRequestedAt, () => props.ticket.deletionApprovedAt], dismiss)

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
      <div v-if="!admin || ticket.deletionRequestedAt" class="sc-tool-row">
        <span v-if="ticket.deletionRequestedAt" role="status">{{ t('Deletion requested', '삭제 요청 중') }}</span>
        <button v-if="ticket.deletionRequestedAt && !admin" type="button" :disabled="busy" @click="deleteAction('cancel')">
          {{ t('Cancel request', '삭제 요청 취소') }}
        </button>
        <button v-else type="button" class="sc-delete"
          :disabled="busy" :aria-expanded="confirming" @click="confirming = !confirming">
          {{ admin ? t('Approve deletion', '삭제 승인') : t('Request deletion', '삭제 요청') }}
        </button>
      </div>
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
