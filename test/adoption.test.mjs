import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { localeSwitchLink } from '../.vitepress/translated-routes.mjs'
import { buildCard, generate, inputs, render } from '../scripts/render-adoption.mjs'
import { verifyRelease } from '../scripts/check-adoption-release.mjs'

const source = await inputs()
const guide = 'guide/nestjs-prisma-tenant-isolation'
const json = '/adoption/v1/tenancy/0.18.0.json'
const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8')

test('the trash bin trial stays tied to its reviewed release and archive', async () => {
  const source = await inputs('soft-delete')
  const card = buildCard(source)
  const manifest = { ...source.release, dist: { integrity: source.release.integrity } }
  const registry = async () => ({ ok: true, json: async () => manifest })
  assert.equal((await verifyRelease(source, registry)).gitHead, card.api.commit)
  assert.equal(card.forVersion, '0.7.7')
  assert.equal(card.install, 'npm install --save-exact --strict-peer-deps @nestarc/soft-delete@0.7.7')
  assert.equal(card.example.url, 'https://nestarc.dev/examples/soft-delete-0.7.7.zip')
  assert.equal(card.example.sha256, source.example.sha256)
  assert.equal(card.release.peerDependencies['@nestjs/core'], '^10.0.0 || ^11.0.0')
  assert.equal(card.release.peerDependencies['@nestarc/tenancy'], '^0.15.0 || ^0.16.0 || ^0.18.0')
  assert.ok(card.release.peerDependencies['@nestarc/audit-log'].endsWith(' || ^0.9.1'))
  for (const peer of ['@nestarc/tenancy', '@nestarc/audit-log']) {
    assert.equal(card.release.peerDependenciesMeta[peer].optional, true)
  }
  assert.equal(card.unlistedCombinations, 'unknown')
  for (const change of [
    x => { x.release.version = '0.7.6' },
    x => { x.api.commit = 'a'.repeat(40) },
    x => { x.example.sha256 = '0'.repeat(64) },
    x => { delete x.card.conditionalVerification.cascadeRestore },
  ]) {
    const changed = structuredClone(source)
    change(changed)
    assert.throws(() => buildCard(changed))
  }
})

test('both trash bin guides link from discovery to an executable trial and rollback', async () => {
  const card = buildCard(await inputs('soft-delete'))
  const route = 'packages/soft-delete/agent-guide'
  const json = '/adoption/v1/soft-delete/' + card.forVersion + '.json'
  const llms = await read('public/llms.txt')
  assert.deepEqual(JSON.parse(await read('public' + json)), card)
  for (const item of [json, card.example.url, card.install]) assert.ok(llms.includes(item), item)
  for (const [locale, prefix] of [['en', ''], ['ko', 'ko/']]) {
    const page = await read(prefix + route + '.md')
    assert.ok(llms.includes(card.guides[locale]))
    assert.ok((await read(prefix + 'guide/adoption-roadmap.md')).includes('/' + prefix + route))
    for (const item of [json, card.manifest, card.install, new URL(card.example.url).pathname,
      ...card.example.commands, ...card.example.requiredEnv, 'cd ' + card.example.workingDirectory,
      '401', '403', 'DMMF', 'relationFilters: true', 'actorExtractor', '±1']) assert.ok(page.includes(item), item)
    for (const anchor of ['#try-it', '#compare', '#install', '#verify', '#rollback']) {
      assert.ok(page.includes('{' + anchor + '}'))
      assert.equal(localeSwitchLink(route + '.md', 'ko', anchor), '/ko/' + route + anchor)
      assert.equal(localeSwitchLink('ko/' + route + '.md', 'root', anchor), '/' + route + anchor)
    }
  }
  for (const file of ['agent-guide', 'index', 'installation', 'events', 'restore-purge']) {
    const doc = await read('packages/soft-delete/' + file + '.md')
    assert.doesNotMatch(doc, /--legacy-peer-deps|--force\b/)
    for (const [command] of doc.replaceAll('\\\n', ' ').matchAll(/^npm install .+$/gm)) {
      assert.doesNotMatch(command, /@(?:nestjs\/[\w-]+|prisma\/client|nestarc\/soft-delete)(?=\s|$)/)
    }
  }
})

test('release check requires the exact npm artifact and reverse peers', async () => {
  const { release } = source
  const registry = (change = () => {}) => async url => {
    const [, encoded, v] = new URL(url).pathname.split('/')
    const name = decodeURIComponent(encoded)
    const pkg = name === release.name
      ? { ...release, dist: { integrity: release.integrity } }
      : { name, version: v, peerDependencies: { [release.name]: release.reversePeers[name][v] } }
    change(pkg, v)
    return { ok: true, json: async () => pkg }
  }
  assert.equal((await verifyRelease(source, registry())).version, release.version)
  for (const change of [
    (p, v) => { if (v === 'latest') p.version = '0.19.0' },
    p => { if (p.dist) p.dist.integrity = 'other' },
    p => { p.gitHead = 'a'.repeat(40) },
    p => { p.deprecated = 'review' },
    p => { if (p.name === '@nestarc/inbox') p.peerDependencies = {} },
  ]) await assert.rejects(verifyRelease(source, registry(change)))
})

test('the reviewed npm target, API commit and support policy agree', () => {
  const result = buildCard(source)
  assert.equal(result.kind, 'nestarc.adoption-card')
  assert.equal(result.forVersion, '0.18.0')
  assert.equal(result.release.gitHead, result.api.commit)
  assert.deepEqual(result.release.reversePeers['@nestarc/inbox'], {
    '0.2.0': '^0.16.2', '0.2.2': '^0.16.2 || ^0.18.0',
  })
  assert.deepEqual(result.release.reversePeers['@nestarc/soft-delete'], {
    '0.7.5': '^0.15.0 || ^0.16.0', '0.7.6': '^0.15.0 || ^0.16.0',
    '0.7.7': '^0.15.0 || ^0.16.0 || ^0.18.0',
  })
  assert.equal(result.combinations.length, 6)
  assert.deepEqual(result.combinations.filter(c => c.postgresWorker === 'passed'), [
    { nest: '12.7.2', prisma: '7.10.1', consumer: 'passed', postgresWorker: 'passed' },
  ])
  assert.equal(result.unlistedCombinations, 'unknown')
  assert.equal(result.verification.length, 8)
  assert.deepEqual(result.conditionalVerification.worker, ['worker-retry'])
})

test('stale release, missing evidence and incomplete translations fail closed', () => {
  for (const mutate of [
    x => { x.card.forVersion = '0.19.0' },
    x => { x.card.slug = 'actions' },
    x => { x.pkg.version = '0.19.0' },
    x => { x.pkg.supportStatus = 'Preview' },
    x => { x.api.tag = 'v0.16.7' },
    x => { x.api.commit = 'a'.repeat(40) },
    x => { x.release.version = '0.16.7' },
    x => { x.release.integrity = 'sha512-unavailable' },
    x => { delete x.release.peerDependencies.rxjs },
    x => { delete x.release.reversePeers['@nestarc/inbox'] },
    x => { delete x.release.reversePeers['@nestarc/inbox']['0.2.2'] },
    x => { delete x.release.reversePeers['@nestarc/soft-delete']['0.7.7'] },
    x => { x.softDelete.peerDependencies['@nestarc/tenancy'] = '^0.16.0' },
    x => { x.card.combinations.push(x.card.combinations[0]) },
    x => { delete x.card.locales.ko },
    x => { x.card.doctorOnly.manifest.defaults.tenantB = 'A' },
    x => { x.card.doctorOnly.manifest.tables.pop() },
    x => { x.card.doctorOnly.manifest.defaults.url = 'postgresql://example' },
    x => { x.card.locales.en.alternatives.shift() },
    x => { x.card.locales.ko.useWhen[0] = ' ' },
    x => { delete x.card.locales.ko.verification['cross-write'] },
    x => { x.card.evidence.cli = 'https://example.com' },
  ]) {
    const input = structuredClone(source)
    mutate(input)
    assert.throws(() => render(input), undefined, String(mutate))
  }
})

test('English, Korean and JSON agree on evidence, versions and handoffs', async () => {
  const outputs = render(source)
  assert.equal(outputs.size, 6)
  const data = JSON.parse(outputs.get('public' + json))
  const llms = await read('public/llms.txt')
  assert.ok(llms.includes('https://nestarc.dev' + json))
  assert.ok((await read('packages/tenancy/agent-guide.md')).includes(json))
  for (const [lang, prefix] of [['en', ''], ['ko', 'ko/']]) {
    const page = outputs.get(prefix + guide + '.md')
    assert.ok(llms.includes(data.guides[lang]))
    assert.ok(page.includes(data.package + '@' + data.forVersion))
    assert.ok(page.includes(json))
    assert.ok(page.includes('`@nestarc/inbox@0.2.2` → `^0.16.2 || ^0.18.0`'))
    assert.ok(page.includes((lang === 'ko' ? '/ko/packages/inbox/' : '/packages/inbox/operations') + '#tenancy-018'))
    for (const { url } of data.evidence) assert.ok(page.includes(new URL(url).pathname + new URL(url).hash))
    for (const step of Object.values(data.locales[lang].verification)) assert.ok(page.includes(step))
    for (const id of ['#compare', '#compatibility', '#ownership', '#verify', '#rollback']) {
      assert.ok(page.includes('{' + id + '}'))
      assert.equal(localeSwitchLink(guide + '.md', 'ko', id), '/ko/' + guide + id)
      assert.equal(localeSwitchLink('ko/' + guide + '.md', 'root', id), '/' + guide + id)
    }
    for (const path of ['guide/adoption-roadmap.md', 'packages/tenancy/index.md']) {
      assert.ok((await read(prefix + path)).includes('/' + prefix + guide))
    }
  }
})

test('both discovery pages offer the same published CLI without runtime setup', async () => {
  const outputs = render(source)
  const card = JSON.parse(outputs.get('public' + json))
  const { doctorOnly: tool } = card
  const route = 'guide/prisma-rls-check'
  const llms = await read('public/llms.txt')
  const sample = new URL(tool.manifestUrl).pathname
  assert.ok(llms.includes(tool.manifestUrl))
  assert.deepEqual(card.publishedCli.nonInteractive, ['check', 'doctor', 'plan', 'render'])
  assert.equal(tool.runtimeChanges, false)
  assert.equal(tool.prismaCommand, 'DATABASE_URL="${APP_DATABASE_URL:?}" ./node_modules/.bin/tenancy doctor --from-prisma --shared-models=Country --role=app_user --active --tenant-a=A --tenant-b=B --json')
  assert.equal(tool.install, 'npm install --save-dev --save-exact --strict-peer-deps @nestarc/tenancy@0.18.0')
  assert.equal(tool.command, 'DATABASE_URL="${APP_DATABASE_URL:?}" ./node_modules/.bin/tenancy doctor --manifest=doctor.json --active --json')
  assert.deepEqual(Object.keys(tool.exitCodes), ['0', '1', '2'])
  assert.deepEqual(JSON.parse(outputs.get('public' + sample)), tool.manifest)
  assert.ok(card.searchTerms.includes('Prisma Postgres RLS'))
  for (const [lang, prefix] of [['en', ''], ['ko', 'ko/']]) {
    const doc = outputs.get(prefix + route + '.md')
    assert.ok(llms.includes(tool.guides[lang]))
    assert.ok(card.locales[lang].alternatives.some(a => a.id === 'doctor-only'))
    assert.ok(card.locales[lang].verification['policy-drift'].includes('GRANT SELECT'))
    for (const text of ['Prisma RLS', tool.install, tool.command, tool.prismaCommand, 'readOnlySharedModels', sample, 'GRANT SELECT', json, 'BYPASSRLS', 'has_any_column_privilege']) {
      assert.ok(doc.includes(text), text)
    }
    assert.deepEqual(JSON.parse(doc.split('```json\n')[1].split('```')[0]), tool.manifest)
    assert.doesNotMatch(doc, /--legacy-peer-deps|--force\b/)
    for (const file of [guide, 'guide/index', 'packages/tenancy/index']) {
      const body = outputs.get(prefix + file + '.md') ?? await read(prefix + file + '.md')
      assert.ok(body.includes('/' + prefix + route), file)
    }
    for (const anchor of ['#install', '#inventory', '#run', '#limits']) {
      assert.ok(doc.includes('{' + anchor + '}'))
      assert.equal(localeSwitchLink(route + '.md', 'ko', anchor), '/ko/' + route + anchor)
      assert.equal(localeSwitchLink('ko/' + route + '.md', 'root', anchor), '/' + route + anchor)
    }
  }
})

test('the check rejects hand edits and rendering preserves previous cards', async t => {
  const directory = await mkdtemp(path.join(tmpdir(), 'tenancy-card-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  await generate(false, directory)
  await generate(true, directory)
  const historical = path.join(directory, 'public/adoption/v1/tenancy/0.16.7.json')
  await writeFile(historical, 'old')
  await writeFile(path.join(directory, guide + '.md'), 'stale')
  await assert.rejects(generate(true, directory), /Stale .*adoption:render/)
  await generate(false, directory)
  assert.equal(await readFile(historical, 'utf8'), 'old')
})
