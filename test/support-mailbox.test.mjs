import assert from 'node:assert/strict'
import { test } from 'node:test'
import { address, fixture, form } from './mail-fixture.mjs'
import { reviewMailboxOriginals } from '../support-server/mailbox-storage.js'

const support = 'support@nestarc.dev'
const contact = 'contact@nestarc.dev'

function mailbox(t, overrides = {}) {
  const f = fixture(t, {
    SUPPORT_ORIGIN: 'https://nestarc.dev',
    SUPPORT_MAIL_ADDRESS: support,
    SUPPORT_MAIL_TEST_TO: undefined,
    SUPPORT_MAILBOX_ENABLED: 'true',
    SUPPORT_MAILBOX_ADMIN_ID: '2',
    ...overrides,
  })
  async function get(path = '/mailbox') {
    const response = await f.request(2, path)
    assert.equal(response.status, 200)
    return response.json()
  }
  async function receive(fields = {}) {
    const message = await f.receive({ to: contact, ...fields })
    assert.equal(message.rejected, undefined)
  }
  return { ...f, get, receive }
}

test('private inbox inventory reports only untracked originals and follows short R2 pages', async t => {
  const f = mailbox(t)
  await f.receive()
  const [known] = f.files.keys()
  const pending = '1'.repeat(64)
  const orphan = '2'.repeat(64)
  f.sql.prepare('INSERT INTO support_mailbox_pending VALUES (?,?,?,?,?)').run(pending, contact, 'sealed', 1, 1)
  f.env.SUPPORT_FILES.list = async ({ prefix, limit, cursor }) => {
    assert.equal(prefix, 'mailbox/')
    assert.equal(limit, 50)
    if (!cursor) return { objects: [{ key: known }, { key: 'mailbox/' + pending + '.eml' }], truncated: true, cursor: 'next' }
    assert.equal(cursor, 'next')
    return { objects: [{ key: 'mailbox/' + orphan + '.eml' }, { key: 'mailbox/not-an-id' }], truncated: false }
  }
  const first = await reviewMailboxOriginals(f.env)
  assert.deepEqual(first, { checked: 2, unexpectedKeys: 0, untracked: [], cursor: 'next' })
  assert.deepEqual(await reviewMailboxOriginals(f.env, first.cursor),
    { checked: 1, unexpectedKeys: 1, untracked: [orphan], cursor: null })
  assert.equal(f.files.size, 1)
  assert.equal(f.sql.prepare('SELECT count(*) n FROM support_mailbox_messages').get().n, 1)
  f.env.SUPPORT_FILES.list = async () => ({ objects: [], truncated: true })
  await assert.rejects(reviewMailboxOriginals(f.env), /Incomplete/)
})

test('the six inbox addresses route private messages without starting customer cases', async t => {
  const f = mailbox(t)
  const aliases = ['support', 'contact', 'sales', 'billing', 'privacy', 'security']
  for (const name of aliases) {
    const headers = name === 'support' ? { 'Auto-Submitted': 'auto-generated' } : {}
    await f.receive({ to: name + '@nestarc.dev', subject: 'Private ' + name, headers })
  }
  await f.flush()
  assert.equal(f.sent.length, 0)
  assert.equal((await f.get('/cases')).cases.length, 0)
  const page = await f.get('/mailbox?recipient=all&offset=0')
  assert.equal(page.items.length, aliases.length)
  assert.equal(page.unread, aliases.length)
  assert.equal(page.more, false)
  for (const name of aliases) {
    const { items } = await f.get('/mailbox?recipient=' + name)
    assert.equal(items.length, 1)
    const [item] = items
    assert.equal(item.recipient, name + '@nestarc.dev')
    assert.equal(item.subject, 'Private ' + name)
    assert.equal(item.from, address)
    assert.ok(Number.isSafeInteger(item.receivedAt))
    assert.equal(item.read, false)
    assert.equal(item.replied, false)
    const detail = await f.get('/mailbox/' + item.id)
    assert.equal(detail.canReply, name !== 'support')
    assert.match(detail.body, /help with setup/)
  }
  assert.equal((await f.get()).unread, aliases.length, 'GET does not mark mail as read')
  const path = '/mailbox/' + page.items[0].id
  for (let n = 0; n < 2; n++) assert.equal((await f.request(2, path + '/read', {})).status, 200)
  assert.equal((await f.get(path)).read, true)
  assert.equal((await f.get()).unread, aliases.length - 1)
})

test('ordinary support inquiries and verified case replies stay in the support flow', async t => {
  const f = mailbox(t)
  await f.receive({ to: support })
  await f.flush()
  assert.equal(f.sent.length, 1)
  const pending = await f.get('/mailbox/pending?offset=0')
  assert.equal(pending.more, false)
  assert.equal(pending.items.length, 1)
  const [item] = pending.items
  assert.deepEqual(Object.keys(item).sort(), ['body', 'expiresAt', 'from', 'subject'])
  assert.equal(item.from, address)
  assert.equal(item.subject, 'Installation question')
  assert.match(item.body, /help with setup/)
  assert.ok(item.expiresAt > Date.now())
  const token = f.sent[0].text.match(/https:\/\/nestarc\.dev\/support\/#mail=([a-f0-9]{64})/)?.[1]
  assert.ok(token)
  const confirmation = await f.request(null, '/email/confirm', { token, link: false })
  assert.equal(confirmation.status, 201)
  const path = '/cases/' + (await confirmation.json()).id
  assert.deepEqual((await f.get('/mailbox/pending')).items, [])
  const reply = form({ body: 'Use the latest guide.', sendEmail: 'yes' })
  assert.equal((await f.request(2, path + '/replies', reply)).status, 200)
  await f.flush()
  assert.equal(f.sent.length, 2)
  await f.receive({ to: support, subject: 'Re: ' + f.sent[1].subject, body: 'That worked.' })
  const detail = await f.get(path)
  assert.deepEqual(detail.messages.map(m => m.role), ['customer', 'admin', 'customer'])
  assert.equal(detail.messages.at(-1).body, 'That worked.')
  assert.deepEqual((await f.get()).items, [])
  const reference = f.sent[1].subject.match(/\[N-[0-9a-f]{32}\]/)?.[0]
  assert.ok(reference)
  const deletion = await f.request(null, '/email/deletion/start', { address, reference, lang: 'en' })
  assert.equal(deletion.status, 202)
  assert.equal(f.sql.prepare('SELECT count(*) n FROM support_mail_intake WHERE deletion_case_id IS NOT NULL').get().n, 1)
  assert.deepEqual((await f.get('/mailbox/pending')).items, [], 'Deletion links are not pending inquiries')
  await f.receive({ to: support })
  f.sql.exec('UPDATE support_mail_intake SET expires_at=0 WHERE deletion_case_id IS NULL')
  assert.deepEqual((await f.get('/mailbox/pending')).items, [])
})

for (const link of [true, false]) {
  test('first confirmation reference supports replies and STOP with GitHub link=' + link, async t => {
    const f = mailbox(t)
    const body = '설치 오류입니다.\n\n> npm run build\n> tsc\n\nTS2322: Type error.\n어떻게 해결하나요?'
    await f.receive({ to: support, body })
    await f.flush()
    const first = f.sent[0]
    const token = first.text.match(/#mail=([a-f0-9]{64})/)[1]
    const confirmed = await f.request(link ? 1 : null, '/email/confirm', { token, link })
    assert.equal(confirmed.status, 201)
    const path = '/cases/' + (await confirmed.json()).id
    const subject = 'Re: =?UTF-8?B?' + Buffer.from(first.subject).toString('base64') + '?='
    const reply = { to: support, subject, body: '추가 설명', messageId: '<one@example.com>' }
    await f.receive(reply)
    await f.receive(reply)
    assert.deepEqual((await f.get()).items, [])
    assert.deepEqual((await f.get(path)).messages.map(m => m.body), [body, reply.body])
    const queue = () => f.request(2, path + '/replies', form({ body: 'Reply', sendEmail: 'yes' }))
    assert.equal((await queue()).status, 200)
    await f.flush()
    assert.equal(f.sent[1].subject.match(/\[N-.+\]/)[0], first.subject.match(/\[N-.+\]/)[0])
    assert.equal((await queue()).status, 200)
    await f.receive({ to: support, subject, body: 'STOP\n\n> previous mail' })
    await f.flush()
    assert.equal(f.sent.length, 2)
    assert.equal((await f.get(path)).mail.state, 'none')
    assert.deepEqual((await f.get()).items, [])
  })
}

test('only the designated current administrator can see, download, mark or reply to inbox mail', async t => {
  const f = mailbox(t, { SUPPORT_ADMIN_IDS: '2,3' })
  await f.receive()
  const path = '/mailbox/' + (await f.get()).items[0].id
  assert.equal((await f.get('/session')).mailboxEnabled, true)
  async function denied(user) {
    assert.equal((await (await f.request(user, '/session')).json()).mailboxEnabled, undefined)
    for (const [endpoint, payload] of [
      ['/mailbox'], ['/mailbox/pending'], [path], [path + '/original'], [path + '/read', {}],
      [path + '/reply', { body: 'No send', requestId: crypto.randomUUID() }],
    ]) {
      const response = await f.request(user, endpoint, payload)
      assert.ok([401, 403, 404].includes(response.status))
      assert.ok(!(await response.text()).includes(address))
    }
  }
  await denied(null)
  await denied(1)
  assert.equal((await (await f.request(3, '/session')).json()).user.admin, true)
  await denied(3)
  f.env.SUPPORT_ADMIN_IDS = '3'
  await denied(2)
  f.env.SUPPORT_ADMIN_IDS = '2,3'
  f.env.SUPPORT_MAILBOX_ADMIN_ID = '3'
  await denied(2)
  f.env.SUPPORT_MAILBOX_ADMIN_ID = '2'
  assert.equal((await f.get()).unread, 1)
  assert.deepEqual((await f.get(path)).replies, [])
  await f.flush()
  assert.equal(f.sent.length, 0)
})

test('HTML and attachments remain private, with original MIME available only as a download', async t => {
  const f = mailbox(t)
  await f.receive({ to: support, subject: 'HTML', headers: { 'Content-Type': 'text/html; charset=utf-8' },
    body: '<p>HTML message</p>' })
  const body = [
    '--part', 'Content-Type: text/plain; charset=utf-8', '', 'Private attachment note',
    '--part', 'Content-Type: application/octet-stream', 'Content-Disposition: attachment; filename="sample.bin"',
    'Content-Transfer-Encoding: base64', '', 'SGVsbG8=', '--part--',
  ].join('\r\n')
  await f.receive({ to: support, subject: 'Attachment', headers: { 'Content-Type': 'multipart/mixed; boundary="part"' }, body })
  const { items } = await f.get()
  assert.equal(items.length, 2)
  const path = '/mailbox/' + items.find(row => row.subject === 'Attachment').id
  const detail = await f.get(path)
  assert.equal(detail.hasAttachments, true)
  assert.match(detail.body, /Private attachment note/)
  assert.ok(!detail.body.includes('SGVsbG8='))
  assert.equal(f.files.size, 2)
  for (const key of f.files.keys()) {
    assert.ok(key.startsWith('mailbox/'))
    assert.ok(!key.includes(address))
    assert.ok(!key.includes('sample.bin'))
  }
  const raw = await f.request(2, path + '/original')
  assert.equal(raw.status, 200)
  assert.equal(raw.headers.get('content-type'), 'application/octet-stream')
  assert.match(raw.headers.get('content-disposition'), /^attachment; filename="message\.eml"$/)
  assert.match(raw.headers.get('content-security-policy'), /sandbox/)
  assert.equal(raw.headers.get('x-content-type-options'), 'nosniff')
  assert.match(raw.headers.get('cache-control'), /no-store/)
  assert.ok((await raw.text()).includes(body))
  await f.flush()
  assert.equal(f.sent.length, 0)
})

test('automated, unverified, unmatched tagged and opt-out messages can be read but cannot receive a reply', async t => {
  const f = mailbox(t)
  await f.receive({ headers: { 'Auto-Submitted': 'auto-replied' } })
  await f.receive({ to: support, headers: { 'Authentication-Results': 'mx.cloudflare.net; dmarc=fail' } })
  await f.receive({ to: support, subject: 'Re: [N-' + 'a'.repeat(32) + ']', body: 'Old reply' })
  await f.receive({ body: 'STOP' })
  const { items } = await f.get()
  assert.equal(items.length, 4)
  for (const { id } of items) {
    const path = '/mailbox/' + id
    assert.equal((await f.get(path)).canReply, false)
    const result = await f.request(2, path + '/reply', { body: 'Should not send', requestId: crypto.randomUUID() })
    assert.equal(result.status, 409)
  }
  await f.flush()
  assert.equal(f.sent.length, 0)
})

test('a publication failure after R2 is repaired from encrypted staging without a second intake', async t => {
  const f = mailbox(t)
  f.sql.exec("CREATE TRIGGER interrupt BEFORE INSERT ON support_mailbox_messages BEGIN SELECT RAISE(ABORT, 'failure'); END")
  await assert.rejects(f.receive({ subject: 'A private subject' }), /storage unavailable/)
  assert.equal(f.files.size, 1)
  const pending = f.sql.prepare('SELECT * FROM support_mailbox_pending').get()
  assert.ok(pending)
  assert.ok(!pending.metadata.includes('private subject') && !pending.metadata.includes(address))
  assert.equal((await f.get()).items.length, 0)
  f.sql.exec('DROP TRIGGER interrupt; UPDATE support_mailbox_pending SET check_at=0')
  await Promise.all([f.flush(), f.flush()])
  assert.equal(f.sql.prepare('SELECT count(*) n FROM support_mailbox_pending').get().n, 0)
  const { items } = await f.get()
  assert.equal(items.length, 1)
  assert.equal(items[0].subject, 'A private subject')
  const original = await f.request(2, '/mailbox/' + items[0].id + '/original')
  assert.match(await original.text(), /A private subject/)
  assert.equal(f.sent.length, 0)
})

test('missing inbox originals are not published and transient R2 errors never discard their staging rows', async t => {
  const f = mailbox(t)
  t.mock.method(f.env.SUPPORT_FILES, 'put', async () => { throw Error('R2 unavailable') })
  await assert.rejects(f.receive(), /storage unavailable/)
  const waiting = () => f.sql.prepare('SELECT count(*) n FROM support_mailbox_pending').get().n
  f.sql.exec('UPDATE support_mailbox_pending SET check_at=0')
  await f.flush()
  assert.equal(waiting(), 1)
  f.sql.exec('UPDATE support_mailbox_pending SET received_at=0, check_at=0')
  const head = t.mock.method(f.env.SUPPORT_FILES, 'head', async () => { throw Error('Unavailable') })
  await assert.rejects(f.flush())
  assert.equal(waiting(), 1)
  head.mock.restore()
  f.sql.exec('UPDATE support_mailbox_pending SET check_at=0')
  await f.flush()
  assert.equal(waiting(), 0)
  assert.equal((await f.get()).items.length, 0)
})

test('an identical redelivery preserves a single original and its read state', async t => {
  const f = mailbox(t)
  const delivery = { headers: { Date: new Date().toUTCString() }, messageId: '<delivery@example.com>' }
  await f.receive(delivery)
  const [item] = (await f.get()).items
  assert.equal((await f.request(2, '/mailbox/' + item.id + '/read', {})).status, 200)
  await f.receive(delivery)
  assert.equal(f.files.size, 1)
  assert.deepEqual((await f.get()).items, [{ ...item, read: true }])
})

test('duplicate reply submissions dispatch once and cannot reuse the UUID with different content or recipients', async t => {
  const f = mailbox(t)
  await f.receive({ to: 'sales@nestarc.dev', subject: 'Private sales question' })
  await f.receive({ to: contact })
  const path = '/mailbox/' + (await f.get('/mailbox?recipient=sales')).items[0].id
  const other = '/mailbox/' + (await f.get('/mailbox?recipient=contact')).items[0].id
  const fields = { body: 'Our reply to the customer.', requestId: crypto.randomUUID() }
  const submit = () => f.request(2, path + '/reply', fields)
  const results = await Promise.all([submit(), submit()])
  assert.ok(results.every(response => response.status === 202))
  assert.equal((await f.request(2, path + '/reply', { ...fields, body: 'Changed' })).status, 409)
  assert.equal((await f.request(2, other + '/reply', fields)).status, 409)
  const queued = (await f.get(path)).replies
  assert.equal(queued.length, 1)
  assert.equal(queued[0].status, 'queued')
  const rows = f.sql.prepare('SELECT m.metadata, r.body FROM support_mailbox_messages m JOIN support_mailbox_replies r ON m.id=r.message_id').all()
  assert.equal(rows.length, 1)
  assert.ok(!rows[0].body.includes(fields.body))
  assert.ok(!rows[0].metadata.includes(address) && !rows[0].metadata.includes('Private sales question'))
  await Promise.all([f.flush(), f.flush()])
  assert.equal((await submit()).status, 202)
  await f.flush()
  assert.equal(f.sent.length, 1)
  assert.equal(f.sent[0].to, address)
  assert.equal(f.sent[0].from.email, 'sales@nestarc.dev')
  assert.equal(f.sent[0].replyTo, 'sales@nestarc.dev')
  assert.match(f.sent[0].text, /Our reply to the customer/)
  const { replies } = await f.get(path)
  assert.equal(replies.length, 1)
  assert.equal(replies[0].body, fields.body)
  assert.equal(replies[0].status, 'sent')
  assert.ok((await f.get('/mailbox?recipient=sales')).items[0].replied)
})

test('pagination is stable and malformed filters or unsafe reply fields do not enqueue mail', async t => {
  const f = mailbox(t)
  for (let n = 0; n < 21; n++) await f.receive({ from: 'sender' + n + '@example.com' })
  const first = await f.get()
  const last = await f.get('/mailbox?offset=20')
  assert.equal(first.items.length, 20)
  assert.equal(first.more, true)
  assert.equal(last.items.length, 1)
  assert.equal(last.more, false)
  assert.equal(new Set([...first.items, ...last.items].map(item => item.id)).size, 21)
  for (const query of ['offset=-1', 'recipient=unknown', 'recipient=sales&recipient=contact'])
    assert.equal((await f.request(2, '/mailbox?' + query)).status, 400)
  const path = '/mailbox/' + last.items[0].id
  const fields = { body: 'Hello', requestId: crypto.randomUUID() }
  for (const override of [{ body: '' }, { requestId: 'bad' }, { body: '긴'.repeat(5001) },
    { body: 'ocs_' + 'x'.repeat(24) }, { to: 'other@example.com' }]) {
    assert.equal((await f.request(2, path + '/reply', { ...fields, ...override })).status, 400)
  }
  assert.equal((await f.request(2, path + '/reply', { ...fields, body: 'x'.repeat(33000) })).status, 413)
  assert.deepEqual((await f.get(path)).replies, [])
})
