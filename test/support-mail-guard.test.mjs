import assert from 'node:assert/strict'
import { test } from 'node:test'
import { unseal } from '../support-server/mail-common.js'
import worker from '../support-server/mail-worker.js'
import { runRetention } from '../support-server/retention.js'
import { address, codeFrom, fixture, form, inbound, tokenFrom } from './mail-fixture.mjs'

const minute = 60_000
const day = 1440 * minute

function clock(t) {
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  return ms => { now += ms }
}

function count(f, table) {
  return f.sql.prepare('SELECT count(*) AS n FROM support_' + table).get().n
}

function job(f, kind = 'code') {
  return f.sql.prepare('SELECT * FROM support_mail_outbox WHERE kind = ?').get(kind)
}

async function pending(f) {
  const path = '/cases/' + await f.create()
  const response = await f.request(1, path + '/email', { action: 'request', address, lang: 'en' })
  assert.equal(response.status, 202)
  return path
}

async function verified(f) {
  const path = await pending(f)
  await f.flush()
  const code = codeFrom(f.sent.at(-1))
  assert.equal((await f.request(1, path + '/email', { action: 'verify', code })).status, 200)
  return path
}

async function reply(f, path) {
  const response = await f.request(2, path + '/replies', form({ body: 'Agent response', sendEmail: 'yes' }))
  assert.equal(response.status, 200)
}

async function conversation(f) {
  const path = await verified(f)
  await reply(f, path)
  await f.flush()
  const subject = 'Re: ' + f.sent.at(-1).subject
  assert.match(subject, /\[N-[a-f0-9]{32}\]/)
  return { path, subject }
}

test('concurrent scheduled runs claim each pending delivery once', async t => {
  const f = fixture(t)
  await pending(f)
  await Promise.all([f.flush(), f.flush(), f.flush()])
  assert.equal(f.sent.length, 1)
  assert.equal(job(f).status, 'sent')
  assert.equal(job(f).attempts, 1)
})

test('an explicit provider rate limit keeps the challenge and retries only after backoff', async t => {
  const advance = clock(t)
  const f = fixture(t)
  await pending(f)
  const send = t.mock.method(f.env.SUPPORT_EMAIL, 'send')
  send.mock.mockImplementationOnce(async () => {
    throw Object.assign(new Error('Rate limited'), { code: 'E_RATE_LIMIT_EXCEEDED' })
  })
  await f.flush()
  assert.equal(job(f).status, 'queued')
  assert.ok(job(f).challenge)
  advance(minute - 1)
  await f.flush()
  assert.equal(send.mock.callCount(), 1)
  advance(1)
  await f.flush()
  assert.equal(send.mock.callCount(), 2)
  assert.equal(f.sent.length, 1)
  assert.equal(job(f).status, 'sent')
  assert.equal(job(f).challenge, null)
})

test('a timeout after possible acceptance stays uncertain and is never retried', async t => {
  const advance = clock(t)
  const f = fixture(t)
  await pending(f)
  const send = t.mock.method(f.env.SUPPORT_EMAIL, 'send', async () => {
    throw new DOMException('Timeout', 'TimeoutError')
  })
  await f.flush()
  advance(9 * minute)
  await f.flush()
  assert.equal(send.mock.callCount(), 1)
  assert.equal(job(f).status, 'uncertain')
  assert.equal(job(f).challenge, null)
})

test('an abandoned send lease expires without resubmitting a confirmation', async t => {
  const advance = clock(t)
  const f = fixture(t)
  await f.receive()
  f.sql.prepare("UPDATE support_mail_outbox SET status='sending', due_at=?").run(Date.now() + 10 * minute)
  advance(10 * minute)
  await f.flush()
  assert.equal(job(f, 'confirm').status, 'uncertain')
  assert.equal(job(f, 'confirm').challenge, null)
  assert.equal(f.sent.length, 0)
})

test('a duplicate Message-ID racing the first D1 transaction records one reply', async t => {
  const f = fixture(t)
  const { subject } = await conversation(f)
  const message = { subject, messageId: '<concurrent@example.com>', body: 'One answer' }
  const db = f.env.SUPPORT_DB
  const original = db.batch
  // Both workers must pass the receipt lookup before either can commit.
  const gate = Promise.withResolvers()
  let arrivals = 0
  const batch = t.mock.method(db, 'batch', async queries => {
    if (++arrivals === 2) gate.resolve()
    await gate.promise
    return original(queries)
  })
  const results = await Promise.all([f.receive(message), f.receive(message)])
  batch.mock.restore()
  assert.ok(results.every(message => !message.rejected))
  assert.equal(arrivals, 2)
  assert.equal((await f.receive(message)).rejected, undefined)
  assert.equal(count(f, 'mail_receipts'), 1)
  assert.equal(count(f, 'messages'), 3)
})

test('an outbox write failure rolls back the intake and receipt so redelivery succeeds', async t => {
  const f = fixture(t)
  const message = { messageId: '<retry@example.com>' }
  f.sql.exec("CREATE TRIGGER interrupt BEFORE INSERT ON support_mail_outbox BEGIN SELECT RAISE(ABORT, 'failure'); END")
  await assert.rejects(f.receive(message), /storage unavailable/i)
  assert.equal(count(f, 'mail_receipts'), 0)
  assert.equal(count(f, 'mail_intake'), 0)
  f.sql.exec('DROP TRIGGER interrupt')
  assert.equal((await f.receive(message)).rejected, undefined)
  assert.equal(count(f, 'mail_outbox'), 1)
  assert.equal(count(f, 'mail_intake'), 1)
  assert.equal(count(f, 'mail_receipts'), 1)
})

test('bad tags, a different sender and a closed case cannot add replies or create an intake', async t => {
  const f = fixture(t)
  const { path, subject } = await conversation(f)
  const forged = subject.replace(/\[N-([a-f0-9])/, (_, digit) => '[N-' + (digit === '0' ? '1' : '0'))
  for (const value of [forged, '[N-truncated]', subject + ' ' + subject]) {
    assert.ok((await f.receive({ subject: value })).rejected)
  }
  // Admit the second fixture sender through the staging filter to exercise contact ownership.
  const from = 'other@example.com'
  for (const body of ['Another reply', 'STOP']) {
    const other = inbound({ from, subject, body })
    await worker.email(other, { ...f.env, SUPPORT_MAIL_TEST_TO: from })
    assert.ok(other.rejected)
  }
  assert.equal((await f.request(1, path + '/status', { status: 'closed' })).status, 200)
  assert.ok((await f.receive({ subject })).rejected)
  assert.equal(count(f, 'mail_contacts'), 1)
  assert.equal(count(f, 'messages'), 2)
  assert.equal(count(f, 'mail_intake'), 0)
  assert.equal(count(f, 'cases'), 1)
})

test('STOP cancels queued mail for just the tagged case and does not become a reply', async t => {
  const f = fixture(t)
  const { path, subject } = await conversation(f)
  const other = await verified(f)
  await reply(f, path)
  await reply(f, other)
  assert.equal((await f.receive({ subject, body: '  sToP ' })).rejected, undefined)
  assert.equal(count(f, 'mail_contacts'), 1)
  const detail = await (await f.request(1, path)).json()
  assert.equal(detail.mail.state, 'none')
  assert.equal(detail.messages.length, 3)
  await f.flush()
  assert.equal(f.sent.length, 4)
  assert.equal((await (await f.request(1, other)).json()).mail.delivery, 'sent')
  assert.ok((await f.receive({ subject, body: 'Old thread' })).rejected)
})

test('D1 stores encrypted delivery material and clears sent challenges', async t => {
  const f = fixture(t)
  const subject = 'Private intake subject'
  const body = 'Private intake content'
  await pending(f)
  await f.receive({ subject, body })
  const contact = f.sql.prepare('SELECT * FROM support_mail_contacts').get()
  const codeJob = job(f)
  const confirmJob = job(f, 'confirm')
  const code = await unseal(f.env, 'code:' + codeJob.id, codeJob.challenge)
  const token = await unseal(f.env, 'confirm:' + confirmJob.id, confirmJob.challenge)
  assert.ok(await unseal(f.env, 'address:' + contact.id, contact.address) === address)
  await assert.rejects(unseal(f.env, 'code:' + confirmJob.id, codeJob.challenge))
  const tables = f.sql.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name GLOB 'support_*'").all()
  const data = JSON.stringify(tables.map(({ name }) => f.sql.prepare('SELECT * FROM ' + name).all()))
  for (const plaintext of [address, subject, body, token, JSON.stringify(code)]) assert.ok(!data.includes(plaintext))
  await f.flush()
  assert.equal(f.sent.length, 2)
  assert.ok(codeFrom(f.sent[0]) === code)
  assert.ok(tokenFrom(f.sent[1]) === token)
  assert.equal(job(f).challenge, null)
  assert.equal(job(f, 'confirm').challenge, null)
})

test('the fifth wrong code removes the pending contact and invalidates the real code', async t => {
  const f = fixture(t)
  const path = await pending(f)
  await f.flush()
  const code = codeFrom(f.sent[0])
  const verify = value => f.request(1, path + '/email', { action: 'verify', code: value })
  const wrong = code === '000000' ? '000001' : '000000'
  for (let i = 1; i <= 4; i++) {
    assert.equal((await verify(wrong)).status, 400)
    assert.equal(f.sql.prepare('SELECT attempts FROM support_mail_contacts').get().attempts, i)
  }
  assert.equal((await verify(wrong)).status, 400)
  assert.equal(count(f, 'mail_contacts'), 0)
  assert.equal(count(f, 'mail_outbox'), 0)
  assert.equal((await verify(code)).status, 400)
})

test('pending codes expire at ten minutes, intakes at one day and receipts at seven days', async t => {
  const advance = clock(t)
  const f = fixture(t)
  await pending(f)
  advance(10 * minute)
  await f.flush()
  assert.equal(count(f, 'mail_contacts'), 0)
  assert.equal(count(f, 'mail_outbox'), 0)
  await f.receive()
  assert.equal(count(f, 'mail_intake'), 1)
  advance(day)
  await f.flush()
  assert.equal(count(f, 'mail_intake'), 0)
  assert.equal(count(f, 'mail_outbox'), 0)
  assert.equal(f.sent.length, 0)
  assert.equal(count(f, 'mail_receipts'), 1)
  advance(6 * day)
  await f.flush()
  assert.equal(count(f, 'mail_receipts'), 0)
})

test('deletion approval clears contact and queue immediately, before the case is purged', async t => {
  const f = fixture(t)
  const path = await verified(f)
  await reply(f, path)
  assert.equal((await f.request(1, path + '/deletion', { action: 'request' })).status, 200)
  assert.equal(count(f, 'mail_contacts'), 1)
  assert.equal((await f.request(2, path + '/deletion', { action: 'approve' })).status, 200)
  assert.equal(count(f, 'cases'), 1)
  assert.equal(count(f, 'mail_contacts'), 0)
  assert.equal(count(f, 'mail_outbox'), 0)
  await f.flush()
  assert.equal(f.sent.length, 1)
  assert.equal((await runRetention(f.env, { dryRun: false })).cases, 1)
  assert.equal(count(f, 'messages'), 0)
})

test('staging cannot submit a sixth delivery even after daily quota cleanup', async t => {
  const advance = clock(t)
  const f = fixture(t)
  const path = await verified(f)
  for (let i = 0; i < 4; i++) await reply(f, path)
  await f.flush()
  assert.equal(f.sent.length, 5)
  await reply(f, path)
  advance(2 * day)
  await f.flush()
  assert.equal(f.sent.length, 5)
  assert.equal(f.sql.prepare("SELECT status FROM support_mail_outbox ORDER BY rowid DESC LIMIT 1").get().status, 'failed')
})

test('a STOP reply above a wrapped Gmail attribution cancels delivery without adding a message', async t => {
  const f = fixture(t)
  const { path, subject } = await conversation(f)
  await reply(f, path)
  const sent = f.sent.length
  const body = 'STOP\n\nOn Sat, Dec 12, 2026 at 8:55 PM Nestarc\n<support-test@nestarc.dev> wrote:\n\n> Agent response'
  assert.equal((await f.receive({ subject, body })).rejected, undefined)
  await f.flush()
  const detail = await (await f.request(1, path)).json()
  assert.equal(detail.mail.state, 'none')
  assert.equal(detail.messages.length, 3)
  assert.equal(f.sent.length, sent)
})
