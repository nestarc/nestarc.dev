import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fixture, form, tokenFrom } from './mail-fixture.mjs'
import { runRetention } from '../support-server/retention.js'

const upload = (requestId, values = {}) => form({
  subject: 'Application setup', category: 'technical', product: 'tenancy',
  body: 'See attached log', file: new File(['error'], 'build.log'), requestId, ...values,
})
const count = (f, table) => f.sql.prepare('SELECT count(*) AS n FROM support_' + table).get().n

test('a lost commit acknowledgement preserves the attachment and an identical retry returns the original case', async t => {
  const f = fixture(t)
  const requestId = crypto.randomUUID()
  const batch = f.env.SUPPORT_DB.batch
  const fault = t.mock.method(f.env.SUPPORT_DB, 'batch', async queries => {
    await batch(queries)
    throw Error('Acknowledgement lost after commit')
  })
  const first = await f.request(1, '/cases', upload(requestId))
  fault.mock.restore()
  assert.equal(first.status, 200)
  const { id } = await first.json()
  assert.deepEqual(await (await f.request(1, '/cases', upload(requestId))).json(), { id })
  assert.equal(count(f, 'cases'), 1)
  assert.equal(count(f, 'messages'), 1)
  assert.equal(count(f, 'file_uploads'), 0)
  assert.equal(count(f, 'file_deletions'), 0)
  const message = f.sql.prepare('SELECT id FROM support_messages').get()
  const response = await f.request(1, '/cases/' + id + '/files/' + message.id)
  assert.equal(response.status, 200)
  assert.equal(await response.text(), 'error')
  assert.equal((await f.request(1, '/cases', upload(requestId, { body: 'Changed' }))).status, 409)
  assert.equal((await f.request(1, '/cases', upload(requestId, { file: new File(['other'], 'build.log') }))).status, 409)
  assert.equal((await f.request(1, '/cases', upload('bad'))).status, 400)
  assert.notEqual((await (await f.request(3, '/cases', upload(requestId))).json()).id, id)
  assert.equal(f.files.size, 2)
})

test('legacy clients also keep committed files when the database acknowledgement is lost', async t => {
  const f = fixture(t)
  const batch = f.env.SUPPORT_DB.batch
  t.mock.method(f.env.SUPPORT_DB, 'batch', async queries => {
    await batch(queries)
    throw Error('Commit acknowledgement lost')
  })
  const id = await f.create(1, { file: new File(['kept'], 'sample.log') })
  const message = f.sql.prepare('SELECT id FROM support_messages').get()
  assert.equal(await (await f.request(1, '/cases/' + id + '/files/' + message.id)).text(), 'kept')
  assert.equal(count(f, 'file_uploads'), 0)
  assert.equal(count(f, 'file_deletions'), 0)
})

test('concurrent resubmissions use isolated upload keys and commit just once', async t => {
  const f = fixture(t)
  const requestId = crypto.randomUUID()
  const gate = Promise.withResolvers()
  const put = f.env.SUPPORT_FILES.put
  let arrivals = 0
  t.mock.method(f.env.SUPPORT_FILES, 'put', async (...args) => {
    await put(...args)
    if (++arrivals === 2) gate.resolve()
    await gate.promise
  })
  const send = async () => (await f.request(1, '/cases', upload(requestId))).json()
  const [a, b] = await Promise.all([send(), send()])
  assert.ok(a.id)
  assert.deepEqual(a, b)
  assert.equal(count(f, 'cases'), 1)
  assert.equal(count(f, 'messages'), 1)
  assert.equal(count(f, 'file_uploads'), 0)
  assert.equal(f.files.size, 1)
  const messageId = f.sql.prepare('SELECT id FROM support_messages').get().id
  assert.ok(f.files.has('support/' + a.id + '/' + messageId))
})

test('unavailable database leaves an upload reservation for bounded retention, never a live file deletion', async t => {
  const f = fixture(t)
  await f.create(1, { file: new File(['kept'], 'keep.txt') })
  const put = f.env.SUPPORT_FILES.put
  const db = f.env.SUPPORT_DB
  const prepare = db.prepare
  t.mock.method(f.env.SUPPORT_FILES, 'put', async (...args) => {
    await put(...args)
    db.prepare = () => { throw Error('D1 unavailable') }
    throw Error('Upload acknowledgement lost')
  })
  const result = await f.request(1, '/cases', upload(crypto.randomUUID()))
  db.prepare = prepare
  assert.equal(result.status, 500)
  assert.equal(f.files.size, 2)
  assert.equal(count(f, 'file_uploads'), 1)
  const now = Date.now() + 86400001
  assert.equal((await runRetention(f.env, { now })).objects, 1)
  assert.equal(f.files.size, 2)
  await runRetention(f.env, { dryRun: false })
  assert.equal(f.files.size, 2)
  await runRetention(f.env, { now, dryRun: false })
  assert.equal(count(f, 'file_uploads'), 0)
  assert.equal(f.files.size, 1)
  assert.equal(new TextDecoder().decode([...f.files.values()][0]), 'kept')
})

test('a reservation swept during upload cannot commit a case or attach a missing file', async t => {
  const f = fixture(t)
  const put = f.env.SUPPORT_FILES.put
  t.mock.method(f.env.SUPPORT_FILES, 'put', async (...args) => {
    await put(...args)
    await runRetention(f.env, { now: Date.now() + 86400001, dryRun: false })
  })
  assert.equal((await f.request(1, '/cases', upload(crypto.randomUUID()))).status, 409)
  assert.equal(count(f, 'cases'), 0)
  assert.equal(count(f, 'messages'), 0)
  assert.equal(f.files.size, 0)
})

test('a duplicate staff submission cannot enqueue a second admin email or change the target', async t => {
  const f = fixture(t)
  await f.receive()
  await f.flush()
  const result = await f.request(null, '/email/confirm', { token: tokenFrom(f.sent[0]), link: false })
  const { id } = await result.json()
  const values = { body: 'Hello', requestId: crypto.randomUUID(), sendEmail: 'yes' }
  const reply = () => f.request(2, '/cases/' + id + '/replies', form(values))
  const responses = await Promise.all([reply(), reply()])
  for (const response of responses) assert.deepEqual(await response.json(), { id })
  assert.equal(count(f, 'mail_outbox'), 1)
  assert.equal(count(f, 'audit_events'), 1)
  const other = await f.create()
  assert.equal((await f.request(2, '/cases/' + other + '/replies', form({ ...values, sendEmail: 'yes' }))).status, 409)
  await f.flush()
  assert.equal(f.sent.length, 2)
})
