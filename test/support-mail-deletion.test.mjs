import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runRetention } from '../support-server/retention.js'
import { address, fixture, form, origin, tokenFrom } from './mail-fixture.mjs'

async function inquiry(t, link = false) {
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const f = fixture(t)
  assert.equal((await f.receive()).rejected, undefined)
  await f.flush()
  const reference = f.sent[0].subject.match(/\[N-[a-f0-9]{32}\]/)?.[0]
  assert.ok(reference)
  const token = tokenFrom(f.sent[0])
  const intake = () => f.request(link ? 1 : null, '/email/confirm', { token, link })
  const created = await intake()
  assert.equal(created.status, 201)
  const { id } = await created.json()
  assert.equal((await intake()).status, 404)
  const path = '/cases/' + id
  const approve = () => f.request(2, path + '/deletion', { action: 'approve' })
  const confirm = (token, action) => f.request(null, '/email/deletion/confirm', { token, action })
  async function pending() {
    const response = await f.request(2, '/cases?filter=deletion')
    assert.equal(response.status, 200)
    return (await response.json()).cases.map(row => row.id)
  }
  async function start(fields = {}) {
    const response = await f.request(null, '/email/deletion/start', { address, reference, lang: 'en', ...fields })
    assert.equal(response.status, 202)
    const body = await response.text()
    for (const value of [id, address, reference.slice(1, -1), 'Installation question', 'customer', 'pending', 'token'])
      assert.ok(!body.includes(value))
    return body
  }
  async function challenge(action, fields) {
    const count = f.sent.length
    await start(fields)
    await f.flush()
    assert.equal(f.sent.length, count + 1)
    const url = new URL(f.sent.at(-1).text.match(/https:\/\/[^\s<>"]+#delete-(?:request|cancel)=[a-f0-9]{64}/)?.[0])
    assert.equal(url.origin, origin)
    assert.equal(url.search, '')
    assert.ok(url.hash.startsWith('#delete-' + action + '='))
    return url.hash.split('=')[1]
  }
  async function apply(token, action) {
    const response = await confirm(token, action)
    assert.equal(response.status, 200)
    const result = await response.json()
    assert.equal(result.pending, action === 'request')
    assert.ok(Object.keys(result).every(key => ['pending', 'cancelToken'].includes(key)))
    return result
  }
  return { ...f, id, path, reference, approve, confirm, pending, start, challenge, apply, advance: ms => { now += ms } }
}

async function stale(response) {
  assert.ok([404, 409].includes((await response).status))
}

test('guest deletion requires explicit confirmation, matches the action and can be canceled before approval', async t => {
  const f = await inquiry(t)
  const token = await f.challenge('request', { reference: f.reference.slice(1, -1) })
  assert.deepEqual(await f.pending(), [])
  assert.equal((await f.request(null, '/email/confirm', { token, link: false })).status, 404)
  assert.equal((await f.confirm(token, 'approve')).status, 400)
  await stale(f.confirm(token, 'cancel'))
  await f.apply(token, 'request')
  await stale(f.confirm(token, 'request'))
  assert.deepEqual(await f.pending(), [f.id])
  f.advance(61_000)
  const cancel = await f.challenge('cancel', { lang: 'ko' })
  await f.apply(cancel, 'cancel')
  await stale(f.confirm(cancel, 'cancel'))
  assert.deepEqual(await f.pending(), [])
  assert.equal((await f.approve()).status, 409)
  assert.equal((await (await f.request(2, f.path)).json()).messages.length, 1)
})

test('closed guest case still supports deletion after STOP, without restoring replies or reopening', async t => {
  const f = await inquiry(t)
  const reply = form({ body: 'Support reply', sendEmail: 'yes' })
  assert.equal((await f.request(2, f.path + '/replies', reply)).status, 200)
  await f.flush()
  const subject = 'Re: ' + f.sent.at(-1).subject
  assert.ok(subject.includes(f.reference))
  assert.equal((await f.receive({ subject, body: 'STOP' })).rejected, undefined)
  assert.equal((await f.request(2, f.path + '/status', { status: 'closed' })).status, 200)
  await f.apply(await f.challenge('request'), 'request')
  const detail = await (await f.request(2, f.path)).json()
  assert.equal(detail.ticket.status, 'closed')
  assert.equal(detail.mail.state, 'none')
  assert.deepEqual(await f.pending(), [f.id])
  f.advance(61_000)
  const cancel = await f.challenge('cancel')
  assert.equal((await f.approve()).status, 200)
  await stale(f.confirm(cancel, 'cancel'))
  assert.equal((await runRetention(f.env, { dryRun: false })).cases, 1)
  assert.equal((await f.request(2, f.path)).status, 404)
  f.advance(61_000)
  await f.start()
  await f.flush()
  assert.equal(f.sent.length, 4)
})

test('unknown reference, wrong address and repeated starts are indistinguishable, challenges expire', async t => {
  const f = await inquiry(t)
  const unknown = f.reference.replace(/\[N-(.)/, (_, digit) => '[N-' + (digit === '0' ? '1' : '0'))
  const generic = await f.start({ reference: unknown })
  assert.equal(await f.start({ address: 'other@example.com' }), generic)
  await f.flush()
  assert.equal(f.sent.length, 1)
  assert.equal(await f.start(), generic)
  assert.equal(await f.start(), generic)
  await f.flush()
  assert.equal(f.sent.length, 2)
  const token = f.sent[1].text.match(/#delete-request=([a-f0-9]{64})/)?.[1]
  assert.ok(token)
  f.advance(15 * 60_000 + 1)
  await stale(f.confirm(token, 'request'))
  assert.deepEqual(await f.pending(), [])
})

test('a request has one winner, can be undone immediately, and cannot be replayed', async t => {
  const f = await inquiry(t)
  const token = await f.challenge('request')
  const replies = await Promise.all([f.confirm(token, 'request'), f.confirm(token, 'request')])
  assert.equal(replies.filter(r => r.ok).length, 1)
  const { cancelToken } = await replies.find(r => r.ok).json()
  assert.match(cancelToken, /^[a-f0-9]{64}$/)
  const row = f.sql.prepare('SELECT payload, token_hash FROM support_mail_intake WHERE deletion_case_id = ?').get(f.id)
  assert.equal(row.payload, '')
  assert.notEqual(row.token_hash, cancelToken)
  await stale(f.confirm(cancelToken, 'request'))
  await f.apply(cancelToken, 'cancel')
  await stale(f.confirm(cancelToken, 'cancel'))
  await stale(f.confirm(token, 'request'))
  const events = f.sql.prepare('SELECT actor_id, action FROM support_audit_events ORDER BY id').all()
  assert.deepEqual(events.map(e => e.action), ['deletion_request', 'deletion_cancel'])
  assert.ok(events.every(e => e.actor_id === 'mail:' + f.id))
  assert.equal(f.sent.length, 2)
})

test('a new verification invalidates earlier links and approval clears all challenge data', async t => {
  const f = await inquiry(t)
  const old = await f.challenge('request')
  f.advance(61_000)
  const replacement = await f.challenge('request')
  await stale(f.confirm(old, 'request'))
  const { cancelToken } = await f.apply(replacement, 'request')
  assert.equal((await f.approve()).status, 200)
  await stale(f.confirm(cancelToken, 'cancel'))
  for (const table of ['mail_intake', 'mail_contacts', 'mail_outbox'])
    assert.equal(f.sql.prepare('SELECT COUNT(*) n FROM support_' + table).get().n, 0)
})

test('a verification link never changes a second guest case with the same address', async t => {
  const f = await inquiry(t)
  await f.receive({ subject: 'Second inquiry' })
  await f.flush()
  const result = await f.request(null, '/email/confirm', { token: tokenFrom(f.sent.at(-1)), link: false })
  assert.equal(result.status, 201)
  assert.notEqual((await result.json()).id, f.id)
  const token = await f.challenge('request', { lang: 'ko' })
  assert.match(f.sent.at(-1).text, /\/ko\/support\/#delete-request=/)
  assert.ok(f.sent.at(-1).text.includes(f.reference.slice(-9, -1)))
  await f.apply(token, 'request')
  assert.deepEqual(await f.pending(), [f.id])
})

test('reissuing a link cannot erase the undo token of a concurrent confirmation', async t => {
  const f = await inquiry(t)
  const token = await f.challenge('request')
  f.advance(61_000)
  const db = f.env.SUPPORT_DB
  const original = db.batch
  let undo
  const beforeReissue = t.mock.method(db, 'batch', async queries => {
    beforeReissue.mock.restore()
    undo = (await f.apply(token, 'request')).cancelToken
    return original(queries)
  })
  await f.start()
  await f.flush()
  assert.equal(f.sent.length, 2)
  await f.apply(undo, 'cancel')
  assert.deepEqual(await f.pending(), [])
})

test('a GitHub-linked email inquiry cannot start guest deletion', async t => {
  const f = await inquiry(t, true)
  await f.start()
  await f.flush()
  assert.equal(f.sent.length, 1)
  assert.deepEqual(await f.pending(), [])
  assert.equal((await f.request(1, f.path + '/deletion', { action: 'request' })).status, 200)
})
