<script setup>
import { ref, toRefs, watch } from 'vue'
import { supportProducts } from '../../../data/support-products.mjs'
import { useData } from 'vitepress'

const props = defineProps({ creating: Boolean, busy: Boolean, sending: Boolean, emailReply: Boolean, emailOnly: Boolean, draft: { type: Object, required: true }, error: String })
const emit = defineEmits(['submit', 'cancel'])
const { lang } = useData()
const t = (en, ko) => lang.value === 'ko' ? ko : en
const { file, sendEmail, selectedProduct, category, body, subject } = toRefs(props.draft)
const validation = ref('')

// Keep the same key on a network retry, even after switching between cases.
watch([file, sendEmail, selectedProduct, category, body, subject], () => {
  props.draft.requestId = ''
}, { flush: 'sync' })

function pick(event) {
  const input = event.target
  const selected = input.files[0]
  if (!selected) return
  if (!selected.size || selected.size > 5 * 1024 * 1024 || !/\.(png|jpe?g|txt|log)$/i.test(selected.name)) {
    validation.value = t('Choose a PNG, JPEG, TXT or LOG file up to 5 MB.', '5MB 이하의 PNG, JPEG, TXT, LOG 파일을 선택하세요.')
    file.value = null
  } else {
    validation.value = ''
    file.value = selected
  }
  input.value = ''
}

function submit(event) {
  if (props.busy) return
  if (!body.value.trim() || (props.creating && !subject.value.trim())) {
    validation.value = t('Complete all required fields.', '필수 항목을 입력하세요.')
    return
  }
  const fields = new FormData(event.target)
  if (props.emailOnly) fields.set('sendEmail', 'yes')
  else if (file.value) fields.set('file', file.value)
  const email = fields.get('sendEmail') === 'yes'
  if (!props.draft.requestId || props.draft.email !== email) {
    props.draft.requestId = crypto.randomUUID()
    props.draft.email = email
  }
  fields.set('requestId', props.draft.requestId)
  validation.value = ''
  emit('submit', fields)
}
</script>

<template>
  <form class="sc-composer" :class="{ 'sc-new': creating }" @submit.prevent="submit">
    <template v-if="creating">
      <h2>{{ t('New case', '새 문의') }}</h2>
      <div class="sc-choices">
        <label>{{ t('Product', '제품') }}
          <select v-model="selectedProduct" name="product" required :disabled="busy">
            <option disabled value="">{{ t('Select a product', '제품을 선택하세요') }}</option>
            <option v-for="[key, label] of supportProducts" :key="key" :value="key">{{ label }}</option>
            <option value="other">{{ t('Other Nestarc products', '기타 Nestarc 제품') }}</option>
          </select>
        </label>
        <label>{{ t('Category', '문의 유형') }}
          <select v-model="category" name="category" required :disabled="busy">
            <option value="technical">{{ t('Technical support', '기술 지원') }}</option>
            <option value="purchase">{{ t('Purchase & billing', '구매 및 결제') }}</option>
            <option value="license">{{ t('License & downloads', '라이선스 및 다운로드') }}</option>
            <option value="other">{{ t('Other', '기타') }}</option>
          </select>
        </label>
      </div>
      <label>{{ t('Subject', '제목') }}
        <input v-model="subject" name="subject" maxlength="120" required :readonly="busy"
          :placeholder="t('Summarize the issue', '문의 제목을 입력하세요')">
      </label>
    </template>
    <label>
      <span :class="{ 'sc-visually-hidden': !creating }">{{ creating ? t('Description', '문의 내용') : t('Reply', '답변') }}</span>
      <textarea v-model="body" name="body" :rows="creating ? 6 : 3" maxlength="5000" required :readonly="busy"
        :placeholder="creating ? t('What happened? Include versions and steps to reproduce.', '발생한 문제와 사용 버전, 재현 방법을 알려주세요.')
          : t('Write a reply', '답변을 입력하세요')" />
    </label>
    <p v-if="creating || file" class="sc-muted sc-hint">
      {{ t('Remove secrets, keys and personal data from your message and file.', '본문과 첨부파일에서 비밀번호, 키, 개인정보를 지워주세요.') }}
      {{ t('One PNG, JPEG, TXT or LOG up to 5 MB.', 'PNG, JPEG, TXT, LOG 중 한 개, 최대 5MB') }}
    </p>
    <p v-if="emailOnly" class="sc-muted sc-hint">
      {{ t('This case is not linked to a GitHub account. Send plain text by email and omit sensitive information.', 'GitHub 계정에 연결되지 않은 문의입니다. 본문만 이메일로 전송되므로 민감한 정보는 제외하세요.') }}
    </p>
    <div v-else-if="emailReply && !creating" class="sc-email-reply">
      <label class="sc-check">
        <input v-model="sendEmail" type="checkbox" name="sendEmail" value="yes" :disabled="busy" aria-describedby="sc-reply-hint">
        {{ t('Send reply by email', '답변을 이메일로도 보내기') }}
      </label>
      <p id="sc-reply-hint" class="sc-muted">
        {{ t('Only the text is emailed. Attachments stay here. Never email sensitive details. Uncheck to reply on the site only.', '이메일에는 첨부파일 없이 본문만 전송됩니다. 민감한 답변은 선택을 해제하고 사이트에만 남기세요.') }}
      </p>
    </div>
    <p v-if="validation || error" class="sc-warning" role="alert">{{ validation || error }}</p>
    <div class="sc-compose-actions">
      <button v-if="file" class="sc-attachment" type="button" :disabled="busy" @click="file = null">
        {{ file.name }} · {{ t('Remove', '삭제') }}
      </button>
      <label v-else-if="!emailOnly" class="sc-attachment">
        <input class="sc-visually-hidden" type="file" accept=".png,.jpg,.jpeg,.txt,.log" :disabled="busy" @change="pick">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="m20 11-8.5 8.5A6 6 0 0 1 3 11l8.5-8.5a4 4 0 0 1 5.7 5.7l-8.5 8.5a2 2 0 0 1-2.8-2.8L14 5.8"/>
        </svg>
        {{ t('Attach file', '파일 첨부') }}
      </label>
      <button v-if="creating" type="button" class="sc-secondary" :disabled="busy" @click="emit('cancel')">{{ t('Cancel', '취소') }}</button>
      <button class="sc-primary" type="submit" :disabled="busy || !body.trim() || (creating && !subject.trim())">
        {{ sending ? t('Sending…', '등록 중…') : creating ? t('Submit case', '문의 등록') : emailOnly ? t('Send email reply', '이메일로 답변 보내기') : t('Send reply', '답변 보내기') }}
      </button>
    </div>
  </form>
</template>
