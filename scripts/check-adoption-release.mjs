// Optional release-time network check. The catalog build and the CLI planner
// use pinned metadata and never depend on registry availability.
import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { fetchLatestVersion } from './check-catalog-releases.mjs'
import { buildCard, inputs } from './render-adoption.mjs'

async function metadata(name, version, fetchImpl) {
  const url = 'https://registry.npmjs.org/' + encodeURIComponent(name) + '/' + encodeURIComponent(version)
  const response = await fetchImpl(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw new Error(`npm metadata ${name}@${version} returned ${response.status}`)
  const pkg = await response.json()
  assert.equal(pkg.name, name)
  assert.equal(pkg.version, version)
  return pkg
}

export async function verifyRelease(source, fetchImpl = globalThis.fetch) {
  const { release } = buildCard(source)
  const { name, version } = release
  const [latest, pkg] = await Promise.all([
    fetchLatestVersion(name, { fetchImpl }), metadata(name, version, fetchImpl),
  ])
  assert.equal(latest, version, 'Review the newer release before updating the decision guide')
  assert.ok(!pkg.deprecated, 'Review deprecated release')
  assert.equal(pkg.dist.integrity, release.integrity, 'npm tarball integrity changed')
  for (const key of ['gitHead', 'engines', 'peerDependencies', 'peerDependenciesMeta']) {
    assert.deepEqual(pkg[key], release[key], 'Review npm ' + key)
  }
  for (const [consumer, versions] of Object.entries(release.reversePeers ?? {})) {
    for (const [v, range] of Object.entries(versions)) {
      const reverse = await metadata(consumer, v, fetchImpl)
      assert.equal(reverse.peerDependencies?.[name], range, 'Review ' + consumer + '@' + v)
    }
  }
  return { name, version, gitHead: pkg.gitHead, integrity: pkg.dist.integrity, reversePeers: release.reversePeers }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const releases = await Promise.all(['tenancy', 'soft-delete'].map(async slug => verifyRelease(await inputs(slug))))
  console.log(JSON.stringify(releases, null, 2))
}
