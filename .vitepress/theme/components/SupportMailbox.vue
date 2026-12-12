<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useData } from 'vitepress'

const props = defineProps({ api: { type: Function, required: true } })
const { lang } = useData()
const t = (en, ko) => lang.value === 'ko' ? ko : en
const recipients = ['support', 'contact', 'sales', 'billing', 'privacy', 'security']
const recipient = ref('all')
const offset = ref(0)
const rows = ref([])
const more = ref(false)
const unread = ref(null)
const mail = ref(null)
const busy = ref(false)
const warning = ref('')
const notice = ref('')
const reviewing = ref(false)
const list = ref(null)
const lastRow = ref(null)
const title = ref(null)
const editor = ref(null)
const denied = ref(false)
const pendingPanel = ref(null)
const pending = ref(null)
const pendingOffset = ref(0)
const pendingBusy = ref(false)
const pendingError = ref(false)
let pendingVersion = 0
// Keep unfinished replies per message in this component only. A retry of the
// same submission must reuse its key if the response was lost.
const drafts = reactive(new Map())
const draft = computed(() => drafts.get(mail.value?.id))
let disposed = false
function guardDrafts(event) {
  if (![...drafts.values()].some(d => d.body.trim())) return
  event.preventDefault()
  event.returnValue = true
}
onBeforeUnmount(() => {
  disposed = true
  clearPending()
  drafts.clear()
  window.removeEventListener('beforeunload', guardDrafts)
})
onMounted(() => {
  window.addEventListener('beforeunload', guardDrafts)
  refresh()
})

const path = id => '/mailbox/' + encodeURIComponent(id)
const subject = row => row.subject || t('(No subject)', '(제목 없음)')
function date(value, compact = false) {
  return new Date(value).toLocaleString(t('en-US', 'ko-KR'), compact
    ? { month: 'short', day: 'numeric' } : { dateStyle: 'medium', timeStyle: 'short' })
}
function statusLabel(status) {
  return ({
    queued: t('Queued', '발송 대기'), sending: t('Sending', '발송 중'),
    sent: t('Sent', '발송 완료'), failed: t('Failed', '발송 실패'),
    uncertain: t('Delivery unconfirmed. Check before resending.', '발송 여부를 확인한 뒤 다시 보내세요.'),
  })[status] || t('Status unavailable', '상태 확인 불가')
}

function clearPending() {
  pendingVersion++
  pending.value = null
  pendingOffset.value = 0
  pendingBusy.value = pendingError.value = false
}
function denyAccess() {
  denied.value = true
  mail.value = unread.value = null
  rows.value = []
  drafts.clear()
  clearPending()
}
function toggleMailbox(event) {
  reviewing.value = false
  if (!event.target.open && pendingPanel.value) {
    pendingPanel.value.open = false
    clearPending()
  }
}
async function loadPending(next = 0) {
  if (disposed || denied.value || pendingBusy.value || !pendingPanel.value?.open) return
  const version = ++pendingVersion
  pendingBusy.value = true
  pendingError.value = false
  pending.value = null
  try {
    const data = await props.api('/mailbox/pending?offset=' + next)
    if (version !== pendingVersion) return
    pending.value = data
    pendingOffset.value = next
  } catch (status) {
    if (version !== pendingVersion) return
    if (status === 401 || status === 403) denyAccess()
    else pendingError.value = true
  } finally {
    if (version === pendingVersion) pendingBusy.value = false
  }
}

async function perform(task) {
  if (busy.value || disposed || denied.value) return
  busy.value = true
  warning.value = notice.value = ''
  reviewing.value = false
  try {
    await task()
  } catch (status) {
    if (status === 401 || status === 403) {
      denyAccess()
    } else if (status === 404 || status === 410) {
      mail.value = null
      warning.value = t('Message unavailable. Refresh the mailbox.', '메일을 찾을 수 없습니다. 메일함을 새로고침하세요.')
    } else {
      warning.value = ({
        400: t('Check the text and remove credentials or private links.', '답변 내용에 인증 정보나 비공개 링크가 있는지 확인하세요.'),
        409: t('Refresh the message to check its latest status.', '메일을 새로고침하여 현재 상태를 확인하세요.'),
        413: t('Shorten the reply and try again.', '답변을 줄인 뒤 다시 시도하세요.'),
        429: t('Too many requests. Try again later.', '요청이 많습니다. 잠시 후 다시 시도하세요.'),
      })[status] || t('Mailbox unavailable. Refresh to check the latest status.', '메일함에 연결할 수 없습니다. 새로고침하여 상태를 확인하세요.')
    }
  } finally {
    busy.value = false
  }
}

async function fetchRows() {
  const data = await props.api('/mailbox?offset=' + offset.value + '&recipient=' + recipient.value)
  rows.value = data.items
  more.value = data.more
  unread.value = data.unread
}
function changePage(next) {
  perform(async () => {
    mail.value = null
    rows.value = []
    more.value = false
    offset.value = next
    await fetchRows()
    if (list.value) list.value.scrollTop = 0
  })
}
async function markRead() {
  const item = mail.value
  if (!item || item.read || disposed) return
  await props.api(path(item.id) + '/read', {})
  item.read = true
  const row = rows.value.find(row => row.id === item.id)
  if (row) row.read = true
  if (unread.value !== null) unread.value = Math.max(0, unread.value - 1)
}
function openMail(id, button) {
  perform(async () => {
    lastRow.value = button
    mail.value = null
    mail.value = await props.api(path(id))
    await nextTick()
    title.value?.focus()
    await markRead()
  })
}
async function reload() {
  if (mail.value && !disposed) {
    mail.value = await props.api(path(mail.value.id))
    await markRead()
  }
  if (!disposed) await fetchRows()
}
function refresh() { perform(reload) }
async function back() {
  reviewing.value = false
  mail.value = null
  await nextTick()
  lastRow.value?.focus()
}
async function edit() {
  if (!draft.value) drafts.set(mail.value.id, { body: '' })
  reviewing.value = false
  await nextTick()
  editor.value?.focus()
}
function send() {
  const item = mail.value
  const current = draft.value
  const body = current?.body.trim()
  if (!reviewing.value || !item?.canReply || !body || body.length > 5000) return
  perform(async () => {
    if (current.attempt?.body !== body) current.attempt = { body, requestId: crypto.randomUUID() }
    await props.api(path(item.id) + '/reply', current.attempt)
    drafts.delete(item.id)
    notice.value = t('Reply submitted. Check delivery status below.', '답변을 접수했습니다. 아래에서 발송 상태를 확인하세요.')
    await reload()
  })
}
</script>

<template>
  <p v-if="denied" role="alert" class="sc-warning">{{ t('Mailbox access unavailable. Sign in again.', '메일함 접근 권한을 확인하고 다시 로그인하세요.') }}</p>
  <details v-else class="mailbox" @toggle="toggleMailbox">
    <summary>
      {{ t('Admin mailbox', '관리자 메일함') }}
      <span v-if="unread !== null" class="sc-count" :class="{ 'sc-positive': unread }">
        {{ t('Unread', '읽지 않음') }} {{ unread }}
      </span>
      <span v-else-if="warning" class="sc-warning">{{ t('Unavailable', '연결 불가') }}</span>
    </summary>
    <details ref="pendingPanel" class="pending" @toggle.stop="$event.target.open ? loadPending() : clearPending()">
      <summary>{{ t('Awaiting sender confirmation', '발신자 확인 대기') }} <bdi>support@nestarc.dev</bdi></summary>
      <div class="pending-content" :aria-busy="pendingBusy">
        <p class="sc-muted">{{ t('Read only. When the sender confirms, the inquiry appears in Cases. Unconfirmed inquiries expire after 24 hours.', '읽기 전용입니다. 발신자가 확인하면 문의 목록에 등록됩니다. 확인하지 않은 문의는 24시간 후 만료됩니다.') }}</p>
        <p v-if="pendingBusy" role="status">{{ t('Loading…', '불러오는 중…') }}</p>
        <p v-else-if="pendingError" role="alert" class="sc-warning">{{ t('Unable to load pending inquiries. Try refreshing.', '확인 대기 중인 문의를 불러오지 못했습니다. 새로고침해 주세요.') }}</p>
        <div v-else-if="pending?.items.length" class="pending-list" tabindex="0" role="region"
          :aria-label="t('Unconfirmed inquiries', '확인 대기 중인 문의')">
          <article v-for="(item, index) in pending.items" :key="index">
            <strong><bdi>{{ subject(item) }}</bdi></strong>
            <div class="meta">
              <bdi dir="ltr">{{ item.from }}</bdi>
              <time>{{ t('Expires', '만료 예정') }} {{ date(item.expiresAt) }}</time>
            </div>
            <p class="body" dir="auto">{{ item.body || t('(No plain text)', '(텍스트 본문 없음)') }}</p>
          </article>
        </div>
        <p v-else-if="pending" role="status">{{ t('No pending inquiries.', '확인 대기 중인 문의가 없습니다.') }}</p>
        <div class="pager">
          <button type="button" class="link" :disabled="pendingBusy" @click="loadPending(pendingOffset)">
            {{ t('Refresh pending inquiries', '대기 목록 새로고침') }}
          </button>
          <template v-if="pendingOffset || pending?.more">
            <button type="button" class="link" :disabled="pendingBusy || !pendingOffset" @click="loadPending(pendingOffset - 20)">{{ t('Previous', '이전') }}</button>
            <span>{{ t('Page', '페이지') }} {{ pendingOffset / 20 + 1 }}</span>
            <button type="button" class="link" :disabled="pendingBusy || !pending?.more" @click="loadPending(pendingOffset + 20)">{{ t('Next', '다음') }}</button>
          </template>
        </div>
      </div>
    </details>
    <div class="toolbar">
      <label>{{ t('Recipient', '받은 주소') }}
        <select v-model="recipient" :disabled="busy" @change="changePage(0)">
          <option value="all">{{ t('All addresses', '모든 주소') }}</option>
          <option v-for="name in recipients" :key="name" :value="name">{{ name }}@nestarc.dev</option>
        </select>
      </label>
      <button type="button" class="link" :disabled="busy" @click="refresh">{{ t('Refresh mailbox', '메일함 새로고침') }}</button>
    </div>
    <p v-if="notice" class="sc-notice" role="status">{{ notice }}</p>
    <p v-if="warning" class="sc-warning" role="alert">{{ warning }}</p>
    <div class="panes" :class="{ reading: mail }" :aria-busy="busy">
      <div class="inbox">
        <div ref="list" class="items" :aria-label="t('Messages', '받은 메일 목록')" role="group">
          <button v-for="row in rows" :key="row.id" class="sc-row" type="button" :disabled="busy"
            :aria-current="mail?.id === row.id ? 'true' : undefined" @click="openMail(row.id, $event.currentTarget)">
            <strong><bdi>{{ subject(row) }}</bdi></strong>
            <span><bdi dir="ltr">{{ row.from }}</bdi><time :title="date(row.receivedAt)">{{ date(row.receivedAt, true) }}</time></span>
            <span><bdi dir="ltr">{{ row.recipient }}</bdi></span>
            <small v-if="!row.read" class="sc-unread">{{ t('Unread', '읽지 않음') }}</small>
            <small v-if="row.replied">{{ t('Replied', '답변함') }}</small>
            <small v-if="drafts.get(row.id)?.body.trim()">{{ t('Draft', '작성 중') }}</small>
          </button>
          <p v-if="!rows.length && !warning" class="empty" role="status">{{ busy ? t('Loading…', '불러오는 중…') : t('No messages.', '받은 메일이 없습니다.') }}</p>
        </div>
        <div v-if="offset || more" class="pager">
          <button type="button" class="link" :disabled="busy || !offset" @click="changePage(offset - 20)">{{ t('Previous', '이전') }}</button>
          <span>{{ t('Page', '페이지') }} {{ offset / 20 + 1 }}</span>
          <button type="button" class="link" :disabled="busy || !more" @click="changePage(offset + 20)">{{ t('Next', '다음') }}</button>
        </div>
      </div>
      <article v-if="mail" :key="mail.id" class="message">
        <button class="back link" type="button" :disabled="busy" @click="back">← {{ t('All messages', '메일 목록') }}</button>
        <h3 ref="title" tabindex="-1"><bdi>{{ subject(mail) }}</bdi></h3>
        <div class="meta">
          <p>{{ t('From', '보낸 사람') }} <bdi dir="ltr">{{ mail.from }}</bdi></p>
          <p>{{ t('To', '받은 주소') }} <bdi dir="ltr">{{ mail.recipient }}</bdi></p>
          <time>{{ date(mail.receivedAt) }}</time>
          <button v-if="!mail.read" type="button" class="link" :disabled="busy" @click="perform(markRead)">{{ t('Mark as read', '읽음으로 표시') }}</button>
        </div>
        <p class="body" dir="auto">{{ mail.body || t('(No plain text)', '(텍스트 본문 없음)') }}</p>
        <div class="original">
          <strong v-if="mail.hasAttachments">{{ t('Includes attachments', '첨부파일 있음') }}</strong>
          <a :href="'/support-api' + path(mail.id) + '/original'" download="message.eml" rel="noreferrer">
            {{ t('Download original (.eml)', '원본 다운로드 (.eml)') }}
          </a>
          <p>{{ t('Check the sender before opening links or attachments.', '링크나 첨부파일을 열기 전에 발신자를 확인하세요.') }}</p>
        </div>
        <section v-for="(reply, index) in mail.replies" :key="index" class="reply">
          <div class="meta">
            <strong :class="{ 'sc-warning': ['failed', 'uncertain'].includes(reply.status) }">{{ statusLabel(reply.status) }}</strong>
            <time>{{ date(reply.createdAt) }}</time>
          </div>
          <p class="body" dir="auto">{{ reply.body }}</p>
        </section>
        <p v-if="!mail.canReply" class="sc-muted">{{ t('Replies are unavailable for this message.', '이 메일에는 답변할 수 없습니다.') }}</p>
        <button v-if="mail.canReply && !draft" type="button" class="sc-secondary" :disabled="busy" @click="edit">
          {{ t('Reply by email', '이메일로 답변하기') }}
        </button>
        <div v-if="draft" class="compose" @keydown.esc="!busy && edit()">
          <strong>{{ t('Reply to', '받는 사람') }} <bdi dir="ltr">{{ mail.from }}</bdi></strong>
          <p class="sc-muted">{{ t('Send from', '보내는 주소') }} <bdi dir="ltr">{{ mail.recipient }}</bdi></p>
          <label>{{ t('Reply', '답변 내용') }}
            <textarea ref="editor" v-model="draft.body" :readonly="reviewing || busy || !mail.canReply" rows="5" maxlength="5000" autocomplete="off" />
          </label>
          <p v-if="reviewing" role="status" class="sc-readonly confirm">
            {{ t('Send this email to', '이 주소로 답변을 발송할까요?') }} <bdi dir="ltr">{{ mail.from }}</bdi>
          </p>
          <div v-if="mail.canReply" class="sc-choices-row">
            <template v-if="reviewing">
              <button type="button" class="sc-primary" :disabled="busy" @click="send">{{ t('Confirm and send', '확인 후 발송') }}</button>
              <button type="button" class="sc-secondary" :disabled="busy" @click="edit">{{ t('Edit', '수정') }}</button>
            </template>
            <button v-else type="button" class="sc-primary" :disabled="busy || !draft.body.trim()" @click="reviewing = true">
              {{ t('Review reply', '답변 확인') }}
            </button>
          </div>
        </div>
      </article>
      <p v-else class="empty placeholder">{{ t('Select a message to read it.', '목록에서 메일을 선택하세요.') }}</p>
    </div>
  </details>
</template>

<style scoped>
.mailbox { margin-bottom: 20px; border: 1px solid var(--sc-line); border-radius: 12px; font-size: 15px; }
summary { padding: 14px 18px; cursor: pointer; font-weight: 650; }
summary:focus-visible { outline: 2px solid var(--sc-green); outline-offset: 2px; }
summary span { margin-left: 8px; }
.pending { margin: 0 16px 12px; background: var(--vp-c-bg-soft); border-radius: 8px; }
.pending summary { padding: 10px 12px; }
.pending summary bdi { color: var(--sc-muted); font-size: 14px; font-weight: 400; }
.pending-content { padding: 0 12px 4px; }
.pending-list { overflow: auto; max-height: min(42svh, 360px); margin-top: 8px; }
.pending-list:focus-visible { outline: 2px solid var(--sc-green); }
.pending-list article { padding: 10px 0; border-top: 1px solid var(--sc-line); }
.pending-list .meta, .pending-list .body { margin: 4px 0 0; }
.pending .pager { padding: 0; margin-top: 8px; font-size: 14px; }
.toolbar, .toolbar label, .pager, .meta { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 14px; }
.toolbar, .pager { justify-content: space-between; padding: 8px 16px; }
.toolbar { padding-top: 0; }
.toolbar label { max-width: 100%; }
.toolbar select { width: auto; max-width: 100%; }
.link, .original a { color: var(--sc-green); font-weight: 600; }
.link { min-height: 40px; }
.link:hover, .original a { text-decoration: underline; text-underline-offset: 3px; }
.mailbox > .sc-warning, .mailbox > .sc-notice { margin: 0 16px 12px; }
.panes { display: grid; grid-template-columns: minmax(285px, 30%) minmax(0, 1fr); border-top: 1px solid var(--sc-line); }
.inbox { border-right: 1px solid var(--sc-line); }
.items, .message { overflow: auto; max-height: min(68svh, 720px); }
.pager, .reply { border-top: 1px solid var(--sc-line); }
.empty { padding: var(--sc-space); color: var(--sc-muted); text-align: center; align-self: center; }
.message { padding: var(--sc-space); scroll-padding: 20px; }
.meta, .original { color: var(--sc-muted); font-size: 14px; margin: 8px 0 16px; }
.original strong { margin-right: 12px; }
.body { white-space: pre-wrap; margin: 10px 0; }
.reply { padding: 10px 0; }
.compose { display: grid; gap: 8px; }
.compose textarea { margin-top: 6px; }
.confirm { flex-wrap: wrap; }
.meta time { white-space: normal; }
.back { display: none; }
@media (max-width: 760px) {
  .panes { display: block; }
  .reading .inbox, .placeholder { display: none; }
  .message { max-height: none; }
  .back { display: block; margin-bottom: 8px; }
  .link { min-height: 44px; }
  .inbox { border: 0; }
}
</style>
