import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  EXTENSION_SLUG,
  HOST_ACTIONS,
  createAutoReviewSwitch,
} from '../lib/auto-review-switch.js'
import { apply as applyHostPlugin } from '../index.js'

const BASE_OPTIONS = [
  { value: 'workspace-write', name: '工作区读写' },
  { value: 'danger-full-access', name: '完全权限' },
  { value: 'auto', name: '自动审查' },
]

function makeSession(id, extra = {}) {
  return {
    id,
    seq: extra.seq ?? 10,
    surface: { nodes: extra.empty ? [] : [0] },
    header: {
      cwd: extra.cwd ?? 'F:\\work\\sample',
      createdAt: 1700000000000,
      ...(extra.parentSession ? { parentSession: extra.parentSession } : {}),
      ...(extra.delegationDepth ? { delegationDepth: extra.delegationDepth } : {}),
    },
  }
}

function makeHost({
  initial = { s1: 'workspace-write' },
  titles = {},
  autoAvailable = true,
  sessions,
  defaultPreset = 'workspace-write',
} = {}) {
  const live = new Map()
  const states = new Map()
  if (sessions) {
    for (const session of sessions) live.set(session.id, session)
    for (const [id, preset] of Object.entries(initial)) states.set(id, preset)
  } else {
    for (const [id, preset] of Object.entries(initial)) {
      live.set(id, makeSession(id))
      states.set(id, preset)
    }
  }
  const sets = []
  let auto = autoAvailable
  const permissionPresets = {
    current(session) { return states.get(session.id) },
    set(session, name) {
      sets.push([session.id, name])
      states.set(session.id, name)
    },
    catalog() {
      const options = auto ? BASE_OPTIONS : BASE_OPTIONS.filter(option => option.value !== 'auto')
      return {
        options,
        defaultOptions: options.filter(option => option.value !== 'auto'),
        defaultPreset,
      }
    },
  }
  const sessionService = {
    get(id) { return live.get(id) },
    list() { return [...live.values()] },
  }
  const api = createAutoReviewSwitch({
    permissionPresets,
    sessions: sessionService,
    getSessionTitle: session => titles[session.id] ?? null,
  })
  return {
    api,
    sets,
    states,
    live,
    setAutoAvailable(value) { auto = value },
  }
}

test('slug and host action names fit the mobile bridge contract', () => {
  assert.equal(EXTENSION_SLUG, 'xiehaifeng717-ui.dsh-mobile-auto-review.auto-review')
  assert.match(EXTENSION_SLUG, /^[A-Za-z0-9._-]{1,64}$/)
  assert.ok(EXTENSION_SLUG.length <= 64)
  assert.deepEqual([...HOST_ACTIONS], ['listSessions', 'setAutoReview'])
})

test('listSessions returns the focused live conversation and excludes child sessions', () => {
  const child = makeSession('child', { parentSession: 's1' })
  const deep = makeSession('deep', { delegationDepth: 2 })
  const host = makeHost({
    initial: { s1: 'workspace-write', s2: 'auto', child: 'auto', deep: 'auto' },
    titles: { s1: '写周报', s2: '修 bug' },
    sessions: [makeSession('s1'), makeSession('s2'), child, deep],
  })
  const result = host.api.listSessions({ sessionId: 's1' })
  assert.equal(result.ok, true)
  assert.equal(result.autoReviewAvailable, true)
  assert.equal(result.focused.id, 's1')
  assert.equal(result.focused.title, '写周报')
  assert.equal(result.focused.current, 'workspace-write')
  assert.equal(result.focused.currentName, '工作区读写')
  assert.equal(result.focused.isAuto, false)
  assert.deepEqual(result.sessions.map(session => session.id), ['s2', 's1'])
  assert.equal(result.total, 2)
  assert.equal(result.truncated, false)
})

test('enabling Auto affects one conversation and disabling restores its previous preset', () => {
  const host = makeHost({ initial: { s1: 'danger-full-access', s2: 'workspace-write' } })
  const enabled = host.api.setAutoReview({ sessionId: 's1', enabled: true })
  assert.equal(enabled.ok, true)
  assert.equal(enabled.changed, true)
  assert.equal(enabled.session.isAuto, true)
  assert.equal(enabled.session.current, 'auto')
  assert.equal(host.states.get('s1'), 'auto')
  assert.equal(host.states.get('s2'), 'workspace-write')
  assert.deepEqual(host.sets, [['s1', 'auto']])

  const again = host.api.setAutoReview({ sessionId: 's1', enabled: true })
  assert.equal(again.ok, true)
  assert.equal(again.changed, false)
  assert.equal(host.sets.length, 1)

  const disabled = host.api.setAutoReview({ sessionId: 's1', enabled: false })
  assert.equal(disabled.ok, true)
  assert.equal(disabled.changed, true)
  assert.equal(disabled.session.current, 'danger-full-access')
  assert.equal(host.states.get('s1'), 'danger-full-access')
})

test('turning Auto off after a plugin reload falls back to the configured default', () => {
  const first = makeHost({ initial: { s1: 'workspace-write' } })
  first.api.setAutoReview({ sessionId: 's1', enabled: true })
  assert.equal(first.states.get('s1'), 'auto')

  const second = makeHost({ initial: { s1: 'auto' }, defaultPreset: 'workspace-write' })
  const result = second.api.setAutoReview({ sessionId: 's1', enabled: false })
  assert.equal(result.ok, true)
  assert.equal(result.session.current, 'workspace-write')
  assert.equal(second.states.get('s1'), 'workspace-write')
})

test('missing sessions and bad parameters return actionable errors without changing state', () => {
  const host = makeHost({ initial: { s1: 'workspace-write' } })
  const missing = host.api.listSessions({ sessionId: 'gone' })
  assert.equal(missing.ok, true)
  assert.equal(missing.focused, null)
  assert.equal(missing.requestedId, 'gone')

  assert.deepEqual(
    host.api.setAutoReview({ sessionId: 'gone', enabled: true }),
    {
      ok: false,
      code: 'session-not-live',
      message: '这条对话目前在电脑上没有打开，没法切换。请先在手机上打开它再试。',
    },
  )
  assert.equal(host.api.setAutoReview({ sessionId: 's1' }).code, 'bad-request')
  assert.equal(host.api.setAutoReview({ sessionId: 's1', enabled: 'yes' }).code, 'bad-request')
  assert.equal(host.api.setAutoReview({ enabled: true }).code, 'bad-request')
  assert.equal(host.sets.length, 0)
})

test('without a live Auto integration the list says so and enabling is refused', () => {
  const host = makeHost({ initial: { s1: 'workspace-write' }, autoAvailable: false })
  const listed = host.api.listSessions()
  assert.equal(listed.ok, true)
  assert.equal(listed.autoReviewAvailable, false)
  assert.equal(listed.options.some(option => option.value === 'auto'), false)

  const enabled = host.api.setAutoReview({ sessionId: 's1', enabled: true })
  assert.equal(enabled.ok, false)
  assert.equal(enabled.code, 'auto-review-unavailable')
  assert.equal(host.states.get('s1'), 'workspace-write')
  assert.equal(host.sets.length, 0)
})

test('empty conversations are hidden from the list but can still be switched when focused', () => {
  const empty = makeSession('empty', { empty: true })
  const host = makeHost({
    initial: { s1: 'workspace-write', empty: 'workspace-write' },
    sessions: [makeSession('s1'), empty],
    titles: { s1: '有内容的对话' },
  })

  const listed = host.api.listSessions()
  assert.equal(listed.ok, true)
  assert.deepEqual(listed.sessions.map(session => session.id), ['s1'])
  assert.equal(listed.total, 1)
  assert.equal(listed.truncated, false)

  const focused = host.api.listSessions({ sessionId: 'empty' })
  assert.equal(focused.focused.id, 'empty')
  assert.equal(focused.focused.title, null)
  assert.deepEqual(focused.sessions.map(session => session.id), ['s1'])
})

test('manifest declarations, icons, and inline page script are structurally valid', () => {
  const root = new URL('../', import.meta.url)
  const pkg = JSON.parse(fs.readFileSync(fileURLToPath(new URL('package.json', root)), 'utf8'))
  assert.equal(pkg.dshMobileExtensions, 'extensions')
  assert.deepEqual(
    pkg.dshMobileHostActions.map(item => item.action),
    [...HOST_ACTIONS],
  )

  const extDir = new URL('extensions/auto-review/', root)
  const manifest = JSON.parse(fs.readFileSync(fileURLToPath(new URL('manifest.json', extDir)), 'utf8'))
  assert.equal(manifest.apiVersion, '1')
  assert.equal(manifest.entry.icon, true)
  assert.ok(fs.statSync(fileURLToPath(new URL('index.html', extDir))).size > 0)
  assert.ok(fs.statSync(fileURLToPath(new URL('icon.png', extDir))).size > 0)

  const html = fs.readFileSync(fileURLToPath(new URL('index.html', extDir)), 'utf8')
  const script = html.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(script, 'index.html should contain one inline script')
  new vm.Script(script[1], { filename: 'auto-review/index.html' })
})

test('host actions attach once the mobile bridge arrives after a cold start', async () => {
  const registrations = new Set()
  const bridge = {
    register(_slug, action) { registrations.add(action); return true },
    unregister(_slug, action) { registrations.delete(action) },
    actions() { return [...registrations] },
  }

  const cleanups = []
  let bridgePublished = false
  const ctx = {
    permissionPresets: {
      current: () => 'workspace-write',
      set() {},
      catalog: () => ({
        options: [
          { value: 'workspace-write', name: '工作区读写' },
          { value: 'auto', name: '自动审查' },
        ],
        defaultPreset: 'workspace-write',
      }),
    },
    sessions: { get: () => undefined, list: () => [] },
    logger: { info() {}, warn() {} },
    get(name) {
      if (name === 'dshMobileHostActions') return bridgePublished ? bridge : undefined
      return undefined
    },
    effect(callback) {
      cleanups.push(callback())
      return () => {}
    },
  }

  const previousProfileDir = process.env.DSH_PROFILE_DIR
  process.env.DSH_PROFILE_DIR = ''
  try {
    applyHostPlugin(ctx)
    assert.equal(registrations.size, 0, 'bridge is not ready during the first tick')
    bridgePublished = true
    await new Promise(resolve => setTimeout(resolve, 1700))
    assert.deepEqual([...registrations].sort(), [...HOST_ACTIONS].sort())
  } finally {
    bridgePublished = false
    for (const cleanup of cleanups) if (typeof cleanup === 'function') cleanup()
    if (previousProfileDir === undefined) delete process.env.DSH_PROFILE_DIR
    else process.env.DSH_PROFILE_DIR = previousProfileDir
  }
})
