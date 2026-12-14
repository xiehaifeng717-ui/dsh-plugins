#!/usr/bin/env node
/**
 * Guard the "every plugin keeps loading after a DSH upgrade" policy.
 *
 * A version range can never cover a future DSH prerelease: semver refuses
 * `0.4.0-rc.1` for `>=0.3.0-rc.1`, and `^0.3.0-rc.1` already refuses
 * `0.3.1-rc.1`. DSH therefore lets a plugin without `engines.dsh` (and without
 * DSH peer dependencies) load on any version. This script keeps the repository
 * on that policy: it rejects any manifest that would make the next DSH release
 * silently disable the plugin, and checks the identity/locale/`files` basics
 * that make a plugin load at all.
 *
 * Usage:
 *   node scripts/check-dsh-compat.mjs
 *   node scripts/check-dsh-compat.mjs --fix      # delete offending engines.dsh
 *   node scripts/check-dsh-compat.mjs --dsh=0.3.0-rc.1
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const packagesDir = join(root, 'packages')
const args = process.argv.slice(2)
const fix = args.includes('--fix')
const dshArg = args.find(argument => argument.startsWith('--dsh='))?.slice('--dsh='.length)

/** One check result. `fatal` marks a condition that blocks loading. */
function result(severity, message) {
  return { severity, message }
}

/** Read the package names the manifest, patch row, and client entry declare. */
function identities(dir, manifest) {
  const patchPath = join(dir, 'cordis.patch.yml')
  const clientPath = join(dir, 'client.js')
  const patchName = existsSync(patchPath)
    ? /name:\s*['"]([^'"]+)['"]/.exec(readFileSync(patchPath, 'utf8'))?.[1]
    : undefined
  const clientId = existsSync(clientPath)
    ? /__ModuleLoader__\.load\(\s*\{[\s\S]*?id:\s*['"]([^'"]+)['"]/.exec(readFileSync(clientPath, 'utf8'))?.[1]
    : undefined
  return { manifest: manifest.name, patchName, clientId }
}

/** Top-level locale keys, so an untranslated key is caught. */
function localeKeys(dir, file) {
  const path = join(dir, 'locale', file)
  if (!existsSync(path)) return undefined
  try {
    return new Set(Object.keys(JSON.parse(readFileSync(path, 'utf8'))))
  } catch (error) {
    return error
  }
}

function checkPackage(name) {
  const dir = join(packagesDir, name)
  const manifestPath = join(dir, 'package.json')
  const raw = readFileSync(manifestPath, 'utf8')
  let manifest
  try {
    manifest = JSON.parse(raw)
  } catch (error) {
    return { name, results: [result('fatal', `package.json is not valid JSON: ${error.message}`)] }
  }

  const results = []

  // 1. The version gate. Any declaration is a future blocker; the only way to
  // accept an unknown future prerelease is to declare nothing.
  const engines = manifest.engines?.dsh
  if (engines !== undefined) {
    if (fix) {
      const next = { ...manifest }
      const remaining = { ...next.engines }
      delete remaining.dsh
      if (Object.keys(remaining).length === 0) delete next.engines
      else next.engines = remaining
      writeFileSync(manifestPath, `${JSON.stringify(next, null, 2)}\n`)
      results.push(result('warn', `removed engines.dsh "${engines}" (was a future blocker)`))
      manifest = next
    } else {
      results.push(result('fatal', `engines.dsh "${engines}" blocks the next DSH prerelease; remove it (see AGENTS.md 4.7)`))
    }
  }

  // 2. Identity: three places must agree or the plugin loads but never renders.
  const ids = identities(dir, manifest)
  for (const [where, value] of Object.entries(ids)) {
    if (value !== manifest.name) {
      results.push(result('fatal', `${where} is "${value ?? '(missing)'}" but package.json name is "${manifest.name}"`))
    }
  }

  // 3. Manifest basics that local `link:` installs hide but release installs need.
  if (manifest.private !== true) results.push(result('warn', 'private is not true'))
  if (manifest.type !== 'module') results.push(result('warn', 'type is not module'))
  for (const key of ['./client', './icon']) {
    if (manifest.exports?.[key] === undefined) results.push(result('fatal', `exports is missing "${key}"`))
  }
  if (manifest.exports?.['./locale/*.json'] === undefined) {
    results.push(result('fatal', 'exports is missing "./locale/*.json"'))
  }
  const files = new Set(manifest.files ?? [])
  for (const entry of ['index.js', 'client.js', 'cordis.patch.yml', 'README.md', 'icon.svg']) {
    if (!files.has(entry)) results.push(result('fatal', `files is missing "${entry}"`))
  }
  if (![...files].some(entry => entry.startsWith('locale/'))) {
    results.push(result('fatal', 'files is missing "locale/*.json"'))
  }
  if (!existsSync(join(dir, 'README.md'))) results.push(result('warn', 'README.md is missing on disk'))

  // 4. Locale parity and metadata, both required by the plugin detail page.
  const zh = localeKeys(dir, 'zh.json')
  const en = localeKeys(dir, 'en.json')
  if (zh instanceof Error || en instanceof Error) {
    results.push(result('fatal', 'locale JSON is invalid'))
  } else if (zh !== undefined && en !== undefined) {
    const missingEn = [...zh].filter(key => !en.has(key))
    const missingZh = [...en].filter(key => !zh.has(key))
    if (missingEn.length > 0) results.push(result('fatal', `locale/en.json is missing keys: ${missingEn.join(', ')}`))
    if (missingZh.length > 0) results.push(result('fatal', `locale/zh.json is missing keys: ${missingZh.join(', ')}`))
  }

  return { name, version: manifest.version, results }
}

if (!existsSync(packagesDir)) {
  console.error(`packages directory not found: ${packagesDir}`)
  process.exit(2)
}

const packages = readdirSync(packagesDir, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && existsSync(join(packagesDir, entry.name, 'package.json')))
  .map(entry => entry.name)
  .sort()

if (packages.length === 0) {
  console.error('no plugin packages found')
  process.exit(2)
}

console.log(`DSH plugin compatibility check${dshArg ? ` (target DSH ${dshArg})` : ''}`)
console.log(`policy: no engines.dsh — a plugin without one loads on any DSH version`)
console.log('')

let fatal = 0
let warnings = 0
for (const name of packages) {
  const { version, results } = checkPackage(name)
  const bad = results.filter(entry => entry.severity === 'fatal')
  const warn = results.filter(entry => entry.severity === 'warn')
  fatal += bad.length
  warnings += warn.length
  const status = bad.length > 0 ? 'FAIL' : warn.length > 0 ? 'WARN' : 'OK'
  console.log(`${status}  ${name}${version ? `@${version}` : ''}`)
  for (const entry of results) {
    console.log(`      [${entry.severity}] ${entry.message}`)
  }
}

console.log('')
if (fatal > 0) {
  console.log(`FAILED: ${fatal} fatal problem(s), ${warnings} warning(s)`)
  process.exit(1)
}
console.log(`PASS: ${packages.length} plugin(s), ${warnings} warning(s)`)
