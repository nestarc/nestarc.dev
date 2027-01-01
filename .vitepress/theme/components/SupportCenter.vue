<script setup>
import { computed, inject, nextTick, onMounted, onBeforeUnmount, reactive, ref } from 'vue'
import { useData } from 'vitepress'
import { supportProducts, supportProduct } from '../../../data/support-products.mjs'
import SupportComposer from './SupportComposer.vue'
import SupportCaseActions from './SupportCaseActions.vue'
import SupportCaseMail from './SupportCaseMail.vue'
import SupportMailbox from './SupportMailbox.vue'
import SupportMailConfirm from './SupportMailConfirm.vue'
import SupportGuestDeletion from './SupportGuestDeletion.vue'
import './support.css'

const { lang } = useData()
const router = inject('supportRouter', null)
const preview = !import.meta.env.SSR && !router
const active = ref(false)
const formVersion = ref(0)
const t = (en, ko) => lang.value === 'ko' ? ko : en
const introduction = computed(() => t(
  'Ask about installation, configuration or integration. Sign in with the same GitHub account to read replies.',
  '설치, 설정, 연동에 관해 문의하세요. 같은 GitHub 계정으로 로그인하면 문의 내역과 답변을 확인할 수 있습니다.',
))
const base = '/support-api'
const phase = ref('loading')
const user = ref(null)
const product = ref('')
const error = ref('')
const formError = ref('')
const actionError = ref('')
const saving = ref('')
const busy = computed(() => !!saving.value)
const mailEnabled = ref(false)
const mailboxEnabled = ref(false)
const mailIntakeOnly = ref(false)
const mailAddress = ref('')
const privacy = computed(() => lang.value === 'ko' ? '/ko/support/privacy' : '/support/privacy')
const emptyCounts = () => ({ open: 0, awaiting: 0, unread: 0, deletion: 0, email: 0, failed: 0, uncertain: 0 })
const counts = ref(emptyCounts())
const notice = ref('')
const health = ref(null)
const healthChecks = computed(() => [
  ['database', t('Database', '데이터베이스')],
  ['files', t('Attachments', '첨부파일')],
  ['retention', t('Retention', '보관 정책')],
])
const filter = ref('open')
const query = ref('')
const rows = ref([])
const more = ref(false)
const loading = ref(false)
const thread = ref(null)
const creating = ref(false)
const focused = ref(false)
const reading = ref(false)
const messages = ref(null)
const detail = ref(null)
const mailbox = ref(null)
const drafts = reactive(new Map())
const dirty = draft => Boolean(draft && (draft.subject.trim() || draft.body.trim() || draft.file))
const hasDrafts = computed(() => mailbox.value?.hasDrafts || [...drafts.values()].some(dirty))
function draftFor(id) {
  if (!drafts.has(id)) drafts.set(id, {
    file: null, sendEmail: true, body: '', subject: '', category: 'technical',
    selectedProduct: product.value, requestId: '', email: false,
  })
  return drafts.get(id)
}
function allowDiscard() {
  return !hasDrafts.value || window.confirm(t('Discard unsent support drafts?', '작성 중인 문의와 답변을 삭제하고 나가시겠어요?'))
}
function guardDrafts(event) {
  if (!hasDrafts.value) return
  event.preventDefault()
  event.returnValue = true
}
const selected = computed(() => thread.value?.ticket)
const canEmailReply = computed(() => mailEnabled.value && user.value?.admin && thread.value?.mail?.state === 'verified')
const login = computed(() => base + '/login?lang=' + (lang.value === 'ko' ? 'ko' : 'en') +
  (product.value ? '&product=' + product.value : ''))
const tabs = computed(() => [
  { key: 'open', label: t('Open', '진행 중') },
  { key: 'closed', label: t('Closed', '종료') },
])
const queues = computed(() => user.value?.admin ? [
  { key: 'awaiting', label: t('Awaiting reply', '답변 대기') },
  { key: 'deletion', label: t('Deletion requests', '삭제 요청') },
  ...(mailEnabled.value ? [
    { key: 'email', label: t('Email', '이메일') },
    { key: 'failed', label: t('Delivery failed', '발송 실패') },
    { key: 'uncertain', label: t('Delivery unconfirmed', '발송 결과 미확인') },
  ] : []),
] : [{ key: 'unread', label: t('Unread replies', '읽지 않은 답변') }])
const emptyLabel = computed(() => ({
  open: t('No open cases.', '진행 중인 문의가 없습니다.'),
  closed: t('No closed cases.', '종료된 문의가 없습니다.'),
  awaiting: t('No cases awaiting a reply.', '답변을 기다리는 문의가 없습니다.'),
  unread: t('All replies read.', '읽지 않은 답변이 없습니다.'),
  deletion: t('No pending deletion requests.', '대기 중인 삭제 요청이 없습니다.'),
  email: t('No open email inquiries.', '진행 중인 이메일 문의가 없습니다.'),
  failed: t('No failed deliveries to review.', '확인할 발송 실패가 없습니다.'),
  uncertain: t('No unconfirmed deliveries to review.', '확인할 미확정 발송이 없습니다.'),
})[filter.value])
let searchTimer
let pollTimer
let healthTimer
let healthVersion = 0
let sessionVersion = 0
let countVersion = 0
let listVersion = 0
let detailVersion = 0

function signIn() { window.location.assign(login.value) }

function productName(key) {
  return supportProducts.get(key) || (key === 'other' ? t('Other', '기타 제품') : key)
}
function categoryName(key) {
  return { purchase: t('Purchase', '구매 및 결제'), technical: t('Technical support', '기술 지원'),
    license: t('License', '라이선스'), other: t('Other', '기타') }[key]
}
function dateLabel(value) {
  const date = new Date(value)
  const now = new Date()
  const options = date.toDateString() === now.toDateString()
    ? { hour: 'numeric', minute: '2-digit' }
    : { month: 'short', day: 'numeric', ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }) }
  return date.toLocaleString(t('en-US', 'ko-KR'), options)
}
function problem(status) {
  return ({
    400: t('Check your text and file format, then retry.', '입력 내용과 파일 형식을 확인해 주세요.'),
    401: t('Session expired. Sign in again.', '로그인 기한이 만료됐습니다. 다시 로그인하세요.'),
    404: t('Case unavailable. Refresh the list.', '문의를 찾을 수 없습니다. 목록을 새로고침하세요.'),
    409: t('This case has changed. Refresh to check its status.', '문의 상태가 변경되었습니다. 새로고침한 후 확인하세요.'),
    413: t('Files must be 5 MB or smaller.', '5MB 이하의 파일을 선택하세요.'),
    429: t('Try again in a minute. Customers can open up to 30 cases and upload up to 50 MiB in any 24 hours. If you reached a limit, try again later.', '잠시 후 다시 시도하세요. 고객은 최근 24시간 동안 새 문의 30건, 첨부파일 합계 50 MiB까지 등록할 수 있습니다. 한도에 도달했다면 시간이 더 지난 후 다시 시도하세요.'),
  })[status] || t('Unable to complete the request. Please try again.', '요청을 처리하지 못했습니다. 다시 시도하세요.')
}

function clearSession() {
  sessionVersion++
  // Clear email links and any address or reference typed by the previous user.
  formVersion.value++
  healthVersion++
  health.value = null
  countVersion++
  listVersion++
  detailVersion++
  clearTimeout(searchTimer)
  drafts.clear()
  user.value = null
  counts.value = emptyCounts()
  mailboxEnabled.value = more.value = false
  filter.value = 'open'
  saving.value = notice.value = actionError.value = formError.value = ''
  thread.value = null
  rows.value = []
  query.value = ''
  creating.value = focused.value = reading.value = loading.value = false
  phase.value = 'guest'
}
function publicMailSettings(session) {
  mailEnabled.value = session.mailEnabled === true
  mailIntakeOnly.value = !mailEnabled.value && session.mailIntakeOnly === true
  mailAddress.value = (mailEnabled.value || mailIntakeOnly.value) && typeof session.mailAddress === 'string' &&
    /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(session.mailAddress) ? session.mailAddress : ''
}
async function becomeGuest() {
  clearSession()
  const version = sessionVersion
  try {
    const session = await api('/session')
    if (version === sessionVersion) publicMailSettings(session)
  } catch {
    // Retain only the last known public settings until the next page load.
  }
}
async function api(path, payload) {
  const session = sessionVersion
  const options = {
    cache: 'no-store', credentials: 'same-origin', redirect: 'error',
    headers: { 'X-Nestarc-Support': '1' },
  }
  if (payload) {
    options.method = 'POST'
    if (payload instanceof FormData) options.body = payload
    else {
      options.body = JSON.stringify(payload)
      options.headers['Content-Type'] = 'application/json'
    }
  }
  const response = await fetch(base + path, options)
  if (session !== sessionVersion) throw 401
  if (response.status === 401 && path !== '/session') {
    void becomeGuest()
    error.value = problem(401)
  }
  if (!response.ok) throw response.status
  const result = response.status === 204 ? null : await response.json()
  if (session !== sessionVersion) throw 401
  return result
}
async function connect() {
  const version = ++sessionVersion
  const params = new URLSearchParams(location.search)
  product.value = supportProduct(params.get('product'))
  phase.value = 'loading'
  error.value = ''
  try {
    const session = await api('/session')
    if (version !== sessionVersion) return
    user.value = session.user
    mailboxEnabled.value = session.mailboxEnabled === true
    publicMailSettings(session)
    phase.value = user.value ? 'ready' : 'guest'
    if (user.value?.admin) checkHealth()
    if (user.value) await list()
    else if (params.get('error') === 'login')
      error.value = t('GitHub sign-in failed. Please try again.', 'GitHub 로그인에 실패했습니다. 다시 시도하세요.')
  } catch {
    if (version === sessionVersion) phase.value = 'unavailable'
  }
}
async function confirmInquiry(token, link) {
  if (busy.value || !mailEnabled.value) throw 409
  const version = sessionVersion
  saving.value = 'confirm'
  try {
    await api('/email/confirm', { token, link })
    if (version !== sessionVersion) throw 401
    if (link) {
      clearTimeout(searchTimer)
      filter.value = 'open'
      query.value = ''
      await list()
    }
  } finally { if (version === sessionVersion) saving.value = '' }
}

async function logout() {
  if (!allowDiscard()) return
  saving.value = 'logout'
  try {
    await api('/logout', {})
    void becomeGuest()
    error.value = ''
  } catch (status) { error.value = problem(status) }
  finally { saving.value = '' }
}

async function checkHealth() {
  if (!user.value?.admin || document.hidden) return
  const version = ++healthVersion
  try {
    const data = await api('/health')
    if (version === healthVersion) health.value = data
  } catch {
    if (version === healthVersion) health.value = { healthy: false }
  }
}

// Refresh only counts in the background. Reading a case acknowledges its replies.
async function pollCounts() {
  if (!user.value || document.hidden || busy.value || loading.value || reading.value) return
  const version = ++countVersion
  try {
    const current = await api('/counts')
    if (version !== countVersion) return
    const changed = queues.value.find(({ key }) => current[key] > counts.value[key])
    if (changed) notice.value = changed.key
    if (!current[notice.value]) notice.value = ''
    counts.value = current
  } catch {
    // Temporary network failures should not cover a draft or a submission error.
  }
}

async function list(append = false) {
  const version = ++listVersion
  countVersion++
  error.value = ''
  loading.value = true
  try {
    const params = new URLSearchParams({ q: query.value.trim(), offset: String(append ? rows.value.length : 0) })
    params.set(['open', 'closed'].includes(filter.value) ? 'status' : 'filter', filter.value)
    const data = await api('/cases?' + params)
    if (version !== listVersion) return
    rows.value = append ? rows.value.concat(data.cases) : data.cases
    more.value = data.more
    counts.value = data.counts
    if (filter.value === notice.value || !data.counts[notice.value]) notice.value = ''
    if (user.value.admin && !append && !focused.value && !reading.value && !thread.value &&
      rows.value.length && window.matchMedia('(min-width: 761px)').matches)
      await readCase(rows.value[0].id, false)
  } catch (status) { if (version === listVersion) error.value = problem(status) }
  finally { if (version === listVersion) loading.value = false }
}
function changeFilter(status, search = false) {
  clearTimeout(searchTimer)
  listVersion++
  filter.value = status
  if (!search) query.value = ''
  if (!creating.value) {
    detailVersion++
    thread.value = null
    focused.value = reading.value = false
  }
  rows.value = []
  more.value = false
  loading.value = true
  if (search) searchTimer = setTimeout(() => list(), 260)
  else list()
}
function showList() {
  focused.value = false
  creating.value = false
  formError.value = ''
}
function cancelNewCase() {
  if (dirty(drafts.get('new')) && !window.confirm(t('Discard this draft?', '작성 중인 새 문의를 삭제하시겠어요?'))) return
  drafts.delete('new')
  showList()
}
function newCase() {
  detailVersion++
  reading.value = false
  formError.value = actionError.value = error.value = ''
  creating.value = focused.value = true
  nextTick(() => detail.value?.querySelector('select')?.focus())
}
async function openCase(row) {
  // The count can change while the rows are deliberately left alone during editing.
  const syncUnread = !user.value.admin && (row.unread || counts.value.unread > 0)
  if (await readCase(row.id) && syncUnread) await list()
}
async function readCase(id, focus = true, reset = false) {
  const version = ++detailVersion
  countVersion++
  const same = !creating.value && selected.value?.id === id && !reset
  creating.value = false
  focused.value = focus
  reading.value = true
  // Keep the composer and any unsent attachment mounted when refreshing this case.
  if (!same) thread.value = null
  formError.value = actionError.value = error.value = ''
  try {
    const data = await api('/cases/' + id)
    if (version !== detailVersion) return
    thread.value = data
    await nextTick()
    if (messages.value) {
      const review = messages.value.querySelector('[data-review="' + filter.value + '"]')
      messages.value.scrollTop = review
        ? review.getBoundingClientRect().top - messages.value.getBoundingClientRect().top + messages.value.scrollTop
        : messages.value.scrollHeight
    }
    return version === detailVersion
  } catch (status) {
    if (version !== detailVersion) return
    if (!same || status === 404) {
      focused.value = false
      thread.value = null
    }
    error.value = problem(status)
  } finally { if (version === detailVersion) reading.value = false }
}

async function write(fields, action = 'message') {
  if (busy.value || (!creating.value && (!selected.value || selected.value.deletionApprovedAt))) return
  const session = sessionVersion
  const path = creating.value ? '/cases' :
    '/cases/' + selected.value.id + '/' + (action === 'message' ? 'replies' : action)
  saving.value = action
  error.value = formError.value = actionError.value = ''
  try {
    const response = await api(path, fields)
    if (session !== sessionVersion) return
    const id = action === 'email' ? selected.value.id : response.id
    if (action === 'message') drafts.delete(creating.value ? 'new' : id)
    if (action === 'deletion' && fields.action === 'approve') drafts.delete(id)
    clearTimeout(searchTimer)
    if (action === 'message' || action === 'status') {
      query.value = ''
      filter.value = fields.status || 'open'
    }
    if (action === 'deletion' && fields.action === 'approve')
      selected.value.deletionApprovedAt = Date.now()
    await readCase(id, true, action === 'message')
    if (session === sessionVersion && !error.value) await list()
  } catch (code) {
    if (session !== sessionVersion) return
    if (action === 'message') formError.value = problem(code)
    else if (action === 'email' && code === 429)
      actionError.value = t('Too many email attempts. Try again later.', '이메일 요청이 많습니다. 잠시 후 다시 시도하세요.')
    else if (action === 'email' && [400, 410, 422].includes(code))
      actionError.value = fields.action === 'verify'
        ? t('The code is invalid or expired. Check it or turn off email and request another code.', '인증 코드가 틀렸거나 만료되었습니다. 코드를 확인하거나 수신 해제 후 다시 요청하세요.')
        : t('Check your email address and try again.', '이메일 주소를 확인한 후 다시 시도하세요.')
    else actionError.value = problem(code)
  } finally { if (session === sessionVersion) saving.value = '' }
}
async function refresh() {
  if (busy.value || reading.value) return
  error.value = ''
  checkHealth()
  if (selected.value && !creating.value && (focused.value || window.matchMedia('(min-width: 761px)').matches))
    await readCase(selected.value.id, focused.value)
  if (user.value && !error.value) await list()
  if (!error.value) notice.value = ''
}
function onRestore(event) {
  if (event.persisted) {
    clearSession()
    connect()
  }
}
let previousGuard
function guardRoute(to) {
  if (new URL(to, location.href).pathname !== location.pathname && !allowDiscard()) return false
  return previousGuard?.(to)
}
function guardHistory(event) {
  // Back/forward within VitePress skips onBeforeRouteChange and beforeunload.
  if (event.navigationType === 'traverse' && event.destination.sameDocument && event.cancelable &&
    new URL(event.destination.url).pathname !== location.pathname && !allowDiscard()) event.preventDefault()
}
onMounted(async () => {
  if (!router) return
  active.value = true
  previousGuard = router.onBeforeRouteChange
  router.onBeforeRouteChange = guardRoute
  window.navigation?.addEventListener('navigate', guardHistory)
  window.addEventListener('beforeunload', guardDrafts)
  // Consume email fragments only on the live page, before checking the session.
  await nextTick()
  if (!active.value) return
  connect()
  pollTimer = setInterval(pollCounts, 60_000)
  healthTimer = setInterval(checkHealth, 300_000)
  document.addEventListener('visibilitychange', checkHealth)
  document.addEventListener('visibilitychange', pollCounts)
  window.addEventListener('pageshow', onRestore)
})
onBeforeUnmount(() => {
  if (!active.value) return
  active.value = false
  if (router.onBeforeRouteChange === guardRoute) router.onBeforeRouteChange = previousGuard
  window.navigation?.removeEventListener('navigate', guardHistory)
  window.removeEventListener('beforeunload', guardDrafts)
  clearSession()
  clearInterval(pollTimer)
  clearInterval(healthTimer)
  document.removeEventListener('visibilitychange', checkHealth)
  document.removeEventListener('visibilitychange', pollCounts)
  window.removeEventListener('pageshow', onRestore)
})
</script>

<template>
  <div v-if="preview">
    <h1><a href="#support">{{ t('Support', '고객 지원') }}</a></h1>
    <p>{{ introduction }}</p>
  </div>
  <main v-else class="sc-root" :class="{ 'sc-focused': focused }">
    <header class="sc-heading">
      <h1 id="support">{{ t('Support', '고객 지원') }}</h1>
      <details v-if="user?.admin && health" class="sc-health" :class="{ 'sc-failure': !health.healthy }">
        <summary>
          <span v-if="health.healthy">{{ t('Services healthy', '서비스 정상') }}</span>
          <span v-else role="alert">{{ t('Check service status', '서비스 점검 필요') }}</span>
        </summary>
        <div>
          <template v-if="health.checks">
            <p v-for="[key, label] in healthChecks" :key="key">
              {{ label }} · {{ health.checks[key] == null
                ? (key === 'retention' ? t('No run recorded', '실행 기록 없음') : t('Not configured', '미설정')) :
                health.checks[key] ? t('OK', '정상') : t('Check required', '점검 필요') }}
            </p>
          </template>
          <p v-else>{{ t('Status unavailable. Refresh to retry.', '상태를 확인할 수 없습니다. 새로고침해 다시 시도하세요.') }}</p>
        </div>
      </details>
      <div v-if="user" class="sc-account">
        <span><strong v-if="user.admin">{{ t('Admin', '관리자') }} · </strong>@{{ user.name }}</span>
        <button type="button" :disabled="busy" @click="logout">{{ t('Sign out', '로그아웃') }}</button>
      </div>
      <button v-if="user && !user.admin && !creating" class="sc-primary" :disabled="busy" @click="newCase">
        <span aria-hidden="true">+</span> {{ dirty(drafts.get('new')) ? t('Resume draft', '이어서 작성') : t('New case', '새 문의') }}
      </button>
    </header>
    <SupportMailbox v-if="user?.admin && mailboxEnabled" ref="mailbox" :api="api" />
    <SupportMailConfirm v-if="active" :key="'confirm-' + formVersion" :enabled="mailEnabled" :user="user" :busy="busy" :confirm="confirmInquiry" />
    <div v-if="mailIntakeOnly" class="sc-intake sc-muted">
      <p>
        <strong>{{ t('Staging · Receive-only email test', '스테이징 · 이메일 수신 전용 테스트') }}</strong>
        <span v-if="mailAddress && !user?.admin"> · {{ mailAddress }}</span>
      </p>
      <p>{{ t('We send no outgoing emails. Test messages do not create confirmed support cases.', '이메일을 발송하지 않습니다. 테스트로 받은 메일은 정식 문의로 접수되지 않습니다.') }}</p>
      <p v-if="user?.admin && Number.isSafeInteger(counts.intake) && counts.intake >= 0" role="status">
        {{ t('Unconfirmed emails', '미확인 이메일') }} <strong>{{ counts.intake }}</strong> ·
        {{ t('Retained for up to 24 hours', '최대 24시간 보관') }}
      </p>
    </div>
    <p v-else-if="mailEnabled && mailAddress && !user?.admin && !focused" class="sc-mail-contact sc-muted">
      <strong v-if="mailAddress === 'support-test@nestarc.dev'">{{ t('Test mailbox · Approved sender only.', '테스트용 · 지정된 발신자만 이용 가능합니다.') }}</strong>
      {{ t('Prefer email? Write to', '이메일 문의는') }}
      <a :href="'mailto:' + mailAddress">{{ mailAddress }}</a>{{ t(' and confirm the link we send you.', '로 보내고 회신으로 받은 링크에서 문의를 확인하세요.') }}
    </p>
    <SupportGuestDeletion v-if="active" :key="'delete-' + formVersion" :enabled="mailEnabled" :show-entry="!user?.admin && !focused" :api="api" />
    <div v-if="user" role="status" aria-live="polite">
      <div v-if="notice" class="sc-notice">
        <span v-if="notice === 'unread'">{{ t('New replies in your inbox.', '새 답변이 도착했습니다.') }}</span>
        <span v-else-if="notice === 'awaiting'">{{ t('New cases or replies to review.', '확인할 새 문의 또는 답변이 있습니다.') }}</span>
        <span v-else-if="notice === 'email'">{{ t('New email inquiries.', '새 이메일 문의가 있습니다.') }}</span>
        <span v-else-if="notice === 'failed'">{{ t('Email delivery failed. Review the case.', '발송에 실패한 답변을 확인하세요.') }}</span>
        <span v-else-if="notice === 'uncertain'">{{ t('Check unconfirmed email deliveries.', '발송 결과를 확인할 답변이 있습니다.') }}</span>
        <span v-else>{{ t('New deletion requests to review.', '새로운 삭제 요청이 있습니다.') }}</span>
        <button type="button" :disabled="busy || loading || reading" @click="refresh">{{ t('Refresh', '새로고침') }}</button>
      </div>
    </div>
    <p v-if="error" class="sc-warning" role="alert">{{ error }}</p>
    <div v-if="phase !== 'ready'" class="sc-welcome">
      <div>
        <h2>{{ t('Your private support inbox', '나만의 비공개 문의함') }}</h2>
        <p>{{ introduction }}</p>
        <button v-if="phase === 'guest'" class="sc-primary" :disabled="busy" @click="signIn">
          <span class="vpi-social-github" aria-hidden="true" />{{ t('Sign in with GitHub', 'GitHub로 로그인') }}
        </button>
        <p v-else-if="phase === 'loading'" role="status">{{ t('Checking your session…', '로그인 확인 중…') }}</p>
        <template v-else>
          <p role="alert">{{ t('Support is temporarily unavailable.', '지금은 고객 지원에 연결할 수 없습니다.') }}</p>
          <button class="sc-secondary" @click="connect">{{ t('Try again', '다시 시도') }}</button>
        </template>
      </div>
      <div class="sc-info">
        <h3>{{ t('Before you send a request', '문의하기 전에') }}</h3>
        <p>{{ t('We use your GitHub account ID and username to keep track of your cases. Only you and Nestarc support can read the conversation and attachments.', 'GitHub 계정 ID와 사용자명으로 문의 내역을 관리합니다. 대화와 첨부파일은 본인과 Nestarc 지원팀만 확인할 수 있습니다.') }}</p>
        <p>{{ t('Remove license keys, credentials and personal data from any examples or logs.', '예시나 로그에서 라이선스 키, 인증 정보, 개인정보를 지워주세요.') }}</p>
      </div>
    </div>
    <div v-else class="sc-frame">
      <aside class="sc-sidebar" :aria-label="t('Cases', '문의 목록')">
        <div class="sc-tabs">
          <button v-for="tab in tabs" :key="tab.key" :aria-pressed="filter === tab.key"
            :disabled="busy" @click="changeFilter(tab.key)">
            {{ tab.label }} <span v-if="tab.key === 'open'" class="sc-count">{{ counts.open }}</span>
          </button>
          <button class="sc-refresh" :aria-label="t('Refresh', '새로고침')" :disabled="busy || loading || reading" @click="refresh">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="18" height="18" aria-hidden="true">
              <path d="M20 10a8 8 0 1 0-.4 6M20 4v6h-6"/>
            </svg>
          </button>
        </div>
        <div class="sc-queues">
          <button v-for="queue in queues" :key="queue.key" :aria-pressed="filter === queue.key"
            :disabled="busy" @click="changeFilter(queue.key)">
            {{ queue.label }} <span class="sc-count" :class="{ 'sc-positive': counts[queue.key] }">{{ counts[queue.key] ?? 0 }}</span>
          </button>
        </div>
        <label class="sc-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="18" height="18" aria-hidden="true">
            <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
          </svg>
          <input v-model="query" type="search" maxlength="120" :disabled="busy" :placeholder="t('Search cases', '문의 검색')"
            :aria-label="t('Search cases', '문의 검색')" @input="changeFilter(filter, true)">
        </label>
        <div class="sc-rows" :aria-busy="loading">
          <button v-for="row in rows" :key="row.id" class="sc-row" :disabled="busy"
            :aria-current="!creating && selected?.id === row.id ? 'true' : undefined" @click="openCase(row)">
            <strong>{{ row.subject }}</strong>
            <small v-if="dirty(drafts.get(row.id))" class="sc-staff">{{ t('Draft', '작성 중') }}</small>
            <small v-if="row.deletionApprovedAt" class="sc-muted">{{ t('Queued for deletion', '삭제 예정') }}</small>
            <small v-else-if="row.deletionRequestedAt" class="sc-muted">{{ t('Deletion requested', '삭제 요청 중') }}</small>
            <small v-if="!user.admin && row.unread" class="sc-unread">{{ t('Unread reply', '읽지 않은 답변') }}</small>
            <small v-if="user.admin && !row.deletionApprovedAt && row.status === 'open' && row.lastRole === 'customer'" class="sc-staff">
              {{ t('Awaiting reply', '답변 대기') }}
            </small>
            <span><span>{{ productName(row.product) }}<template v-if="row.channel === 'email'"> · {{ t('Email', '이메일') }}</template><template v-else-if="user.admin"> · @{{ row.author }}</template></span>
              <time :datetime="new Date(row.updatedAt).toISOString()">{{ dateLabel(row.updatedAt) }}</time>
            </span>
          </button>
          <p v-if="!rows.length" class="sc-muted" role="status">
            {{ loading ? t('Loading…', '불러오는 중…') : query ? t('No results.', '검색 결과가 없습니다.')
              : emptyLabel }}
          </p>
          <button v-if="more" class="sc-more" :disabled="loading || busy" @click="list(true)">{{ t('Load more', '더 보기') }}</button>
        </div>
      </aside>
      <section ref="detail" class="sc-detail" :aria-busy="reading">
        <button v-if="focused && !creating" class="sc-back" :disabled="busy" @click="showList">← {{ t('All cases', '문의 목록') }}</button>
        <SupportComposer v-if="creating" key="new" :draft="draftFor('new')" :busy="busy" :error="formError"
          creating :sending="saving === 'message'" @submit="write" @cancel="cancelNewCase" />
        <template v-else-if="thread">
          <div class="sc-subject">
            <h2>{{ selected.subject }}</h2>
            <strong :class="{ 'sc-active': selected.status === 'open' }">{{ selected.status === 'open' ? t('Open', '진행 중') : t('Closed', '종료') }}</strong>
          </div>
          <div class="sc-meta">
            <span>{{ productName(selected.product) }} · {{ categoryName(selected.category) }}
              <template v-if="selected.channel !== 'email'"> · @{{ selected.author }}</template>
              <template v-else-if="!user.admin"> · {{ t('Email inquiry', '이메일 문의') }}</template>
            </span>
            <div class="sc-meta-actions">
              <button type="button" :disabled="busy || reading" @click="refresh">{{ t('Refresh', '새로고침') }}</button>
              <button v-if="!selected.deletionApprovedAt" :disabled="busy || reading"
                @click="write({ status: selected.status === 'open' ? 'closed' : 'open' }, 'status')">
                {{ selected.status === 'open' ? t('Close case', '문의 종료') : t('Reopen case', '다시 열기') }}
              </button>
            </div>
          </div>
          <SupportCaseActions :key="selected.id" :ticket="selected"
            :admin="user.admin" :busy="busy || reading"
            @change="write" />
          <SupportCaseMail v-if="mailEnabled && !selected.deletionApprovedAt" :key="'mail-' + selected.id"
            :mail="thread.mail" :channel="selected.channel" :admin="user.admin" :open="selected.status === 'open'"
            :busy="busy || reading" @change="write" />
          <p v-if="actionError" class="sc-warning" role="alert">{{ actionError }}</p>
          <div ref="messages" class="sc-messages">
            <article v-for="message in thread.messages" :key="message.id"
              :data-review="!message.deliveryReviewedAt && ['failed', 'uncertain'].includes(message.delivery) ? message.delivery : undefined">
              <header>
                <strong :class="{ 'sc-staff': message.role === 'admin' }">{{ message.role === 'admin' ? t('Nestarc Support', 'Nestarc 지원팀') : selected.channel === 'email' ? t('Customer', '문의자') : '@' + message.author }}</strong>
                <time :datetime="new Date(message.createdAt).toISOString()" :title="new Date(message.createdAt).toLocaleString()">{{ dateLabel(message.createdAt) }}</time>
              </header>
              <p>{{ message.body }}</p>
              <div v-if="user.admin && ['failed', 'uncertain'].includes(message.delivery)" class="sc-delivery">
                <span>{{ message.delivery === 'failed' ? t('Delivery failed', '발송 실패') :
                  t('Delivery unconfirmed. Check before resending.', '발송 결과 미확인. 다시 보내기 전에 확인하세요.') }}</span>
                <span v-if="message.deliveryReviewedAt">{{ t('Reviewed', '확인 완료') }} · {{ dateLabel(message.deliveryReviewedAt) }}</span>
                <button v-else type="button" :disabled="busy || reading" @click="write({ messageId: message.id }, 'delivery')">
                  {{ t('Mark reviewed', '확인 완료로 표시') }}
                </button>
              </div>
              <a v-if="message.attachment && !selected.deletionApprovedAt" :href="base + '/cases/' + selected.id + '/files/' + message.id"
                :download="message.attachment.name" target="_blank" rel="noreferrer">
                ↓ {{ message.attachment.name }} ({{ Math.ceil(message.attachment.size / 1024) }} KB)
              </a>
            </article>
          </div>
          <p v-if="selected.status === 'open' && !selected.deletionApprovedAt && selected.emailOnly && !canEmailReply"
            class="sc-muted" role="status">
            {{ t('This customer can only receive email replies. Email delivery is currently unavailable.', '이 고객은 이메일로만 답변을 받을 수 있습니다. 현재 이메일을 보낼 수 없습니다.') }}
          </p>
          <SupportComposer v-else-if="selected.status === 'open' && !selected.deletionApprovedAt"
            :draft="draftFor(selected.id)" :email-reply="canEmailReply" :email-only="selected.emailOnly"
            :key="'reply-' + selected.id" :busy="busy || reading" :sending="saving === 'message'" :error="formError" @submit="write" />
          <p v-else-if="!selected.deletionApprovedAt" class="sc-muted">
            {{ t('Reopen this case to continue the conversation.', '답변을 추가하려면 문의를 다시 여세요.') }}
          </p>
        </template>
        <div v-else class="sc-empty sc-muted" role="status">
          {{ reading ? t('Loading…', '불러오는 중…') : t('Select a case to read the conversation.', '문의 목록에서 대화를 선택하세요.') }}
        </div>
      </section>
    </div>
    <p class="sc-policy"><a :href="privacy">{{ t('Support privacy and data retention', '고객 지원 개인정보 처리 및 보관 안내') }}</a></p>
  </main>
</template>
