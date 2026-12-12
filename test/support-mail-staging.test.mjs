import assert from 'node:assert/strict'
import test from 'node:test'
import { address, fixture, form, mailbox } from './mail-fixture.mjs'

test('intake-only staging cannot send, confirm, or disclose any message to a user', async t => {
  const f = fixture(t, { SUPPORT_MAIL_ENABLED: 'receive-only' })
  const { env, request, receive, sent, flush, sql } = f
  const web = await f.create()
  const session = await (await request(null, '/session')).json()
  assert.deepEqual(session, { user: null, mailIntakeOnly: true, mailAddress: mailbox })
  const messageId = '<intake-one@example.com>'
  assert.equal((await receive({ messageId })).rejected, undefined)
  await receive({ messageId })
  await flush()
  const count = async user => (await (await request(user, '/counts')).json()).intake
  assert.equal(await count(1), undefined)
  assert.equal(await count(2), 1)
  assert.equal((await request(2, '/cases?filter=email')).status, 400)
  assert.equal((await request(1, '/cases/' + web + '/email', { action: 'request', address })).status, 404)
  assert.equal((await request(2, '/cases/' + web + '/replies', form({ body: 'no send', sendEmail: 'yes' }))).status, 400)
  assert.equal((await request(null, '/email/confirm', { token: 'd'.repeat(64), link: false })).status, 404)
  assert.equal(sql.prepare('SELECT count(*) AS n FROM support_mail_outbox').get().n, 0)
  assert.equal(sql.prepare('SELECT count(*) AS n FROM support_cases').get().n, 1)
  assert.ok((await receive({ to: 'support@nestarc.dev' })).rejected)
  sql.exec('UPDATE support_mail_intake SET expires_at=0')
  delete env.SUPPORT_EMAIL
  await flush()
  assert.equal(sql.prepare('SELECT count(*) AS n FROM support_mail_intake').get().n, 0)
  assert.equal(sent.length, 0)
  env.SUPPORT_ORIGIN = 'https://nestarc.dev'
  assert.ok((await receive({})).rejected)
})
