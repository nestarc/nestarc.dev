import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { getPlatformProxy } from 'wrangler'
import { cases } from '../support-server/cases.js'
import { runRetention } from '../support-server/retention.js'
import { reviewMailboxOriginals } from '../support-server/mailbox-storage.js'

test('Wrangler upgrades an existing local D1 database and reconciles real local R2 bindings', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'nestarc-local-'))
  const root = resolve(import.meta.dirname, '..')
  const configPath = join(dir, 'wrangler.jsonc')
  const state = join(dir, 'state')
  const migrations = join(dir, 'migrations')
  t.after(() => rm(dir, { recursive: true, force: true }))
  await copyFile(join(root, 'wrangler.support.local.jsonc'), configPath)
  await mkdir(migrations)
  const files = (await readdir(join(root, 'migrations'))).filter(name => name.endsWith('.sql')).sort()
  function apply() {
    execFileSync(join(root, 'node_modules/.bin/wrangler'),
      ['d1', 'migrations', 'apply', 'SUPPORT_DB', '--local', '--config', configPath, '--persist-to', state],
      { cwd: dir, env: { ...process.env, CI: 'true', WRANGLER_SEND_METRICS: 'false' } })
  }
  const open = () => getPlatformProxy({
    configPath, envFiles: [], remoteBindings: false, persist: { path: join(state, 'v3') },
  })
  for (const file of files.filter(file => file < '0009')) {
    await copyFile(join(root, 'migrations', file), join(migrations, file))
  }
  apply()
  const previous = await open()
  try {
    const db = previous.env.SUPPORT_DB
    await db.prepare(`INSERT INTO support_cases (id, owner_id, author, subject, product, category, created_at, updated_at, last_role)
      VALUES ('legacy','github:1','tester','Original','tenancy','technical',1,1,'customer')`).run()
    await db.prepare(`INSERT INTO support_messages (id, case_id, author, role, body, created_at)
      VALUES ('original','legacy','tester','customer','Keep this message',1)`).run()
  } finally {
    await previous.dispose()
  }
  for (const file of files.filter(file => file >= '0009')) {
    await copyFile(join(root, 'migrations', file), join(migrations, file))
  }
  apply()
  const platform = await open()
  const { SUPPORT_DB: db, SUPPORT_FILES: bucket } = platform.env
  try {
    assert.equal(await db.prepare('SELECT count(*) FROM d1_migrations').first('count(*)'), files.length)
    assert.equal(await db.prepare("SELECT body FROM support_messages WHERE id = 'original'").first('body'), 'Keep this message')
    const user = { id: 'github:1', name: 'tester', admin: false }
    const requestId = crypto.randomUUID()
    const request = async (path, form) => {
      const init = form ? { method: 'POST', body: form } : {}
      return cases(new Request('https://nestarc.test/support-api' + path, init), platform.env, user, path)
    }
    const submit = async () => {
      const form = new FormData()
      for (const [key, value] of Object.entries({ requestId, body: 'Test attachment', product: 'tenancy',
        category: 'technical', subject: 'Local D1 and R2', file: new File(['example'], 'example.log') })) form.set(key, value)
      return (await request('/cases', form)).json()
    }
    const [first, second] = await Promise.all([submit(), submit()])
    assert.deepEqual(first, second)
    const path = '/cases/' + first.id
    const { messages } = await (await request(path)).json()
    assert.equal(messages.length, 1)
    const download = () => request(path + '/files/' + messages[0].id)
    assert.equal(await (await download()).text(), 'example')
    await db.prepare("INSERT INTO support_file_uploads VALUES ('stale','example',1)").run()
    await bucket.put('support/example/stale', 'expired')
    assert.equal((await runRetention(platform.env)).objects, 1)
    assert.ok(await bucket.head('support/example/stale'))
    await runRetention(platform.env, { dryRun: false })
    assert.equal(await bucket.head('support/example/stale'), null)
    assert.equal((await bucket.list({ prefix: 'support/' })).objects.length, 1)
    assert.equal(await (await download()).text(), 'example')
    const untracked = 'a'.repeat(64)
    await bucket.put('mailbox/' + untracked + '.eml', 'fixture')
    assert.deepEqual((await reviewMailboxOriginals(platform.env)).untracked, [untracked])
  } finally {
    await platform.dispose()
  }
})
