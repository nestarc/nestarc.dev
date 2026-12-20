// Save as test/postgres/role-change-lab.test.cjs in nestarc/actions v0.2.0.
// From that checkout: env -u ACTIONS_TEST_DATABASE_URL npm run test:postgres
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const { fixture, actor, reviewer, name, input } = require('./fixture.cjs')

for (const scenario of ['unchanged', 'withdrawn', 'reissued']) {
  test(`role-change lab / ${scenario}`, async t => {
    const { service, owner, schema, counts } = await fixture(t)
    const propose = () => service.propose(actor, name, 'ticket-1', input)
    const { actionId } = await propose()
    const log = message => t.diagnostic(`${scenario} ${actionId} ${message}`)

    // The owner connection is only for observing and arranging test data.
    async function check(state, role, n) {
      const receipt = await service.get(actor, actionId)
      assert.equal(receipt.actionId, actionId)
      assert.equal(receipt.state, state)
      const { rows } = await owner.query(
        'SELECT role FROM demo_members WHERE tenant_id = $1 AND member_id = $2',
        [actor.tenantId, input.memberId],
      )
      assert.deepEqual(rows, [{ role }])
      const evidence = await counts()
      assert.deepEqual(evidence, { changes: n, outbox: n, executions: n })
      log(`${state} role=${role} changes=${evidence.changes} outbox=${evidence.outbox} executions=${evidence.executions}`)
      return receipt
    }

    // Recover the same proposal, then check the boundary before approval.
    assert.equal((await propose()).actionId, actionId)
    const review = await service.review(reviewer, actionId)
    assert.deepEqual(review.summary, { memberId: 'member-1', before: 'member', after: 'admin' })
    await assert.rejects(service.execute(actor, actionId), { code: 'APPROVAL_REQUIRED' })
    await check('pending', 'member', 0)

    // Only the independently authenticated human makes this decision.
    await service.decide(reviewer, actionId, 'approve')
    await check('approved', 'member', 0)

    if (scenario !== 'unchanged') {
      const removed = await owner.query(
        `DELETE FROM demo_permissions
         WHERE tenant_id = $1 AND subject_type = 'approver' AND subject_id = $2
         RETURNING permission`,
        [reviewer.tenantId, reviewer.approverId],
      )
      assert.equal(removed.rowCount, 1)
      if (scenario === 'reissued') {
        // The example's insert trigger gives this grant a new issuance ID.
        await owner.query(
          `INSERT INTO demo_permissions (tenant_id, subject_type, subject_id, permission)
           VALUES ($1, 'approver', $2, $3)`,
          [reviewer.tenantId, reviewer.approverId, removed.rows[0].permission],
        )
      }
      const code = scenario === 'withdrawn' ? 'FORBIDDEN' : 'STALE_PLAN'
      await assert.rejects(service.execute(actor, actionId), { code })
      log(code)
      await check('approved', 'member', 0)
      return
    }

    // The tagged worker commits and exits before returning its receipt.
    const worker = spawnSync(process.execPath, [require.resolve('./process.cjs'), schema, actionId], {
      timeout: 15_000, encoding: 'utf8',
    })
    if (worker.error) throw worker.error
    assert.equal(worker.status, 42, worker.stderr)
    log('worker exit=42')

    const receipt = await check('executed', 'admin', 1)
    assert.equal(receipt.next, 'inspect_result')
    assert.deepEqual(receipt.result, input)
    log(JSON.stringify(receipt.result))

    // Test-only replay after inspection. Never retry an unknown outcome blindly.
    assert.deepEqual(await service.execute(actor, actionId), receipt)
    await check('executed', 'admin', 1)
  })
}
