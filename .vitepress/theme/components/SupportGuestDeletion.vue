<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useData } from 'vitepress'

const props = defineProps({ enabled: Boolean, showEntry: Boolean, api: Function })
const { lang } = useData()
const t = (en, ko) => lang.value === 'ko' ? ko : en
const step = ref('')
const reference = ref('')
const address = ref('')
const busy = ref(false)
const error = ref('')
let token = ''
let version = 0

function reset(next = '') {
  version++
  token = address.value = reference.value = error.value = ''
  busy.value = false
  step.value = next
}

function capture() {
  const fragment = window.location.hash
  if (!fragment.startsWith('#delete-')) return
  window.history.replaceState(window.history.state, '', location.pathname + location.search)
  const match = /^#delete-(request|cancel)=([a-f0-9]{64})$/.exec(fragment)
  reset(match?.[1] || 'invalid')
  token = match?.[2] || ''
}

async function send() {
  if (busy.value || !props.enabled) return
  const current = version
  const start = step.value === 'form'
  if (!start && !token) return
  if (start && !/^(?:N-[0-9a-f]{32}|\[N-[0-9a-f]{32}\])$/i.test(reference.value.trim())) {
    error.value = t('Copy the complete [N-…] reference from the subject.', '이메일 제목의 [N-…] 번호 전체를 복사해 주세요.')
    return
  }
  error.value = ''
  busy.value = true
  try {
    if (start) {
      await props.api('/email/deletion/start', { address: address.value.trim(), reference: reference.value.trim(), lang: lang.value })
      if (current === version) reset('sent')
    } else {
      const action = step.value === 'request' ? 'request' : 'cancel'
      const result = await props.api('/email/deletion/confirm', { token, action })
      if (current !== version) return
      reset(result.pending ? 'pending' : 'canceled')
      token = result.cancelToken || ''
    }
  } catch (status) {
    if (current !== version) return
    if (!start && [400, 404, 409, 410].includes(status)) reset('invalid')
    else error.value = t('Unable to process your request. Please try again.', '지금은 처리할 수 없습니다. 잠시 후 다시 시도해 주세요.')
  } finally {
    if (current === version) busy.value = false
  }
}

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
  <div v-if="enabled && (showEntry || step)" class="sc-guest-delete" @keydown.esc="!busy && reset()">
    <button v-if="!step" class="sc-delete-entry" type="button" @click="reset('form')">
      {{ t('Request or cancel deletion of an email-only case', '이메일 전용 문의 삭제 요청·취소') }}
    </button>
    <section v-else class="sc-panel sc-confirm-mail" aria-labelledby="sc-guest-delete-heading">
      <strong id="sc-guest-delete-heading">{{ t('Email-only case deletion', '이메일 전용 문의 삭제') }}</strong>
      <form v-if="step === 'form'" @submit.prevent="send">
        <p>{{ t('Use the sender address and the [N-…] reference from the confirmation or reply subject. For a linked case, sign in with GitHub.', '문의할 때 사용한 이메일 주소와 확인 메일 또는 답변 제목의 [N-…] 번호를 입력하세요. GitHub에 연결한 문의는 로그인 후 관리하세요.') }}</p>
        <div class="sc-choices">
          <label>{{ t('Sender email', '문의한 이메일 주소') }}
            <input v-model="address" type="email" maxlength="254" autocomplete="email" :disabled="busy" required>
          </label>
          <label>{{ t('Case reference', '이메일 문의 번호') }}
            <input v-model="reference" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"
              placeholder="[N-…]" maxlength="40" :disabled="busy" required>
          </label>
        </div>
        <div class="sc-code-row">
          <button type="submit" class="sc-primary" :disabled="busy">{{ t('Email me a verification link', '이메일로 확인 링크 받기') }}</button>
          <button type="button" class="sc-secondary" :disabled="busy" @click="reset()">{{ t('Close', '닫기') }}</button>
        </div>
      </form>
      <template v-else>
        <div role="status">
          <p v-if="step === 'sent'">{{ t('If the details match, a link will arrive by email. Open it within 15 minutes and confirm your choice. No change has been made yet.', '정보가 일치하면 확인 메일이 도착합니다. 15분 안에 링크를 열고 요청 또는 취소를 확정하세요. 아직 문의 상태는 바뀌지 않았습니다.') }}</p>
          <p v-else-if="step === 'request'">{{ t('Request deletion of this conversation? You can cancel before staff approval. After approval it will be permanently deleted.', '이 문의의 대화 전체를 삭제 요청할까요? 관리자가 승인하기 전까지 취소할 수 있으며, 승인 후에는 영구 삭제됩니다.') }}</p>
          <p v-else-if="step === 'pending'">{{ t('Request received. Cancel here before this link expires, or get a new link before staff approval.', '삭제 요청을 접수했습니다. 승인 전까지 취소할 수 있습니다. 이 화면은 원래 링크가 만료될 때까지 유효합니다. 이후에는 새 링크를 받아 취소하세요.') }}</p>
          <p v-else-if="step === 'cancel'">{{ t('Cancel your pending deletion request? This keeps the case on its regular retention schedule.', '접수된 삭제 요청을 취소할까요? 취소하면 기존 보관 기간이 적용됩니다.') }}</p>
          <p v-else-if="step === 'canceled'">{{ t('Deletion request canceled.', '삭제 요청을 취소했습니다.') }}</p>
          <p v-else>{{ t('This link is no longer valid. Use the latest email or request a new link.', '사용할 수 없는 링크입니다. 최근 메일을 확인하거나 새 링크를 요청하세요.') }}</p>
        </div>
        <div class="sc-code-row">
          <button v-if="step === 'request'" type="button" class="sc-secondary sc-danger" :disabled="busy" @click="send">
            {{ t('Confirm deletion request', '삭제 요청 확정') }}
          </button>
          <button v-else-if="step === 'cancel' || step === 'pending'" type="button" class="sc-primary" :disabled="busy" @click="send">
            {{ t('Cancel deletion request', '삭제 요청 취소') }}
          </button>
          <button v-else-if="step === 'invalid'" type="button" class="sc-primary" @click="reset('form')">{{ t('Get a new link', '새 링크 받기') }}</button>
          <button type="button" class="sc-secondary" :disabled="busy" @click="reset()">{{ t('Close', '닫기') }}</button>
        </div>
      </template>
      <p v-if="error" class="sc-warning" role="alert">{{ error }}</p>
    </section>
  </div>
</template>
