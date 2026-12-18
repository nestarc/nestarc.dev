import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

function exportedSubpaths(exportsField) {
  if (!exportsField || typeof exportsField !== 'object' || Array.isArray(exportsField)) {
    return ['.']
  }

  const keys = Object.keys(exportsField)
  const subpaths = keys.filter((key) => key === '.' || key.startsWith('./'))
  return subpaths.length > 0 ? subpaths : ['.']
}

function targetStrings(value) {
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(targetStrings)
  if (!value || typeof value !== 'object') return []
  return Object.values(value).flatMap(targetStrings)
}

function exportTarget(exportsField, subpath) {
  if (subpath !== '.') return exportsField?.[subpath]

  if (
    typeof exportsField === 'string' ||
    Array.isArray(exportsField) ||
    !exportsField ||
    typeof exportsField !== 'object'
  ) {
    return exportsField
  }

  const hasSubpathKeys = Object.keys(exportsField)
    .some((key) => key === '.' || key.startsWith('./'))
  return hasSubpathKeys ? exportsField['.'] : exportsField
}

function sourceCandidates(subpath, exportTarget) {
  const candidates = []
  for (const target of targetStrings(exportTarget)) {
    const match = /^\.\/dist\/(.+?)(?:\.d)?\.(?:[cm]?js|ts)$/.exec(target)
    if (match) candidates.push(`src/${match[1]}.ts`)
  }

  if (subpath === '.') {
    candidates.push('src/index.ts')
  } else {
    const relative = subpath.slice(2)
    candidates.push(`src/${relative}.ts`, `src/${relative}/index.ts`)
  }
  return [...new Set(candidates)]
}

export function listPackageEntryPoints(packageDir) {
  const packagePath = path.join(packageDir, 'package.json')
  const packageJson = JSON.parse(readFileSync(packagePath, 'utf8'))
  const subpaths = exportedSubpaths(packageJson.exports)
  const entryPoints = []

  for (const subpath of subpaths) {
    if (subpath === './package.json') continue
    if (subpath === './sql/*.sql' && packageJson.exports[subpath] === subpath &&
        readdirSync(path.join(packageDir, 'sql'), { withFileTypes: true })
          .some(file => file.isFile() && file.name.endsWith('.sql'))) continue
    if (subpath.includes('*')) {
      throw new Error(`Wildcard package export is not supported: ${subpath}`)
    }

    // Packages also export SQL migrations and copyable Prisma setup assets.
    // These are installed files, not TypeDoc API modules. Keep unknown or
    // missing exports fail-closed instead of silently losing API coverage.
    const targets = targetStrings(exportTarget(packageJson.exports, subpath))
    if (targets.length > 0 && targets.every((target) =>
      /^\.\/(?:(?:src\/)?sql\/[^/]+\.sql|prisma\/[^/]+\.(?:prisma|example\.ts))$/.test(target)
      && existsSync(path.join(packageDir, target)))) {
      continue
    }

    const entryPoint = sourceCandidates(
      subpath,
      exportTarget(packageJson.exports, subpath),
    )
      .find((candidate) => existsSync(path.join(packageDir, candidate)))
    if (!entryPoint) {
      throw new Error(`Public export ${subpath} has no matching TypeScript source entry point`)
    }
    entryPoints.push(entryPoint)
  }

  return [...new Set(entryPoints)]
}

const scriptPath = fileURLToPath(import.meta.url)
if (process.argv[1] && path.resolve(process.argv[1]) === scriptPath) {
  try {
    const packageDir = path.resolve(process.argv[2] ?? '')
    process.stdout.write(`${listPackageEntryPoints(packageDir).join('\n')}\n`)
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}
