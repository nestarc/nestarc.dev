import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getPackage } from '../data/package-catalog.mjs'
import { doctorGuide } from './doctor-guide.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const origin = 'https://nestarc.dev'
const route = '/guide/nestjs-prisma-tenant-isolation'
const doctorRoute = '/guide/prisma-rls-check'
const verification = [
  'clean-install', 'strict-build', 'policy-drift', 'doctor-active',
  'authenticated-http', 'cross-write', 'rollback', 'pool-reuse',
]
const conditionalVerification = { worker: ['worker-retry'] }
const evidence = ['peer-ranges', 'consumer-tests', 'worker-test', 'app-responsibility', 'cli']
const text = value => typeof value === 'string' && value.trim().length > 0
const strings = values => Array.isArray(values) && values.length > 0 && values.every(text)

export async function inputs(slug = 'tenancy') {
  assert.ok(['tenancy', 'soft-delete'].includes(slug))
  const json = async file => JSON.parse(await readFile(path.join(root, file), 'utf8'))
  const card = await json(`data/adoption/${slug}.json`)
  assert.match(card.forVersion, /^\d+\.\d+\.\d+$/)
  const source = {
    card, pkg: getPackage(slug),
    api: await json(`api/${slug}/.generated.json`),
    release: await json(`data/adoption/releases/${slug}-${card.forVersion}.json`),
  }
  if (slug === 'soft-delete') {
    const archive = `/examples/${slug}-${card.forVersion}.zip`
    const bytes = await readFile(path.join(root, 'public', archive))
    source.example = { url: origin + archive, sha256: createHash('sha256').update(bytes).digest('hex') }
  } else {
    const current = getPackage('soft-delete').version
    source.softDelete = await json(`data/adoption/releases/soft-delete-${current}.json`)
  }
  return source
}

// Explicit review is required before carrying an editorial decision or test
// evidence to another release. A peer range alone does not certify a combination.
export function buildCard({ card, pkg, api, release, example, softDelete }) {
  const { slug, forVersion: version } = card
  assert.equal(card.schemaVersion, 1)
  assert.ok(['tenancy', 'soft-delete'].includes(slug))
  assert.equal(pkg.slug, slug)
  assert.equal(pkg.version, version, 'Review the adoption card for this catalog version')
  assert.equal(pkg.supportStatus, 'Supported', 'Reassess the release support policy')
  assert.equal(pkg.apiStatus, 'Generated')
  assert.equal(release.name, `@nestarc/${slug}`)
  assert.equal(release.version, version, 'Wrong npm snapshot')
  assert.match(release.gitHead, /^[a-f0-9]{40}$/)
  assert.match(release.integrity, /^sha512-[A-Za-z0-9+/]{86}==$/)
  assert.deepEqual(api, {
    package: release.name, slug, repository: pkg.repository,
    version, tag: `v${version}`, commit: release.gitHead,
  }, 'API source differs from npm or the catalog')
  assert.match(card.reviewedOn, /^\d{4}-\d{2}-\d{2}$/)
  assert.equal(new Date(card.reviewedOn).toISOString().slice(0, 10), card.reviewedOn)
  assert.ok(strings(card.searchTerms) && text(release.engines.node))
  const peers = release.peerDependencies
  for (const name of ['@nestjs/common', '@nestjs/core', '@prisma/client', 'reflect-metadata', 'rxjs']) {
    assert.ok(text(peers[name]) && !release.peerDependenciesMeta[name]?.optional, name)
  }
  assert.equal(peers['@nestjs/common'], peers['@nestjs/core'])
  for (const [name, meta] of Object.entries(release.peerDependenciesMeta)) {
    assert.ok(meta.optional === true && text(peers[name]), name)
  }
  const base = {
    kind: 'nestarc.adoption-card', ...card,
    package: release.name, supportStatus: pkg.supportStatus, release, api,
  }
  if (slug === 'soft-delete') {
    for (const key of ['useWhen', 'avoidWhen', 'hostOwns', 'verification', 'rollback']) assert.ok(strings(card[key]), key)
    for (const key of ['deletedBy', 'toManyReads', 'cascadeRestore', 'tenantAudit']) assert.ok(text(card.conditionalVerification[key]), key)
    assert.match(card.example.sha256, /^[a-f0-9]{64}$/)
    assert.equal(example.sha256, card.example.sha256, 'Review the trash bin example')
    const guide = '/packages/soft-delete/agent-guide'
    return {
      ...base,
      manifest: `https://github.com/nestarc/${pkg.repository}/blob/${api.tag}/package.json`,
      guides: { en: origin + guide, ko: origin + '/ko' + guide },
      install: `npm install --save-exact --strict-peer-deps ${release.name}@${version}`,
      example: { ...card.example, url: example.url },
      unlistedCombinations: 'unknown',
    }
  }
  const { manifest } = card.doctorOnly
  assert.deepEqual(manifest, {
    schemaVersion: 1,
    defaults: { role: 'app_user', dbSettingKey: 'app.current_tenant', tenantColumn: 'tenant_id', tenantA: 'A', tenantB: 'B' },
    tables: [{ table: 'public.orders' }, { table: 'public.invoices' }],
  }, 'Review the tested doctor example before changing it')
  for (const consumer of ['soft-delete', 'inbox']) {
    const name = '@nestarc/' + consumer
    const current = getPackage(consumer).version
    assert.ok(text(release.reversePeers[name]?.[current]), `Review the Tenancy peer of ${name}@${current}`)
    const ranges = Object.entries(release.reversePeers[name])
    assert.ok(ranges.length && ranges.every(([v, range]) => /^\d+\.\d+\.\d+$/.test(v) && text(range)), name)
  }
  assert.equal(softDelete.name, '@nestarc/soft-delete')
  assert.equal(softDelete.version, getPackage('soft-delete').version)
  assert.equal(release.reversePeers[softDelete.name][softDelete.version], softDelete.peerDependencies[release.name],
    'Soft Delete and Tenancy release snapshots disagree')
  assert.deepEqual(Object.keys(card.evidence).sort(), [...evidence].sort())
  for (const url of Object.values(card.evidence)) assert.match(url, /^\/packages\/tenancy\/[a-z0-9#-]+$/)
  assert.deepEqual(Object.keys(card.locales).sort(), ['en', 'ko'])
  for (const copy of Object.values(card.locales)) {
    for (const key of ['title', 'description', 'problem']) assert.ok(text(copy[key]), key)
    for (const key of ['useWhen', 'avoidWhen', 'hostOwns', 'rollback']) assert.ok(strings(copy[key]), key)
    assert.deepEqual(copy.alternatives.map(a => a.id), ['existing', 'custom-rls', 'query-filter', 'doctor-only', 'tenancy'])
    assert.ok(copy.alternatives.every(a => text(a.choice) && text(a.tradeoff)))
    assert.deepEqual(Object.keys(copy.verification).sort(), [...verification, ...conditionalVerification.worker].sort())
    assert.ok(Object.values(copy.verification).every(text))
  }
  assert.ok(card.combinations.length > 0)
  const tested = new Set()
  for (const { nest, prisma, consumer, postgresWorker } of card.combinations) {
    assert.match(nest, /^\d+\.\d+\.\d+$/)
    assert.match(prisma, /^\d+\.\d+\.\d+$/)
    assert.equal(consumer, 'passed')
    assert.ok(['unknown', 'passed'].includes(postgresWorker))
    tested.add([nest, prisma].join('/'))
  }
  assert.equal(tested.size, card.combinations.length)
  return {
    ...base,
    supportPolicy: `https://github.com/nestarc/${pkg.repository}/blob/${api.tag}/SECURITY.md#supported-versions`,
    publishedCli: { interactive: ['init'], nonInteractive: ['check', 'doctor', 'plan', 'render'] },
    doctorOnly: {
      guides: { en: origin + doctorRoute, ko: origin + '/ko' + doctorRoute },
      runtimeChanges: false,
      install: `npm install --save-dev --save-exact --strict-peer-deps ${release.name}@${version}`,
      requiredEnv: ['APP_DATABASE_URL'],
      command: 'DATABASE_URL="${APP_DATABASE_URL:?}" ./node_modules/.bin/tenancy doctor --manifest=doctor.json --active --json',
      prismaCommand: 'DATABASE_URL="${APP_DATABASE_URL:?}" ./node_modules/.bin/tenancy doctor --from-prisma --shared-models=Country --role=app_user --active --tenant-a=A --tenant-b=B --json',
      manifestUrl: `${origin}/adoption/v1/${slug}/${version}-doctor.json`,
      manifest,
      exitCodes: { 0: 'healthy', 1: 'finding-or-inconclusive', 2: 'usage-or-execution-error' },
      requires: ['reviewed-table-inventory', 'application-role', 'compatible-rls-contract', 'two-seeded-tenants-per-table'],
      verifySeparately: ['authorization', 'shared-table-privileges', 'writes', 'worker-retries', 'application-pool-reuse'],
    },
    guides: { en: origin + route, ko: origin + '/ko' + route },
    evidence: evidence.map(scope => ({ scope, url: origin + card.evidence[scope] })),
    verification, conditionalVerification, unlistedCombinations: 'unknown',
  }
}

function guide(card, lang, json) {
  const ko = lang === 'ko'
  const copy = card.locales[lang]
  const t = (en, kr) => ko ? kr : en
  const list = rows => rows.map(line => `- ${line}`).join('\n')
  const link = (label, i) => `[${label}](${card.evidence[i].url.slice(origin.length)})`
  const code = value => '`' + value + '`'
  const { release, forVersion: version } = card
  const peerRanges = Object.entries(release.reversePeers).flatMap(([name, entries]) =>
    Object.entries(entries).map(([v, range]) => `${code(name + '@' + v)} → ${code(range)}`))
  const worker = card.combinations.filter(c => c.postgresWorker === 'passed')
    .map(c => `NestJS ${c.nest} + Prisma ${c.prisma}`).join(', ')
  const alt = copy.alternatives.map(a => `| ${a.choice} | ${a.tradeoff} |`).join('\n')
  const tests = [...card.verification, ...card.conditionalVerification.worker]
    .map(id => `1. ${copy.verification[id]}`).join('\n')
  return [
    '---',
    'title: ' + JSON.stringify(copy.title),
    'description: ' + JSON.stringify(copy.description),
    '---', '',
    '<!-- Generated by npm run adoption:render. Edit data/adoption/tenancy.json. -->', '',
    '# ' + copy.title, '',
    copy.problem, '',
    `[${code(card.package + '@' + version)}](${ko ? '/ko' : ''}/packages/tenancy/) · ${card.supportStatus} · ${card.reviewedOn} · [${t('Decision data', '판단 자료')} (JSON)](${json})`, '',
    `[${t('Compare', '대안 비교')}](#compare) · [${t('Check compatibility', '호환성 확인')}](#compatibility) · [${t('Verify two tenants', '두 고객사로 검증')}](#verify)`, '',
    '## ' + t('Compare multi-tenant NestJS designs', 'NestJS 멀티테넌시 방식 비교') + ' {#compare}', '',
    t('Try each design against the same missing filter, unauthorized write and reused connection.',
      '각 방식에서 고객사 조건을 빠뜨린 조회, 권한 없는 쓰기, DB 연결 재사용을 같은 조건으로 시험하세요.'), '',
    '| ' + t('Choice | When it fits and what it costs', '선택지 | 적합한 상황과 비용') + ' |',
    '| --- | --- |', alt, '',
    `[${t('Run a Prisma RLS check in CI with doctor only', 'CI에서 doctor만 사용해 Prisma RLS 검사하기')}](${new URL(card.doctorOnly.guides[lang]).pathname})`, '',
    '### ' + t('When to evaluate Tenancy', 'Tenancy를 검토할 때'), '', list(copy.useWhen), '',
    '### ' + t('When to skip it', '도입을 건너뛸 때'), '', list(copy.avoidWhen), '',
    '## ' + t('Check versions before installing', '설치 전 버전 확인하기') + ' {#compatibility}', '',
    `Node.js ${code(release.engines.node)} · NestJS common/core ${code(release.peerDependencies['@nestjs/core'])} · Prisma Client ${code(release.peerDependencies['@prisma/client'])}`, '',
    t('Check the lockfile and optional peers in both directions. Use NodeNext for NestJS 12. Keep strict peer checks enabled and compare the Tenancy ranges accepted by each installed package.',
      '잠금 파일에서 선택 의존성까지 양방향으로 확인하세요. NestJS 12에는 NodeNext를 사용하세요. 엄격한 peer 검사를 유지하고 설치한 각 패키지에서 허용하는 Tenancy 버전을 확인하세요.'), '',
    list(peerRanges), '',
    t('Before moving to Tenancy 0.18.0, upgrade any installed [soft-delete to 0.7.7](/packages/soft-delete/installation#upgrade-to-0-7-7) and [Inbox to 0.2.2](/packages/inbox/operations#tenancy-018). Inbox requires NestJS 11 and Prisma 7.',
      'Tenancy 0.18.0으로 전환하기 전에 함께 사용하는 [소프트 삭제 패키지는 0.7.7](/ko/packages/soft-delete/agent-guide#install)로, [Inbox는 0.2.2](/ko/packages/inbox/#tenancy-018)로 올리세요. Inbox에는 NestJS 11과 Prisma 7이 필요합니다.'), '',
    link(t('Peer constraints', '버전 제약'), 0) + ' · ' + link(t('Consumer tests', '설치·컴파일 시험'), 1) + ' · ' + link(t('Worker test', '워커 시험'), 2), '',
    t(`The ${card.combinations.length} consumer combinations simulate transactions. The separate PostgreSQL worker test covers ${worker}. Other database combinations are unverified here.`,
      `설치·컴파일 시험 ${card.combinations.length}개 조합은 트랜잭션을 모의 실행합니다. 별도 PostgreSQL 워커 시험은 ${worker} 조합에서 수행했습니다. 나머지 조합의 DB 동작은 이 자료로 확인할 수 없습니다.`), '',
    '## ' + t('What the application must handle', '앱에서 직접 처리할 일') + ' {#ownership}', '',
    list(copy.hostOwns), '',
    '## ' + t('Verify two tenants in a disposable environment', '일회성 DB에서 두 고객사의 테넌트 격리 검증') + ' {#verify}', '',
    t('Use the CLI installed in the trial app. Review every grant and policy before applying SQL. The static check compares files. The active probe checks live visibility. Test writes through the app separately.',
      '시험용 앱에 설치한 CLI를 사용하세요. SQL을 적용하기 전에 모든 권한과 정책을 검토하세요. 정적 검사는 파일을 대조하고 활성 검사는 DB에 보이는 행을 확인합니다. 쓰기는 앱에서 따로 시험하세요.'), '',
    tests, '',
    link(t('Application setup', '앱 설정(영문)'), 3) + ' · ' + link(t('CLI options and exit codes', 'CLI 옵션과 종료 코드(영문)'), 4), '',
    '## ' + t('Recover after a failed trial', '시험 실패 시 복구하기') + ' {#rollback}', '', list(copy.rollback), '',
  ].join('\n')
}

export function render(input) {
  const card = buildCard(input)
  const json = `/adoption/v1/${card.slug}/${card.forVersion}.json`
  const decision = ['public' + json, JSON.stringify(card, null, 2) + '\n']
  if (card.slug === 'soft-delete') return new Map([decision])
  return new Map([
    decision,
    ['public' + new URL(card.doctorOnly.manifestUrl).pathname, JSON.stringify(card.doctorOnly.manifest, null, 2) + '\n'],
    [doctorRoute.slice(1) + '.md', doctorGuide(card, 'en', json)],
    ['ko' + doctorRoute + '.md', doctorGuide(card, 'ko', json)],
    [route.slice(1) + '.md', guide(card, 'en', json)],
    ['ko' + route + '.md', guide(card, 'ko', json)],
  ])
}

export async function generate(check = false, directory = root) {
  const outputs = [...render(await inputs()), ...render(await inputs('soft-delete'))]
  for (const [name, contents] of outputs) {
    const file = path.join(directory, name)
    if (check) {
      const current = await readFile(file, 'utf8')
      if (current !== contents) throw new Error(`Stale ${name}. Run npm run adoption:render`)
    } else {
      await mkdir(path.dirname(file), { recursive: true })
      await writeFile(file, contents)
    }
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const flags = process.argv.slice(2)
  if (flags.length > 1 || (flags.length && flags[0] !== '--check')) throw new Error('Use --check or no flags.')
  await generate(flags.length === 1)
}
