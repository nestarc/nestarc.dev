// Compile the published blocks as a single Nest application. Never read a
// developer's .env or run migrations against an existing application database.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { parseArgs } from 'node:util'
import { guideInstalls } from './installs.mjs'

const { values } = parseArgs({ options: { postgres: { type: 'boolean' } } })
const source = await readFile(new URL('../../guide/multi-tenant-saas.md', import.meta.url), 'utf8')
const blocks = [...source.matchAll(/^```(\w+)\n([\s\S]*?)^```$/gm)]
const example = new Map()
for (const [, language, block] of blocks) {
  if (!['typescript', 'prisma'].includes(language)) continue
  const file = block.match(/^\/\/ ((?:(?:src|prisma|test)\/[\w./-]+|prisma\.config)\.(?:ts|prisma))\n/)?.[1]
  if (file) {
    assert.ok(!file.includes('..') && !example.has(file), file)
    example.set(file, block)
  }
}
const snippet = start => {
  const found = blocks.filter(([, , block]) => block.startsWith(start))
  assert.equal(found.length, 1, start)
  return found[0][2]
}
example.set('src/async-config.ts', snippet("import { Module } from '@nestjs/common'"))
example.set('src/health.controller.ts', snippet("import { Controller, Get } from '@nestjs/common'"))
const spec = 'test/tasks.service.spec.ts'
const [extraImport, isolation] = snippet('import { expectTenantIsolation }').split(/\n\n(?=it\()/)
assert.ok(isolation && example.get(spec)?.endsWith('});\n'))
example.set(spec, extraImport + '\n' + example.get(spec).slice(0, -4) + isolation + '});\n')
for (const file of ['src/main.ts', 'prisma/schema.prisma', 'prisma.config.ts', 'test/tasks.e2e-spec.ts']) {
  assert.ok(example.has(file), file)
}

const work = await mkdtemp(join(tmpdir(), 'nestarc-guide-'))
const env = { ...process.env, CHECKPOINT_DISABLE: '1', MIGRATION_DATABASE_URL: 'postgresql://localhost/compile_only' }
delete env.DATABASE_URL
const run = (command, ...args) => execFileSync(command, args, { cwd: work, env, stdio: 'inherit' })
const tool = cmd => join(work, 'node_modules', '.bin', cmd)
try {
  for (const file of ['package.json', 'package-lock.json', 'tsconfig.json']) {
    await copyFile(new URL(file, import.meta.url), join(work, file))
  }
  guideInstalls()
  for (const [file, block] of example) {
    await mkdir(dirname(join(work, file)), { recursive: true })
    await writeFile(join(work, file), block)
  }
  run('npm', 'ci', '--strict-peer-deps', '--ignore-scripts', '--no-audit', '--no-fund')
  run(tool('prisma'), 'generate')
  run(tool('tsc'), '-p', 'tsconfig.json')
  console.log(`Compiled ${example.size} files extracted from the multi-tenant guide.`)
  if (values.postgres) await checkDatabase()
} finally {
  await rm(work, { recursive: true, force: true })
}

async function checkDatabase() {
  const url = new URL(process.env.GUIDE_POSTGRES_URL)
  assert.ok(['postgres:', 'postgresql:'].includes(url.protocol) && url.hostname === '127.0.0.1' &&
    url.pathname === '/postgres' && !url.search && !url.hash, 'Use a disposable loopback PostgreSQL server')
  const { Client } = createRequire(join(work, 'package.json'))('pg')
  const admin = new Client({ connectionString: url.href })
  const id = 'guide_' + randomBytes(10).toString('hex')
  const password = randomBytes(24).toString('hex')
  await admin.connect()
  let databaseCreated = false
  let roleCreated = false
  try {
    await admin.query('CREATE DATABASE ' + id)
    databaseCreated = true
    url.pathname = '/' + id
    env.MIGRATION_DATABASE_URL = url.href
    run(tool('prisma'), 'db', 'push')
    const owner = new Client({ connectionString: url.href })
    await owner.connect()
    try {
      const policies = snippet('-- ===')
      const grants = snippet('CREATE ROLE app_user').replaceAll('app_user', id).replace('your_password', password)
      await owner.query(policies + '\n' + grants)
      roleCreated = true
    } finally {
      await owner.end()
    }
    url.username = id
    url.password = password
    env.DATABASE_URL = url.href
    delete env.MIGRATION_DATABASE_URL
    // The guide targets the Jest globals in Nest starter apps. Use Node's
    // runner and Jest's own matchers to run the compiled tests unchanged.
    await writeFile(join(work, 'globals.cjs'), `
      const { before, after, it, describe } = require('node:test')
      Object.assign(globalThis, { beforeAll: before, afterAll: after, it, describe, expect: require('expect').expect })
    `)
    run(process.execPath, '--require', './globals.cjs', '--test', 'dist/test/tasks.service.spec.js', 'dist/test/tasks.e2e-spec.js')
  } finally {
    try {
      if (databaseCreated) await admin.query('DROP DATABASE ' + id + ' WITH (FORCE)')
      if (roleCreated) await admin.query('DROP ROLE ' + id)
    } finally {
      await admin.end()
    }
  }
}
