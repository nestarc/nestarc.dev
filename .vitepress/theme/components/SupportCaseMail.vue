<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useData } from 'vitepress'

const props = defineProps({ mail: Object, busy: Boolean, admin: Boolean, open: Boolean, channel: String })
const emit = defineEmits(['change'])
const { lang } = useData()
const t = (en, ko) => lang.value === 'ko' ? ko : en
const editing = ref(false)
const address = ref('')
const code = ref('')
const field = ref(null)
const state = computed(() => props.mail?.state || 'none')
const verification = computed(() => ({
  none: t('Email off', '이메일 수신 안 함'),
  pending: t('Verification pending', '이메일 인증 대기'),
  verified: t('Email verified', '이메일 인증 완료'),
})[state.value])
const delivery = computed(() => ({
  queued: t('Queued', '발송 대기'),
  sending: t('Sending', '발송 중'),
  sent: t('Sent', '발송 완료'),
  failed: t('Failed', '발송 실패'),
  uncertain: t('Delivery unconfirmed', '발송 여부 미확인'),
})[props.mail?.delivery])

function close() {
  editing.value = false
  address.value = code.value = ''
}
function start() {
  editing.value = true
  nextTick(() => field.value?.focus())
}
function submit() {
  if (props.busy || props.admin || !props.open) return
  if (state.value === 'pending' && /^[0-9]{6}$/.test(code.value)) {
    emit('change', { action: 'verify', code: code.value }, 'email')
    code.value = ''
  } else if (state.value === 'none' && address.value.trim()) {
    emit('change', { action: 'request', address: address.value.trim(), lang: lang.value === 'ko' ? 'ko' : 'en' }, 'email')
  }
}
watch([state, () => props.open], ([next], [previous]) => {
  close()
  if (next === 'pending' && previous === 'none') nextTick(() => field.value?.focus())
})
</script>

<template>
  <div v-if="admin" class="sc-mail-line sc-muted" role="status">
    <span>{{ channel === 'email' ? t('Email inquiry', '이메일 문의') : t('Web inquiry', '웹 문의') }}</span>
    <span>{{ verification }} {{ mail?.masked }}</span>
    <span v-if="delivery" :class="{ 'sc-warning': ['failed', 'uncertain'].includes(mail.delivery) }">
      {{ t('Last email', '최근 이메일') }} · {{ delivery }}
    </span>
  </div>
  <div v-else-if="open || state !== 'none'" class="sc-mail sc-muted">
    <div v-if="state === 'none'" class="sc-mail-line">
      <button type="button" :aria-expanded="editing" :disabled="busy" @click="editing ? close() : start()">
        {{ t('Receive replies by email', '답변을 이메일로 받기') }}
      </button>
    </div>
    <div v-else class="sc-mail-line">
      <span role="status">{{ verification }} {{ mail?.masked }}</span>
      <button type="button" :disabled="busy" @click="emit('change', { action: 'disable' }, 'email')">
        {{ t('Turn off email', '이메일 수신 해제') }}
      </button>
    </div>
    <form v-if="open && (editing || state === 'pending')" class="sc-panel" @submit.prevent="submit">
      <template v-if="state === 'pending'">
        <label for="sc-email-code">{{ t('Enter the six-digit code from your email.', '이메일로 받은 인증 코드 6자리를 입력하세요.') }}</label>
        <div class="sc-code-row">
          <input id="sc-email-code" ref="field" v-model="code" type="text" inputmode="numeric" autocomplete="one-time-code"
            pattern="[0-9]{6}" maxlength="6" required :disabled="busy">
          <button class="sc-primary" type="submit" :disabled="busy || !/^[0-9]{6}$/.test(code)">{{ t('Verify email', '이메일 인증') }}</button>
        </div>
      </template>
      <template v-else>
        <label for="sc-email-address">{{ t('Email address for this case', '이 문의의 답변을 받을 이메일 주소') }}</label>
        <div class="sc-code-row">
          <input id="sc-email-address" ref="field" v-model="address" type="email" autocomplete="off" autocapitalize="off"
            spellcheck="false" maxlength="254" required :disabled="busy" aria-describedby="sc-email-hint">
          <button class="sc-primary" type="submit" :disabled="busy || !address.trim()">{{ t('Send code', '인증 코드 받기') }}</button>
        </div>
        <p id="sc-email-hint">{{ t('Verify your address to receive reply text. Attachments and sensitive replies stay in your private inbox.', '이메일을 인증하면 답변 본문을 받을 수 있습니다. 첨부파일과 민감한 답변은 비공개 문의함에서 확인하세요.') }}</p>
      </template>
    </form>
  </div>
</template>
