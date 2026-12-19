import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { checkHealth } from '../support-server/health.js'
import { reviewMailboxRemoval } from '../support-server/mailbox-storage.js'
import worker from '../support-server/retention-worker.js'
import { approveDeletion, runRetention } from '../support-server/retention.js'
import { fixture, storageBindings } from './mail-fixture.mjs'

// Freeze both stores before the simulated incident. The restored copy has no mail or sales bindings.
function snapshot(t, source) {
  const dir = mkdtempSync(join(tmpdir(), 'support-restore-'))
  let sql
  t.after(() => {
    sql?.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const path = join(dir, 'copy.sqlite')
  source.sql.prepare('VACUUM INTO ?').run(path)
  const files = structuredClone(source.files)
  return () => {
    sql = new DatabaseSync(path)
    return { sql, files, env: storageBindings(sql, files) }
  }
}

const empty = { original: false, message: false, replies: 0, unsettled: 0 }

test('private inbox restore replays reviewed removals only and checks R2, D1 and reply history independently', async t => {
  const f = fixture(t, {
    SUPPORT_ORIGIN: 'https://nestarc.dev', SUPPORT_MAIL_ADDRESS: 'support@nestarc.dev',
    SUPPORT_MAILBOX_ENABLED: 'true', SUPPORT_MAILBOX_ADMIN_ID: '2', SUPPORT_MAIL_TEST_TO: undefined,
  })
  const record = async alias => {
    await f.receive({ to: alias + '@nestarc.dev' })
    const { items: [item] } = await (await f.request(2, '/mailbox?recipient=' + alias)).json()
    const reply = await f.request(2, '/mailbox/' + item.id + '/reply', {
      requestId: crypto.randomUUID(), body: 'Synthetic reply',
    })
    assert.equal(reply.status, 202)
    return item.id
  }
  const id = await record('contact')
  const held = await record('billing')
  const pending = await record('sales')
  const unreviewed = await record('privacy')
  // Simulate settled replies without running any delivery queue.
  f.sql.prepare("UPDATE support_mailbox_replies SET status = 'sent' WHERE message_id != ?").run(pending)
  const stored = { original: true, message: true, replies: 1, unsettled: 0 }
  assert.deepEqual(await reviewMailboxRemoval(f.env, id), stored)
  const restore = snapshot(t, f)
  const key = 'mailbox/' + id + '.eml'
  const remove = 'DELETE FROM support_mailbox_messages WHERE id = ?'
  await f.env.SUPPORT_FILES.delete(key)
  assert.deepEqual(await reviewMailboxRemoval(f.env, id), { ...stored, original: false })
  f.sql.prepare(remove).run(id)
  assert.deepEqual(await reviewMailboxRemoval(f.env, id), empty)

  const copy = restore()
  const review = message => reviewMailboxRemoval(copy.env, message)
  assert.deepEqual(await review(id), stored)
  // A newer hold and a restored outbound job each require a fresh decision.
  const completed = new Set([id, held, pending])
  const holds = new Set([held])
  for (const message of [id, held, pending, unreviewed]) {
    const state = await review(message)
    if (holds.has(message) || state.unsettled || !completed.has(message)) continue
    await copy.env.SUPPORT_FILES.delete('mailbox/' + message + '.eml')
    copy.sql.prepare(remove).run(message)
  }
  assert.deepEqual(await review(id), empty)
  assert.deepEqual(await review(held), stored)
  assert.deepEqual(await review(unreviewed), stored)
  assert.deepEqual(await review(pending), { ...stored, unsettled: 1 })
  assert.deepEqual(copy.sql.prepare('PRAGMA foreign_key_check').all(), [])
  assert.equal(f.sent.length, 0)
  // An independent object restore can leave an orphan after the database row is gone.
  copy.files.set(key, new Uint8Array([1]))
  assert.deepEqual(await review(id), { ...empty, original: true })
  await copy.env.SUPPORT_FILES.delete(key)
  assert.deepEqual(await review(id), empty)
  await assert.rejects(review('../wrong-key'), /message ID/)
  copy.env.SUPPORT_FILES.head = async () => undefined
  await assert.rejects(review(id), /Incomplete inbox check/)
  copy.env.SUPPORT_FILES.head = async () => { throw Error('R2 unavailable') }
  await assert.rejects(review(id), /R2 unavailable/)
})

test('restoring a support case reconciles approval, file retry and purchase reference before reopening', async t => {
  const f = fixture(t)
  const request = async () => {
    const id = await f.create(1, { file: new File(['sample'], 'sample.txt') })
    assert.equal((await f.request(1, '/cases/' + id + '/deletion', { action: 'request' })).status, 200)
    return id
  }
  const id = await request()
  const other = await request()
  f.sql.prepare('INSERT INTO support_purchases VALUES (?, ?)').run(id, 'ocr_' + 'x'.repeat(43))
  const restore = snapshot(t, f)
  const approve = env => approveDeletion(env, { id: 'github:2', admin: true }, id)
  await approve(f.env)
  assert.equal((await runRetention(f.env, { dryRun: false })).cases, 1)

  const { env, sql, files } = restore()
  const health = async () => (await checkHealth(env)).json()
  const scheduled = () => worker.scheduled({ scheduledTime: Date.now() }, env)
  const pending = () => sql.prepare('SELECT case_id FROM support_file_deletions').all().map(row => row.case_id)
  assert.equal((await runRetention(env)).cases, 0)
  // Only the first case has an approved, completed deletion in the external record.
  await approve(env)
  await scheduled()
  assert.equal((await health()).checks.retention, null)
  assert.equal(files.size, 2)
  assert.equal(sql.prepare('SELECT count(*) n FROM support_purchases').get().n, 1)
  env.SUPPORT_RETENTION_START_MS = Date.now() - 37 * 3600000
  assert.equal((await health()).checks.retention, false)
  env.SUPPORT_RETENTION_APPLY = 'true'
  const bucket = env.SUPPORT_FILES
  env.SUPPORT_FILES = { ...bucket, async delete() { throw Error('R2 unavailable') } }
  await assert.rejects(scheduled(), /Support retention failed/)
  assert.deepEqual(pending(), [id])
  assert.equal(files.size, 2)
  assert.equal((await health()).checks.retention, false)
  assert.equal(sql.prepare('SELECT count(*) n FROM support_purchases').get().n, 0)
  for (const table of ['support_messages', 'support_audit_events']) {
    assert.equal(sql.prepare(`SELECT count(*) n FROM ${table} WHERE case_id = ?`).get(id).n, 0)
  }

  // Lose the D1 acknowledgement after a successful R2 deletion. Replay the queue idempotently.
  env.SUPPORT_FILES = bucket
  sql.exec(`CREATE TRIGGER fail_ack BEFORE DELETE ON support_file_deletions
    BEGIN SELECT RAISE(ABORT, 'ack lost'); END`)
  await assert.rejects(scheduled(), /Support retention failed/)
  assert.deepEqual(pending(), [id])
  assert.equal(files.size, 1)
  assert.equal((await health()).checks.retention, false)
  sql.exec('DROP TRIGGER fail_ack')
  const restart = snapshot(t, { sql, files })
  await scheduled()
  assert.deepEqual(pending(), [])
  assert.equal((await health()).checks.retention, true)
  assert.equal((await runRetention(env)).objects, 0)
  assert.deepEqual(sql.prepare('SELECT id FROM support_cases').all().map(row => row.id), [other])
  assert.ok([...files.keys()][0].startsWith('support/' + other + '/'))
  assert.deepEqual(sql.prepare('PRAGMA foreign_key_check').all(), [])
  sql.exec('UPDATE support_retention_runs SET completed_at = completed_at - 37 * 3600000')
  assert.equal((await health()).checks.retention, false)

  // Restore a snapshot taken between the interrupted acknowledgement and the successful retry.
  const recovered = restart()
  assert.equal((await runRetention(recovered.env)).objects, 1)
  assert.equal((await runRetention(recovered.env, { dryRun: false })).objects, 1)
  assert.equal((await runRetention(recovered.env)).objects, 0)
  assert.deepEqual(recovered.files, files)
})
