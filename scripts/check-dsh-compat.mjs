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
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const packagesDir = join(root, 'packages')
const args = process.argv.slice(2)
const fix = args.includes('--fix')
const unknownArgs = args.filter(argument => argument !== '--fix')
if (unknownArgs.length > 0) {
  console.error(`unknown argument(s): ${unknownArgs.join(' ')}`)
  process.exit(2)
}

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

/** Recursive leaf keys, so an untranslated nested key is caught. */
function leafKeys(value, prefix = '') {
  const keys = []
  for (const [key, child] of Object.entries(value)) {
    const path = prefix === '' ? key : `${prefix}.${key}`
    if (child !== null && typeof child === 'object' && !Array.isArray(child)) {
      keys.push(...leafKeys(child, path))
    } else {
      keys.push(path)
    }
  }
  return keys
}

/** Parse one locale file and return its object, or an Error. */
function localeData(dir, file) {
  const path = join(dir, 'locale', file)
  if (!existsSync(path)) return new Error(`${file} is missing`)
  try {
    const value = JSON.parse(readFileSync(path, 'utf8'))
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return new Error(`${file} is not an object`)
    }
    return value
  } catch (error) {
    return error
  }
}

function checkPackage(name) {
  const dir = join(packagesDir, name)
  const manifestPath = join(dir, 'package.json')
  let raw
  try {
    raw = readFileSync(manifestPath, 'utf8')
  } catch (error) {
    return { name, results: [result('fatal', `package.json cannot be read: ${error.message}`)] }
  }
  let manifest
  try {
    manifest = JSON.parse(raw)
  } catch (error) {
    return { name, results: [result('fatal', `package.json is not valid JSON: ${error.message}`)] }
  }
  if (manifest === null || typeof manifest !== 'object' || Array.isArray(manifest)) {
    return { name, results: [result('fatal', 'package.json must contain an object')] }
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

  // DSH peer ranges also become a version gate when engines.dsh is absent.
  const dshPeers = Object.keys(manifest.peerDependencies ?? {})
    .filter(key => key === '@deepseek-ai/dsh' || key.startsWith('@deepseek-ai/dsh-'))
  if (dshPeers.length > 0) {
    results.push(result('fatal', `DSH peerDependencies act as a version gate: ${dshPeers.join(', ')}`))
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

  // 3b. Bundle/client/export targets must exist; release installs copy the
  // declared `files`, so a missing target fails only after installation.
  if (typeof manifest.dsh?.bundle?.patch !== 'string' || !existsSync(join(dir, manifest.dsh.bundle.patch))) {
    results.push(result('fatal', 'dsh.bundle.patch is missing or points to a missing file'))
  }
  if (manifest.dsh?.client?.platform !== 'web') {
    results.push(result('fatal', 'dsh.client.platform must be "web"'))
  }
  if (!Array.isArray(manifest.dsh?.client?.inject) || manifest.dsh.client.inject.some(item => typeof item !== 'string')) {
    results.push(result('fatal', 'dsh.client.inject must be an array of package names'))
  }
  for (const [key, target] of Object.entries(manifest.exports ?? {})) {
    const value = typeof target === 'string' ? target : target?.default
    if (typeof value !== 'string') {
      results.push(result('fatal', `exports["${key}"] has no string target`))
      continue
    }
    if (value.includes('*')) {
      if (!existsSync(join(dir, value.slice(0, value.indexOf('*'))))) {
        results.push(result('fatal', `exports["${key}"] directory does not exist`))
      }
    } else if (!existsSync(join(dir, value))) {
      results.push(result('fatal', `exports["${key}"] points to a missing file`))
    }
  }
  for (const entry of files) {
    if (entry.includes('*')) {
      if (!existsSync(join(dir, entry.slice(0, entry.indexOf('*'))))) {
        results.push(result('fatal', `files entry "${entry}" has no directory`))
      }
    } else if (!existsSync(join(dir, entry))) {
      results.push(result('fatal', `files entry "${entry}" is missing on disk`))
    }
  }

  // 4. Locale parity and metadata, both required by the plugin detail page.
  const zhData = localeData(dir, 'zh.json')
  const enData = localeData(dir, 'en.json')
  const zh = zhData instanceof Error ? zhData : new Set(leafKeys(zhData))
  const en = enData instanceof Error ? enData : new Set(leafKeys(enData))
  if (zh instanceof Error || en instanceof Error) {
    results.push(result('fatal', 'locale JSON is invalid'))
  } else {
    const missingEn = [...zh].filter(key => !en.has(key))
    const missingZh = [...en].filter(key => !zh.has(key))
    if (missingEn.length > 0) results.push(result('fatal', `locale/en.json is missing keys: ${missingEn.join(', ')}`))
    if (missingZh.length > 0) results.push(result('fatal', `locale/zh.json is missing keys: ${missingZh.join(', ')}`))
    for (const [file, data] of [['zh.json', zhData], ['en.json', enData]]) {
      if (typeof data.meta?.title !== 'string' || data.meta.title.trim() === ''
        || typeof data.meta?.description !== 'string' || data.meta.description.trim() === '') {
        results.push(result('fatal', `locale/${file} needs non-empty meta.title and meta.description`))
      }
    }
  }

  return { name, version: manifest.version, results }
}

if (!existsSync(packagesDir)) {
  console.error(`packages directory not found: ${packagesDir}`)
  process.exit(2)
}

const packages = readdirSync(packagesDir, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && !entry.name.startsWith('.'))
  .map(entry => entry.name)
  .sort()

if (packages.length === 0) {
  console.error('no plugin packages found')
  process.exit(2)
}

console.log('DSH plugin compatibility check')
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
