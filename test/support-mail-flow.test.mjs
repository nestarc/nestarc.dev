import assert from 'node:assert/strict'
import { test } from 'node:test'
import { address, codeFrom, fixture, form, tokenFrom } from './mail-fixture.mjs'

async function success(response) {
  assert.ok(response.ok, 'Expected a successful support response, got ' + response.status)
  if (response.status !== 204) return response.json()
}

async function verifiedWebCase({ request, create, flush, sent, sql }) {
  const id = await create()
  const path = '/cases/' + id
  const email = path + '/email'
  const fields = { action: 'request', address, lang: 'ko' }
  assert.equal((await request(3, email, fields)).status, 404)
  await success(await request(1, email, fields))
  const pending = await success(await request(1, path))
  assert.equal(pending.mail.state, 'pending')
  assert.ok(!JSON.stringify(pending).includes(address))
  const early = await request(2, path + '/replies', form({ body: 'Before verification', sendEmail: 'yes' }))
  assert.equal(early.status, 409)
  await flush()
  assert.equal(sent.length, 1)
  const code = codeFrom(sent[0])
  const row = sql.prepare("SELECT status, challenge FROM support_mail_outbox WHERE kind = 'code'").get()
  assert.equal(row.status, 'sent')
  assert.equal(row.challenge, null)
  assert.equal((await request(3, email, { action: 'verify', code })).status, 404)
  await success(await request(1, email, { action: 'verify', code }))
  const contact = sql.prepare('SELECT verified_at, code_hash, lang FROM support_mail_contacts WHERE case_id = ?').get(id)
  assert.ok(contact.verified_at)
  assert.equal(contact.code_hash, null)
  assert.equal(contact.lang, 'ko')
  assert.equal((await success(await request(1, path))).mail.state, 'verified')
  return path
}

async function inboundCase(f, link = false) {
  assert.equal((await f.receive()).rejected, undefined)
  await f.flush()
  const token = tokenFrom(f.sent[0])
  const { id } = await success(await f.request(link ? 1 : null, '/email/confirm', { token, link }))
  return '/cases/' + id
}

test('email-only inquiries require a deliverable text reply and respect STOP even after reopening', async t => {
  const f = fixture(t)
  const path = await inboundCase(f)
  const details = async () => success(await f.request(2, path))
  const reply = fields => f.request(2, path + '/replies', form({ body: 'Agent answer', ...fields }))
  const status = value => f.request(2, path + '/status', { status: value })
  const file = new File(['Read this'], 'help.txt')
  assert.equal((await details()).ticket.emailOnly, true)
  assert.equal((await reply({})).status, 400)
  assert.equal((await reply({ file, sendEmail: 'yes' })).status, 400)
  assert.equal(f.files.size, 0)
  assert.equal((await details()).messages.length, 1)
  await success(await reply({ sendEmail: 'yes' }))
  await f.flush()
  assert.equal(f.sent.length, 2)
  assert.match(f.sent[1].text, /Agent answer/)
  assert.equal((await f.receive({ subject: 'Re: ' + f.sent[1].subject, body: 'STOP' })).rejected, undefined)
  await success(await status('closed'))
  await success(await status('open'))
  assert.equal((await details()).mail.state, 'none')
  assert.equal((await reply({ sendEmail: 'yes' })).status, 409)
  f.env.SUPPORT_MAIL_ENABLED = 'false'
  assert.equal((await details()).ticket.emailOnly, true)
  assert.equal((await reply({})).status, 400)
  assert.equal((await details()).messages.length, 2)
  assert.equal(f.sql.prepare("SELECT count(*) n FROM support_audit_events WHERE action = 'reply'").get().n, 1)
})

test('staff can review failed and uncertain replies independently even after a later success', async t => {
  const f = fixture(t)
  const path = await inboundCase(f, true)
  const send = t.mock.method(f.env.SUPPORT_EMAIL, 'send')
  const answer = async body => {
    await success(await f.request(2, path + '/replies', form({ body, sendEmail: 'yes' })))
    await f.flush()
  }
  send.mock.mockImplementationOnce(async () => { throw new Error('Timeout') })
  await answer('Unconfirmed')
  send.mock.mockImplementationOnce(async () => { throw Object.assign(new Error(), { code: 'E_FAILURE' }) })
  await answer('Failed')
  await answer('Delivered')
  const counts = async user => success(await f.request(user, '/counts'))
  assert.equal((await counts(1)).uncertain, undefined)
  assert.equal((await counts(2)).uncertain, 1)
  assert.equal((await counts(2)).failed, 1)
  for (const filter of ['failed', 'uncertain']) {
    const list = '/cases?filter=' + filter
    assert.equal((await f.request(1, list)).status, 400)
    assert.equal((await success(await f.request(2, list))).cases.length, 1)
  }
  const thread = await success(await f.request(2, path))
  assert.deepEqual(thread.messages.map(m => m.delivery), [undefined, 'uncertain', 'failed', 'sent'])
  assert.ok((await success(await f.request(1, path))).messages.every(m => !('delivery' in m)))
  const review = (user, index) => f.request(user, path + '/delivery', { messageId: thread.messages[index].id })
  assert.equal((await review(1, 1)).status, 403)
  assert.equal((await review(2, 3)).status, 409)
  assert.equal((await review(2, 1)).status, 200)
  assert.equal((await counts(2)).uncertain, 0)
  assert.equal((await counts(2)).failed, 1)
  const reviewed = (await success(await f.request(2, path))).messages[1]
  assert.equal(reviewed.delivery, 'uncertain')
  assert.ok(reviewed.deliveryReviewedAt)
  assert.equal((await review(2, 2)).status, 200)
  await f.flush()
  assert.equal(send.mock.callCount(), 3)
})

test('a linked email inquiry can receive website-only replies with attachments', async t => {
  const f = fixture(t)
  const path = await inboundCase(f, true)
  const ticket = (await success(await f.request(2, path))).ticket
  assert.equal(ticket.channel, 'email')
  assert.equal(ticket.emailOnly, undefined)
  const file = new File(['Sample text'], 'guide.txt')
  await success(await f.request(2, path + '/replies', form({ body: 'Read online', file })))
  await f.flush()
  assert.equal(f.sent.length, 1)
  const detail = await success(await f.request(1, path))
  assert.equal(detail.messages.at(-1).attachment.name, 'guide.txt')
  assert.equal(f.files.size, 1)
})

test('losing the verified contact before the reply transaction leaves no message, job or audit entry', async t => {
  const f = fixture(t)
  const path = await inboundCase(f)
  const db = f.env.SUPPORT_DB
  const original = db.batch
  t.mock.method(db, 'batch', async queries => {
    f.sql.exec('DELETE FROM support_mail_contacts')
    return original(queries)
  })
  const fields = form({ body: 'Race with STOP', sendEmail: 'yes' })
  assert.equal((await f.request(2, path + '/replies', fields)).status, 409)
  assert.equal(f.sql.prepare('SELECT count(*) n FROM support_messages').get().n, 1)
  assert.equal(f.sql.prepare('SELECT count(*) n FROM support_mail_outbox').get().n, 0)
  assert.equal(f.sql.prepare("SELECT count(*) n FROM support_audit_events WHERE action = 'reply'").get().n, 0)
  assert.equal(f.sql.prepare('SELECT last_role FROM support_cases').get().last_role, 'customer')
})

test('owner verifies an address, an agent emails a reply, and a customer response returns to the same case', async t => {
  const f = fixture(t)
  const { request, receive, flush, sent, sql } = f
  const path = await verifiedWebCase(f)
  const reply = 'Use the migration that ships with the installed version.'
  await success(await request(2, path + '/replies', form({ body: reply, sendEmail: 'yes' })))
  await flush()
  assert.equal(sent.length, 2)
  const outbox = sql.prepare(`SELECT o.status, m.body FROM support_mail_outbox o
    JOIN support_messages m ON o.message_id = m.id WHERE o.kind = 'reply'`).get()
  assert.equal(outbox.status, 'sent')
  assert.equal(outbox.body, reply)
  assert.ok(sent[1].text.includes(reply))
  const tag = sent[1].subject.match(/\[N-[a-f0-9]{32}\]/)
  assert.ok(tag, 'A support reply needs an opaque case tag')
  await flush()
  assert.equal(sent.length, 2, 'A scheduled retry must not send a second copy')

  const body = 'Thanks, the migration fixed it.'
  const message = await receive({ subject: 'Re: ' + tag[0] + ' Installation question', body })
  assert.equal(message.rejected, undefined)
  const detail = await success(await request(1, path))
  assert.deepEqual(detail.messages.map(m => [m.role, m.body]), [
    ['customer', 'Initial web question'], ['admin', reply], ['customer', body],
  ])
  assert.equal(detail.ticket.lastRole, 'customer')
  assert.equal((await request(3, path)).status, 404)
  assert.equal(sql.prepare('SELECT count(*) AS n FROM support_cases').get().n, 1)
})

test('disabling mail removes the subscription and cancels an unsent admin reply without deleting it from the web', async t => {
  const f = fixture(t)
  const { request, flush, sql, sent } = f
  const path = await verifiedWebCase(f)
  const body = 'This answer is still available on the site.'
  await success(await request(2, path + '/replies', form({ body, sendEmail: 'yes' })))
  assert.equal(sql.prepare("SELECT status FROM support_mail_outbox WHERE kind = 'reply'").get().status, 'queued')
  assert.equal((await request(3, path + '/email', { action: 'disable' })).status, 404)
  await success(await request(1, path + '/email', { action: 'disable' }))
  assert.equal(sql.prepare('SELECT count(*) AS n FROM support_mail_contacts').get().n, 0)
  assert.equal(sql.prepare('SELECT count(*) AS n FROM support_mail_outbox').get().n, 0)
  await flush()
  assert.equal(sent.length, 1)
  const detail = await success(await request(1, path))
  assert.equal(detail.messages.at(-1).body, body)
  assert.equal(detail.mail.state, 'none')
})

for (const link of [false, true]) {
  test(link ? 'a confirmed inbound request links only to its signed-in owner'
    : 'a confirmed guest email appears only in the admin inbox', async t => {
    const { request, create, receive, flush, sent, sql } = fixture(t)
    const webCase = await create(3)
    const subject = 'Trouble with setup'
    const body = 'The installation command stopped. What should I check?'
    const message = await receive({ subject, body })
    assert.equal(message.rejected, undefined)
    await flush()
    assert.equal(sent.length, 1)
    const token = tokenFrom(sent[0])
    const inbox = async () => (await success(await request(2, '/cases?filter=email'))).cases
    assert.deepEqual(await inbox(), [])
    assert.equal(sql.prepare('SELECT count(*) AS n FROM support_cases').get().n, 1)
    const confirm = user => request(user, '/email/confirm', { token, link })
    if (link) {
      assert.equal((await confirm(null)).status, 401)
      assert.equal((await confirm(2)).status, 403)
    }
    const { id } = await success(await confirm(link ? 1 : null))
    assert.ok(id && id !== webCase)
    const replay = await confirm(link ? 1 : null)
    assert.equal(replay.status, 404, 'The confirmation must be single use')
    assert.deepEqual((await inbox()).map(ticket => ticket.id), [id])
    const detail = await success(await request(2, '/cases/' + id))
    assert.equal(detail.ticket.subject, subject)
    assert.equal(detail.ticket.channel, 'email')
    assert.equal(detail.mail.state, 'verified')
    assert.equal((await request(3, '/cases?filter=email')).status, 400)
    assert.equal(detail.messages.length, 1)
    assert.equal(detail.messages[0].body, body)
    assert.equal(detail.messages[0].role, 'customer')
    assert.equal((await request(1, '/cases/' + id)).status, link ? 200 : 404)
    assert.equal((await request(3, '/cases/' + id)).status, 404)
    const unrelated = await success(await request(3, '/cases'))
    assert.deepEqual(unrelated.cases.map(ticket => ticket.id), [webCase])
    assert.equal((await request(3, '/cases/' + id + '/replies', form({ body: 'Not my case' }))).status, 404)
  })
}
