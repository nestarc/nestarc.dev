<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useData } from 'vitepress'

const props = defineProps({ enabled: Boolean, user: Object, busy: Boolean, confirm: Function })
const { lang } = useData()
const t = (en, ko) => lang.value === 'ko' ? ko : en
const state = ref('')
const link = ref(false)
const error = ref('')
let token = ''

function reset() {
  token = state.value = error.value = ''
  link.value = false
}
function capture() {
  const fragment = window.location.hash
  if (!fragment.startsWith('#mail=')) return
  // Remove the token before the session check. Only the explicit button submits it.
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
  reset()
  token = /^#mail=([a-f0-9]{64})$/.exec(fragment)?.[1] || ''
  state.value = token ? 'ready' : 'invalid'
}
async function submit() {
  if (!token || props.busy || !props.enabled) return
  const current = token
  const attach = Boolean(props.user && !props.user.admin && link.value)
  error.value = ''
  try {
    await props.confirm(current, attach)
    if (token !== current) return
    token = ''
    state.value = attach ? 'linked' : 'confirmed'
  } catch (status) {
    if (token !== current) return
    if ([400, 404, 409, 410, 422].includes(status)) {
      token = ''
      state.value = 'invalid'
    } else if (status === 429) error.value = t('Too many attempts. Try again later.', '확인 요청이 많습니다. 잠시 후 다시 시도하세요.')
    else if (status === 401 || status === 403)
      error.value = t('Sign in again and reopen the link in your email.', '다시 로그인한 뒤 이메일에 있는 링크를 다시 열어 주세요.')
    else error.value = t('Unable to confirm the inquiry. Please try again.', '문의를 확인할 수 없습니다. 다시 시도하세요.')
  }
}
watch(() => props.user, () => { link.value = false })
onMounted(() => {
  capture()
  window.addEventListener('hashchange', capture)
})
onBeforeUnmount(() => {
  reset()
  window.removeEventListener('hashchange', capture)
})
</script>

<template>
  <section v-if="enabled && state" class="sc-panel sc-confirm-mail" :aria-label="t('Email inquiry', '이메일 문의')">
    <template v-if="state === 'ready'">
      <strong>{{ t('Did you email Nestarc support?', 'Nestarc에 이메일로 문의하셨나요?') }}</strong>
      <p>{{ t('Confirm only if you sent this inquiry. We will reply by email.', '직접 보낸 문의만 확인해 주세요. 답변은 이메일로 보내드립니다.') }}</p>
      <template v-if="user && !user.admin">
        <label class="sc-check">
          <input v-model="link" type="checkbox" :disabled="busy" aria-describedby="sc-link-hint">
          {{ t('Link to my GitHub account', '내 GitHub 계정에 연결') }}
        </label>
        <p id="sc-link-hint">{{ t('Only linked inquiries appear in your inbox here.', '연결한 문의만 이 사이트의 내 문의함에 표시됩니다.') }}</p>
      </template>
      <p v-else-if="!user">{{ t('To see the case here too, sign in with GitHub first, then reopen the link in your email before confirming.', '이 사이트에서도 문의를 보려면 먼저 GitHub로 로그인하고 이메일의 링크를 다시 열어 계정에 연결한 뒤 확인하세요.') }}</p>
      <p v-if="error" class="sc-warning" role="alert">{{ error }}</p>
      <div class="sc-code-row">
        <button type="button" class="sc-primary" :disabled="busy" @click="submit">{{ t('Confirm email inquiry', '이메일 문의 확인') }}</button>
        <button type="button" class="sc-secondary" :disabled="busy" @click="reset">{{ t('Dismiss', '닫기') }}</button>
      </div>
    </template>
    <p v-else-if="state === 'invalid'" class="sc-warning" role="alert">
      {{ t('This link is invalid, expired or already used. Check your latest email from Nestarc.', '유효하지 않거나 만료되었거나 이미 사용한 링크입니다. Nestarc에서 최근에 보낸 이메일을 확인하세요.') }}
    </p>
    <p v-else role="status">{{ state === 'linked'
      ? t('Inquiry confirmed and linked to your account.', '문의를 확인하고 내 계정에 연결했습니다.')
      : t('Inquiry confirmed. Check your email for a reply.', '문의를 확인했습니다. 답변은 이메일로 확인하세요.') }}</p>
  </section>
</template>
