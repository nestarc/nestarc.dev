// Extract exact package names and versions, never execute Markdown as shell.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { generatedApiPackages, getPackage } from '../../data/package-catalog.mjs'

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
const reference = JSON.parse(read('scripts/guide-example/package.json'))
const files = [
  'getting-started.md', 'ko/getting-started.md', 'blog/nestjs-audit-log-without-refactoring.md',
  ...['audit-trail', 'example-saas-api', 'feature-flags-rollout', 'multi-tenant-saas', 'prisma-7']
    .map(name => `guide/${name}.md`),
  ...generatedApiPackages.map(({ slug }) => `packages/${slug}/installation.md`),
  'ko/packages/inbox/index.md', 'ko/packages/rag/index.md',
]
// The other guides install Prisma with the driver adapter. Test the basic
// package installation separately from optional storage and queue backends.
const standalone = new Set(['actions', 'api-keys', 'idempotency', 'jobs', 'rag', 'rbac', 'safe-response'])
const blocks = (source, language) => [...source.matchAll(/^```(\w+)\n([\s\S]*?)^```$/gm)]
  .filter(m => m[1] === language).map(m => m[2])

function installBlock(path, source, target) {
  const scripts = [...blocks(source, 'bash'), ...blocks(source, 'sh')].filter(code =>
    code.split('\n').some(line => line.startsWith('npm install ') && line.includes(' ' + target)))
  assert.equal(scripts.length, 1, path)
  const commands = scripts[0].replace(/\\\n/g, ' ').split('\n').filter(line => line.startsWith('npm install '))
  return { before: source.slice(0, source.indexOf(scripts[0])), commands }
}

function exactPins(path, commands, versions = {}) {
  const pins = {}
  for (const line of commands) {
    assert.ok(line.includes('--save-exact'), path)
    for (const spec of line.split(/\s+/).slice(2)) {
      if (['--strict-peer-deps', '--save-dev', '--save-exact'].includes(spec)) continue
      const [, name, version] = /^((?:@[a-z0-9-]+\/)?[a-z0-9-]+)@(\d+\.\d+\.\d+)$/.exec(spec) ?? []
      assert.ok(name && !Object.hasOwn(pins, name), path + ' ' + spec)
      if (name.startsWith('@nestarc/')) {
        assert.equal(version, versions[name] ?? getPackage(name.slice('@nestarc/'.length)).version, path)
      }
      pins[name] = version
    }
  }
  for (const [name, version] of Object.entries(versions)) assert.equal(pins[name], version, path)
  return pins
}

function checkedOverride(path, name, pins) {
  const json = blocks(read(path), 'json').find(block => block.includes(JSON.stringify(name)))
  const expected = { [name]: pins }
  assert.deepEqual(JSON.parse(json), { overrides: expected }, path)
  return expected
}

const starter = Object.fromEntries(['@nestjs/common', '@nestjs/core', '@nestjs/platform-express', 'reflect-metadata',
  'rxjs', 'typescript', '@types/node'].map(name => [name, reference.devDependencies[name]]))

export function guideInstalls() {
  const results = {}
  const queue = checkedOverride('packages/jobs/installation.md', 'bullmq@5.81.6', { semver: '7.8.6' })
  const legacy = checkedOverride('guide/prisma-7.md', '@prisma/config@6.19.3', { 'deepmerge-ts': '8.0.0', effect: '3.22.6' })
  for (const path of files) {
    const source = read(path)
    const slug = /^(?:ko\/)?packages\/([^/]+)\//.exec(path)?.[1]
    const basic = standalone.has(slug)
    const target = basic ? `@nestarc/${slug}@` : 'prisma@' + reference.devDependencies.prisma
    const { before, commands } = installBlock(path, source, target)
    if (['guide/prisma-7.md', 'guide/multi-tenant-saas.md'].includes(path)) {
      const json = blocks(before, 'json').find(block => block.includes('"overrides"'))
      assert.deepEqual(JSON.parse(json), { overrides: reference.overrides }, path)
    } else if (!basic) {
      assert.ok(before.includes('(/guide/prisma-7#install-the-postgresql-adapter)'), path)
    }
    // Data Subject is installed separately before the Prisma 5 and 7 setup paths.
    if (path === 'packages/data-subject/installation.md') {
      const first = before.match(/^npm install .*@nestarc\/data-subject@.*$/m)
      assert.ok(first, path)
      commands.unshift(first[0])
    }
    const pins = exactPins(path, commands.filter(line => !basic || line.includes(' ' + target)))
    if (slug) assert.equal(pins['@nestarc/' + slug], getPackage(slug).version, path)
    if (slug === 'rag') {
      assert.ok(before.includes('(/packages/jobs/installation#bullmq-dependencies)'), path)
      assert.equal(pins.bullmq, '5.81.6', path)
    }
    if (!basic) {
      for (const name of ['prisma', '@prisma/client', '@prisma/adapter-pg']) {
        assert.equal(pins[name], reference.devDependencies.prisma, path + ' ' + name)
      }
    }
    // The soft-delete recipe includes a complete Nest starter. Other guides
    // add dependencies to an existing Nest Express project.
    const app = slug === 'soft-delete' ? {} : starter
    if (path === 'guide/multi-tenant-saas.md') {
      const base = { ...app, '@nestjs/testing': true, '@types/jest': true, expect: true }
      const expected = Object.entries(reference.devDependencies).filter(([name]) => !Object.hasOwn(base, name))
      assert.deepEqual(pins, Object.fromEntries(expected), 'Check the walkthrough against its locked consumer')
      assert.ok(commands[0].includes('@nestjs/swagger@'), 'Resolve the matching Swagger peer first')
    }
    results[path] = { name: 'nestarc-guide-install', private: true, overrides: basic ? {} : reference.overrides,
      dependencies: { ...app, ...pins } }
    if (slug === 'rag') results[path].overrides = queue
  }

  const jobs = 'packages/jobs/installation.md'
  const backend = installBlock(jobs, read(jobs), 'bullmq@')
  assert.ok(backend.before.includes('(#bullmq-dependencies)'))
  results[jobs + '#bullmq-dependencies'] = { ...results[jobs], overrides: queue,
    dependencies: { ...results[jobs].dependencies, ...exactPins(jobs, backend.commands, { bullmq: '5.81.6' }) } }

  // The bridge predates Outbox 0.5. The delivery guide also deliberately
  // pins Tenancy and Idempotency. Keep the exceptions local to those guides.
  const bridge = { '@nestarc/outbox': '0.4.1', bullmq: '5.81.6' }
  const rbac = 'packages/rbac/installation.md'
  for (const [path, versions] of Object.entries({
    [rbac]: {}, 'packages/rbac/prisma-storage.md': {}, 'guide/rbac-access-control.md': {},
    'packages/jobs/outbox-bridge.md': bridge,
    'guide/async-delivery-workflow.md': { ...bridge, '@nestarc/tenancy': '0.16.1', '@nestarc/idempotency': '1.0.0' },
  })) {
    const { before, commands } = installBlock(path, read(path), 'prisma@6.19.3')
    assert.ok(before.includes('(/guide/prisma-7#existing-prisma-6-projects)'), path)
    if (versions.bullmq) assert.ok(before.includes('(/packages/jobs/installation#bullmq-dependencies)'), path)
    const pins = exactPins(path, commands, { ...versions, '@prisma/client': '6.19.3', prisma: '6.19.3' })
    const app = path.startsWith('packages/rbac/') ? results[rbac].dependencies : starter
    results[path === rbac ? path + ' (Prisma 6)' : path] = { name: 'nestarc-guide-install', private: true,
      overrides: { ...legacy, ...(versions.bullmq && queue) }, dependencies: { ...app, ...pins } }
  }
  return results
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(guideInstalls()))
}
