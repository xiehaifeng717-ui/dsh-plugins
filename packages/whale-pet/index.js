/**
 * Host half of whale-pet 0.7.0.
 *
 * Starts the Windows desktop-pet helper and exposes a small same-origin
 * settings API so the DSH-native settings section can share state with it.
 * The helper still owns the window geometry; both sides only exchange the
 * tiny window-state JSON file.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createDshBridge } from './dsh-bridge.js'

const POWERSHELL = join(
  process.env.SystemRoot ?? 'C:\\Windows',
  'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe',
)
const WINDOW_SCRIPT = fileURLToPath(new URL('./runtime/whale-pet-window.ps1', import.meta.url))
const FRONT_IMAGE = fileURLToPath(new URL('./assets/character/sprites/正面.png', import.meta.url))
const DATA_DIR = join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), 'whale-pet')
const STATE_PATH = join(DATA_DIR, 'window-state.json')
const STATUS_PATH = join(DATA_DIR, 'status.json')
const FOCUS_REQUEST_PATH = join(DATA_DIR, 'focus-request.json')
const ROUTE_PREFIX = '/whale-pet'
const SETTINGS_ROUTE = '/settings'
const COMMANDS_ROUTE = '/commands'
const STATE_VERSION = 6
const SCALE_VALUES = [0.75, 1, 1.4]
const DSH_TOGGLE_FIELDS = ['dshStatusEnabled', 'dshNotifyEnabled', 'dshSoundEnabled', 'autoHideFullscreen']
const OTHER_BOOL_FIELDS = ['walkEnabled', 'quietHoursEnabled', 'pomodoroEnabled', 'waterEnabled', 'hourlyEnabled']
const INT_SETTING_FIELDS = {
  pomodoroFocusMinutes: [1, 180],
  pomodoroBreakMinutes: [1, 60],
  waterIntervalMinutes: [5, 240],
}
const TIME_SETTING_FIELDS = ['quietStart', 'quietEnd']
const EXTRA_SETTING_FIELDS = [...OTHER_BOOL_FIELDS, ...Object.keys(INT_SETTING_FIELDS), ...TIME_SETTING_FIELDS, 'birthday']
const SUPPORTED_SETTING_FIELDS = ['locked', 'idleEnabled', 'scale', 'turnOnDrag', 'chatterEnabled', 'trayEnabled', ...DSH_TOGGLE_FIELDS, ...EXTRA_SETTING_FIELDS, 'resetPosition']
const CLOCK_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const BIRTHDAY_PATTERN = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

function validInteger(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max
}

function validBirthday(value) {
  if (value === '') return true
  if (typeof value !== 'string' || !BIRTHDAY_PATTERN.test(value)) return false
  const [month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(2024, month - 1, day))
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

function readRawState() {
  try {
    const value = JSON.parse(readFileSync(STATE_PATH, 'utf8'))
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return {}
    return value
  } catch {
    return {}
  }
}

function normalizedState(raw = readRawState()) {
  const out = {
    version: STATE_VERSION,
    locked: raw.locked === true,
    idleEnabled: raw.idleEnabled !== false,
    scale: SCALE_VALUES.includes(raw.scale) ? raw.scale : 1,
    turnOnDrag: raw.turnOnDrag !== false,
    chatterEnabled: raw.chatterEnabled !== false,
    trayEnabled: raw.trayEnabled !== false,
    dshStatusEnabled: raw.dshStatusEnabled !== false,
    dshNotifyEnabled: raw.dshNotifyEnabled !== false,
    dshSoundEnabled: raw.dshSoundEnabled !== false,
    autoHideFullscreen: raw.autoHideFullscreen !== false,
    walkEnabled: raw.walkEnabled !== false,
    quietHoursEnabled: raw.quietHoursEnabled === true,
    quietStart: typeof raw.quietStart === 'string' && CLOCK_PATTERN.test(raw.quietStart) ? raw.quietStart : '22:00',
    quietEnd: typeof raw.quietEnd === 'string' && CLOCK_PATTERN.test(raw.quietEnd) ? raw.quietEnd : '08:00',
    pomodoroEnabled: raw.pomodoroEnabled === true,
    pomodoroFocusMinutes: validInteger(raw.pomodoroFocusMinutes, 1, 180) ? raw.pomodoroFocusMinutes : 25,
    pomodoroBreakMinutes: validInteger(raw.pomodoroBreakMinutes, 1, 60) ? raw.pomodoroBreakMinutes : 5,
    waterEnabled: raw.waterEnabled === true,
    waterIntervalMinutes: validInteger(raw.waterIntervalMinutes, 5, 240) ? raw.waterIntervalMinutes : 45,
    hourlyEnabled: raw.hourlyEnabled === true,
    birthday: validBirthday(raw.birthday) ? raw.birthday : '',
  }
  if (Number.isFinite(raw.left)) out.left = raw.left
  if (Number.isFinite(raw.top)) out.top = raw.top
  return out
}

function writeRawState(raw) {
  mkdirSync(dirname(STATE_PATH), { recursive: true })
  const text = JSON.stringify(raw)
  const tmp = `${STATE_PATH}.${process.pid}.tmp`
  writeFileSync(tmp, text, 'utf8')
  try {
    renameSync(tmp, STATE_PATH)
  } catch {
    // Windows can transiently refuse a rename while the helper reads the
    // file. The payload is tiny; a direct write is an acceptable fallback.
    writeFileSync(STATE_PATH, text, 'utf8')
    try { unlinkSync(tmp) } catch { /* already gone */ }
  }
}

function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(payload))
}

async function readJsonBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 16384) {
      const error = new Error('request body is too large')
      error.statusCode = 413
      throw error
    }
    chunks.push(chunk)
  }
  if (size === 0) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    const error = new Error('invalid JSON body')
    error.statusCode = 400
    throw error
  }
}

function badRequest(message) {
  const error = new Error(message)
  error.statusCode = 400
  return error
}

export function apply(ctx) {
  // The desktop window helper is a Windows PowerShell/WPF script.
  if (process.platform !== 'win32') return
  let bridge = null

  ctx.effect(() => {
    bridge = createDshBridge(ctx, {
      statusPath: STATUS_PATH,
      focusRequestPath: FOCUS_REQUEST_PATH,
    })
    return () => {
      const current = bridge
      bridge = null
      try { current?.dispose() } catch { /* already disposed */ }
    }
  }, 'whale-pet: DSH status bridge')

  ctx.effect(() => {
    if (!existsSync(POWERSHELL) || !existsSync(WINDOW_SCRIPT) || !existsSync(FRONT_IMAGE)) {
      return () => {}
    }

    const child = spawn(POWERSHELL, [
      '-NoProfile',
      '-NonInteractive',
      '-STA',
      '-WindowStyle', 'Hidden',
      '-ExecutionPolicy', 'Bypass',
      '-File', WINDOW_SCRIPT,
      '-ImagePath', FRONT_IMAGE,
      '-StatePath', STATE_PATH,
      '-StatusPath', STATUS_PATH,
      '-ParentPid', String(process.pid),
    ], { stdio: 'ignore', windowsHide: true })

    // A spawn failure is reported by the child's "error" event. Consume it so
    // it cannot take down the DSH Host; the next enable retries the launch.
    child.on('error', () => {})

    return () => {
      if (child.exitCode === null && child.signalCode === null) {
        child.kill()
      }
    }
  }, 'whale-pet: desktop window')

  ctx.inject(['webServer'], (scope) => {
    scope.effect(() => scope.webServer.register({
      kind: 'prefix',
      path: ROUTE_PREFIX,
      handler: async (req, res) => {
        const url = new URL(String(req.url ?? '/'), 'http://localhost')
        const route = url.pathname.slice(ROUTE_PREFIX.length) || '/'
        try {
          if (route === COMMANDS_ROUTE) {
            if (req.method !== 'GET') {
              res.statusCode = 405
              res.setHeader('allow', 'GET')
              res.end()
              return
            }
            sendJson(res, 200, { focus: bridge?.getFocusCommand?.() ?? null })
            return
          }
          if (route !== SETTINGS_ROUTE) {
            sendJson(res, 404, { error: 'not-found' })
            return
          }
          if (req.method === 'GET') {
            sendJson(res, 200, normalizedState())
            return
          }
          if (req.method !== 'POST') {
            res.statusCode = 405
            res.setHeader('allow', 'GET, POST')
            res.end()
            return
          }

          const body = await readJsonBody(req)
          if (body === null || typeof body !== 'object' || Array.isArray(body)) {
            throw badRequest('body must be a JSON object')
          }
          for (const key of Object.keys(body)) {
            if (!SUPPORTED_SETTING_FIELDS.includes(key)) {
              throw badRequest(`unknown field: ${key}`)
            }
          }
          if ('locked' in body && typeof body.locked !== 'boolean') {
            throw badRequest('locked must be a boolean')
          }
          if ('idleEnabled' in body && typeof body.idleEnabled !== 'boolean') {
            throw badRequest('idleEnabled must be a boolean')
          }
          for (const key of ['turnOnDrag', 'chatterEnabled', 'trayEnabled', ...DSH_TOGGLE_FIELDS, ...OTHER_BOOL_FIELDS]) {
            if (key in body && typeof body[key] !== 'boolean') {
              throw badRequest(`${key} must be a boolean`)
            }
          }
          for (const [key, [min, max]] of Object.entries(INT_SETTING_FIELDS)) {
            if (key in body && !validInteger(body[key], min, max)) {
              throw badRequest(`${key} must be an integer between ${min} and ${max}`)
            }
          }
          for (const key of TIME_SETTING_FIELDS) {
            if (key in body && (typeof body[key] !== 'string' || !CLOCK_PATTERN.test(body[key]))) {
              throw badRequest(`${key} must use HH:mm format`)
            }
          }
          if ('birthday' in body && !validBirthday(body.birthday)) {
            throw badRequest('birthday must be empty or use MM-DD format')
          }
          if ('scale' in body && (!Number.isFinite(body.scale) || !SCALE_VALUES.includes(body.scale))) {
            throw badRequest('scale must be one of 0.75, 1, or 1.4')
          }
          if ('resetPosition' in body && body.resetPosition !== true) {
            throw badRequest('resetPosition must be true when supplied')
          }
          if (!SUPPORTED_SETTING_FIELDS.some(key => key in body)) {
            throw badRequest('no supported setting supplied')
          }

          const raw = readRawState()
          if ('locked' in body) raw.locked = body.locked
          if ('idleEnabled' in body) raw.idleEnabled = body.idleEnabled
          if ('scale' in body) raw.scale = body.scale
          if ('turnOnDrag' in body) raw.turnOnDrag = body.turnOnDrag
          if ('chatterEnabled' in body) raw.chatterEnabled = body.chatterEnabled
          if ('trayEnabled' in body) raw.trayEnabled = body.trayEnabled
          for (const key of DSH_TOGGLE_FIELDS) {
            if (key in body) raw[key] = body[key]
          }
          for (const key of EXTRA_SETTING_FIELDS) {
            if (key in body) raw[key] = body[key]
          }
          if (body.resetPosition === true) {
            const previous = Number.isFinite(raw.resetRequest) ? raw.resetRequest : 0
            raw.resetRequest = Math.max(Date.now(), previous + 1)
          }
          raw.version = STATE_VERSION
          writeRawState(raw)
          sendJson(res, 200, normalizedState(raw))
        } catch (error) {
          const status = Number.isInteger(error?.statusCode) ? error.statusCode : 500
          sendJson(res, status, {
            error: status === 400 ? 'bad-request' : status === 413 ? 'payload-too-large' : 'settings-failed',
            message: error instanceof Error ? error.message : String(error),
          })
        }
      },
    }), 'whale-pet: settings API')
  })
}
