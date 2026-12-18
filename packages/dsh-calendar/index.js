/**
 * Host half of the calendar bundle: a per-Session daily token-activity
 * projection.
 *
 * Fold every settled model attempt into the Beijing calendar day of its
 * completion time. The view is a sparse `YYYY-MM-DD → tokens` map; it is
 * client-visible as a Session summary so the Token activity page can aggregate
 * every historical Session from the sidebar's list without opening them.
 *
 * Inherited fork/seed events are skipped via `init(header, inheritedEventCount)`
 * so a fork's copied history is not counted twice across the parent and child.
 * The plugin adds no model input; account-wide usage is fetched only when the
 * user opens the Token activity page or the calendar's token switch.
 */

import { readFileSync } from 'node:fs'

/** Required service: the session projection registry. */
export const inject = ['sessionProjections']

/** Beijing-time date key, independent of the Host timezone. */
const BEIJING_DAY = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
})

/**
 * The Beijing calendar day of one event time.
 * @param {number} time - completion time in epoch milliseconds.
 * @returns {string | undefined} `YYYY-MM-DD`, or undefined for an invalid time.
 */
export function dayKey(time) {
  if (!Number.isFinite(time)) return undefined
  const parts = BEIJING_DAY.formatToParts(new Date(time))
  let year
  let month
  let day
  for (const part of parts) {
    if (part.type === 'year') year = part.value
    else if (part.type === 'month') month = part.value
    else if (part.type === 'day') day = part.value
  }
  return year === undefined || month === undefined || day === undefined
    ? undefined
    : `${year}-${month}-${day}`
}

/** The provider usage of one settled attempt, including the stream sample. */
function usageOf(event) {
  if (event.type === 'assistant/message' && event.data.usage !== undefined && event.data.usage !== null) {
    return event.data.usage
  }
  if (event.type !== 'assistant/message' && event.type !== 'assistant/attempt') return undefined
  const stream = event.data.stream
  if (!Array.isArray(stream)) return undefined
  for (let index = stream.length - 1; index >= 0; index -= 1) {
    const record = stream[index]
    if (record?.type === 'chunk' && record.chunk?.type === 'usage') return record.chunk.usage
  }
  return undefined
}

/** Total billed tokens of one usage sample. */
function tokensOf(usage) {
  if (usage === null || typeof usage !== 'object') return 0
  return (usage.inputTokens ?? 0)
    + (usage.cacheReadTokens ?? 0)
    + (usage.cacheWriteTokens ?? 0)
    + (usage.outputTokens ?? 0)
}

/**
 * Fold one session event into daily totals.
 *
 * A later sample for the same turn/step replaces the previous sample (removing
 * it from its day first); `llm/retry-started` closes that slot so a retried
 * attempt is counted in addition. Events inside the inherited fork prefix are
 * skipped.
 * @param {object} state - current projection state.
 * @param {object} event - committed session event.
 * @returns {object} the same reference for irrelevant events, else a new state.
 */
export function foldActivity(state, event) {
  if (state.skip > 0) {
    return { ...state, skip: state.skip - 1 }
  }
  if (event.type === 'llm/retry-started') {
    if (state.last === null
      || state.last.turn !== event.data.turn
      || state.last.step !== event.data.step) return state
    return { ...state, last: null }
  }
  if (event.type !== 'assistant/message' && event.type !== 'assistant/attempt') return state
  const usage = usageOf(event)
  if (usage === undefined) return state
  const tokens = tokensOf(usage)
  const day = dayKey(event.time)
  if (day === undefined) return state
  const { turn, step } = event.data
  const previous = state.last !== null && state.last.turn === turn && state.last.step === step
    ? state.last
    : null
  if (previous !== null && previous.day === day && previous.tokens === tokens) return state

  const days = { ...state.days }
  if (previous !== null) {
    const remaining = (days[previous.day] ?? 0) - previous.tokens
    if (remaining > 0) days[previous.day] = remaining
    else delete days[previous.day]
  }
  if (tokens > 0) days[day] = (days[day] ?? 0) + tokens
  return { ...state, days, last: { turn, step, day, tokens } }
}

/** Whether a value is a plain JSON object. */
function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** Whether a value is a `YYYY-MM-DD → non-negative token count` map. */
function isDayMap(value) {
  return isObject(value) && Object.entries(value).every(([key, tokens]) =>
    /^\d{4}-\d{2}-\d{2}$/.test(key) && typeof tokens === 'number'
    && Number.isFinite(tokens) && tokens >= 0)
}

/** Reject malformed cached state so the State Map refolds instead of throwing. */
const stateSchema = {
  parse(value) {
    if (!isObject(value) || !isDayMap(value.days)
      || !(value.last === null || isObject(value.last))
      || !Number.isSafeInteger(value.skip) || value.skip < 0) {
      throw new TypeError('invalid token activity state')
    }
    return value
  },
}

/** Reject malformed cached views so a corrupt row is skipped, not rendered. */
const viewSchema = {
  parse(value) {
    if (!isDayMap(value)) throw new TypeError('invalid token activity view')
    return value
  },
}

/** Daily activity definition, client-visible as `tokenActivity`. */
const tokenActivityProjection = {
  key: 'tokenActivity',
  stateVersion: 1,
  stateSchema,
  init: (_header, inheritedEventCount) => ({
    days: {},
    last: null,
    skip: Number.isSafeInteger(inheritedEventCount) ? inheritedEventCount : 0,
  }),
  apply: foldActivity,
  wire: {
    viewSchema,
    view: state => state.days,
    summary: true,
  },
}

/**
 * Warm the persisted projection cache for cold Sessions.
 *
 * A Session list row serves cold projections only from cached checkpoints. A
 * Session whose log predates this projection has no `tokenActivity` row, so it
 * would be missing from the heatmap until someone opens it. This background
 * pass opens each stored Session read-only (the `sessionData` State Map seeds
 * the cells from the cache rows and folds the rest of the log on first read)
 * and asks `sessionProjectionCache.write` for the refreshed record. `write`
 * reads the header and `readonlyView().getStates()` and skips the live flush
 * for a non-live view, so its input is a read-only facade: warming takes no
 * write handle and mutates no Session log. Missing, stale, or older-version rows
 * are backfilled.
 * @param {object} cache - sessionProjectionCache service.
 * @param {object} projections - sessionProjections service.
 * @param {object} persistence - sessionPersistence service.
 * @param {object} sessionData - sessionData service.
 * @param {object} sessions - sessions (store) service.
 * @param {object | undefined} logger - Host logger.
 * @param {AbortSignal} signal - plugin-lifetime cancellation.
 * @returns {Promise<void>} resolution after the pass or cancellation.
 */
async function warmActivityHistory(cache, projections, persistence, sessionData, sessions, logger, signal) {
  let snapshots
  try {
    snapshots = await persistence.list({ signal })
  } catch (error) {
    if (!signal.aborted) logger?.warn?.('dsh-calendar: token activity history list failed', error)
    return
  }
  let warmed = 0
  for (const snapshot of snapshots) {
    if (signal.aborted) return
    if (snapshot.formatStatus === 'migration-required') continue
    if (sessions.get(snapshot.header.id) !== undefined) continue
    let cached
    try {
      cached = projections.getProjectionsFromCache(snapshot.header, ['tokenActivity'])
    } catch {
      cached = undefined
    }
    const cachedSeq = cached?.meta?.tokenActivity?.seq
    const eventCount = snapshot.eventCount
    const fresh = cached !== undefined && cached.values?.tokenActivity !== undefined
      && (typeof eventCount !== 'number' || (typeof cachedSeq === 'number' && cachedSeq >= eventCount - 1))
    if (fresh) continue
    try {
      const data = await sessionData.open(snapshot.header.id, { mode: 'read', signal })
      const view = {
        id: data.header.id,
        header: data.header,
        inheritedEventCount: data.inheritedEventCount,
        readonlyView: () => data,
      }
      await cache.write(view)
      warmed += 1
    } catch (error) {
      if (signal.aborted) return
      logger?.warn?.(`dsh-calendar: token activity warm failed for ${String(snapshot.header.id)}`, error)
    }
  }
  if (warmed > 0) logger?.info?.(`dsh-calendar: token activity history warmed for ${warmed} session(s)`)
}

/** Host-computed local activity route and its per-request deadline. */
const LOCAL_ACTIVITY_PATH = '/dsh-calendar/local-activity'
const LOCAL_ACTIVITY_TIMEOUT_MS = 20_000

/** Add one date → token map into another without mutating the source. */
function addDayMap(target, source) {
  if (!isDayMap(source)) return target
  for (const [date, tokens] of Object.entries(source)) {
    if (tokens > 0) target[date] = (target[date] ?? 0) + tokens
  }
  return target
}

/**
 * Read one Session's own daily map, using live projections, a fresh checkpoint,
 * or a read-only open of the stored log when the cache is absent or stale.
 * @param {string} id - Session id.
 * @param {Map<string, object>} stored - stored list snapshots by id.
 * @param {Map<string, {version: string, days: object}>} coldCache - per-instance cache.
 * @param {object} services - Host persistence, data, store and projection services.
 * @param {AbortSignal} signal - storage read cancellation.
 * @returns {Promise<object>} the Session's own date map.
 */
async function readActivityDays(id, stored, coldCache, services, signal) {
  const { projections, sessionData, sessions } = services
  const live = typeof sessions.get === 'function' ? sessions.get(id) : undefined
  if (live !== undefined) {
    const snapshot = projections.getProjections(live, ['tokenActivity'])
    if (snapshot?.error !== undefined) throw snapshot.error
    return snapshot?.values?.tokenActivity ?? {}
  }
  const snapshot = stored.get(id)
  if (snapshot === undefined || snapshot.formatStatus === 'migration-required') return {}
  const eventCount = snapshot.eventCount
  const revision = typeof snapshot.revision === 'string' ? snapshot.revision : undefined
  const version = revision ?? (typeof eventCount === 'number' ? `count:${eventCount}` : undefined)
  const cachedCold = coldCache.get(id)
  if (cachedCold !== undefined && version !== undefined && cachedCold.version === version) {
    return cachedCold.days
  }
  let cached
  try {
    cached = projections.getProjectionsFromCache?.(snapshot.header, ['tokenActivity'])
  } catch {
    cached = undefined
  }
  const cachedSeq = cached?.meta?.tokenActivity?.seq
  if (cached?.values?.tokenActivity !== undefined
    && typeof eventCount === 'number' && typeof cachedSeq === 'number' && cachedSeq >= eventCount - 1) {
    const days = cached.values.tokenActivity
    if (version !== undefined) coldCache.set(id, { version, days })
    return days
  }
  const data = await sessionData.open(id, { mode: 'read', signal })
  const projection = projections.getProjections(data, ['tokenActivity'])
  if (projection?.error !== undefined) throw projection.error
  const days = projection?.values?.tokenActivity ?? {}
  if (version !== undefined) coldCache.set(id, { version, days })
  return days
}

/**
 * Read all known Sessions and sum each Session's own activity exactly once.
 * This intentionally does not depend on client list visibility or on parent
 * links: every live or stored local Session contributes its own projection,
 * and inherited prefixes were already skipped by that projection.
 * @param {object} services - Host persistence, data, store and projection services.
 * @param {Map<string, {version: string, days: object}>} coldCache - read cache.
 * @param {AbortSignal} signal - read cancellation.
 * @returns {Promise<object | null>} date map, or null when a service is unavailable.
 */
async function collectActivityTotals(services, coldCache, signal) {
  const { projections, persistence, sessionData, sessions } = services
  if (persistence === undefined || sessionData === undefined || sessions === undefined
    || typeof persistence.list !== 'function' || typeof sessionData.open !== 'function'
    || typeof sessions.get !== 'function' || typeof projections.getProjections !== 'function') return null
  const snapshots = await persistence.list({ signal })
  const stored = new Map()
  const headers = new Map()
  for (const snapshot of snapshots) {
    const header = snapshot?.header
    if (typeof header?.id !== 'string') continue
    stored.set(header.id, snapshot)
    headers.set(header.id, header)
  }
  if (typeof sessions.list === 'function') {
    for (const live of sessions.list()) {
      const header = live?.header
      if (typeof header?.id === 'string' && !headers.has(header.id)) headers.set(header.id, header)
    }
  }
  const ids = [...headers.keys()]
  const ownBySession = new Map()
  let next = 0
  const worker = async () => {
    while (next < ids.length) {
      const id = ids[next]
      next += 1
      try {
        ownBySession.set(id, await readActivityDays(id, stored, coldCache, services, signal))
      } catch (error) {
        if (signal.aborted) throw error
        // One unreadable old Session must not hide all other local activity.
        ownBySession.set(id, {})
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, Math.max(1, ids.length)) }, worker))
  const totals = {}
  for (const days of ownBySession.values()) addDayMap(totals, days)
  return totals
}

/** Account-wide usage route served to the Token activity page. */
const ACCOUNT_USAGE_PATH = '/dsh-calendar/account-usage'

/** Platform usage types that count as tokens; REQUEST is a request count. */
const ACCOUNT_TOKEN_TYPES = new Set([
  'PROMPT_TOKEN',
  'PROMPT_CACHE_HIT_TOKEN',
  'PROMPT_CACHE_MISS_TOKEN',
  'RESPONSE_TOKEN',
])

/** Cache windows: a successful account read is stable for ten minutes. */
const ACCOUNT_SUCCESS_TTL_MS = 10 * 60 * 1000
const ACCOUNT_FAILURE_TTL_MS = 60 * 1000

/** Last account usage result, including failures, so page mounts share one read. */
let accountUsageCache

/** A non-forced read currently in flight, shared by concurrent page mounts. */
let accountUsageInFlight

/**
 * The Beijing calendar date of now.
 * @returns {{year: number, month: number, day: number}} month is zero-based.
 */
function beijingDateParts() {
  const parts = BEIJING_DAY.formatToParts(new Date())
  let year
  let month
  let day
  for (const part of parts) {
    if (part.type === 'year') year = part.value
    else if (part.type === 'month') month = part.value
    else if (part.type === 'day') day = part.value
  }
  return { year: Number(year), month: Number(month) - 1, day: Number(day) }
}

/** Fixed Beijing offset in seconds; Chinese Standard Time has no DST. */
const ACCOUNT_TZ_SECONDS = 8 * 3600
const ACCOUNT_DAY_MS = 86_400_000
const ACCOUNT_CHUNK_MS = 30 * ACCOUNT_DAY_MS

/** Client identity headers for Platform requests, matching the account service. */
let cachedClientIdentity
function clientIdentityHeaders() {
  if (cachedClientIdentity !== undefined) return cachedClientIdentity
  let version
  try {
    const manifest = JSON.parse(readFileSync(`${process.env.DSH_INSTALL_DIR}/package.json`, 'utf8'))
    if (typeof manifest.version === 'string') version = manifest.version
  } catch {
    // Version is optional; web profiles may not expose the manifest.
  }
  const desktop = process.env.DSH_PROFILE === 'desktop'
  const platform = desktop
    ? ({ win32: 'desktop-win', darwin: 'desktop-mac', linux: 'desktop-linux' }[process.platform] ?? 'web')
    : 'web'
  cachedClientIdentity = {
    'x-client-bundle-id': '',
    'x-client-platform': platform,
    ...(version === undefined ? {} : { 'x-client-version': version }),
  }
  return cachedClientIdentity
}

/** One Platform failure classified by whether a retry can help. */
function platformError(message, { retryable = false, auth = false } = {}) {
  const error = new Error(message)
  error.retryable = retryable
  error.auth = auth
  return error
}

/**
 * Resolve the signed-in account's Platform session.
 * @param {object} ctx - Host scope with the optional `deepseekAccount` service.
 * @returns {Promise<{session?: object, error?: object}>} one of the two forms.
 */
async function resolveAccountSession(ctx) {
  const account = ctx.get('deepseekAccount')
  if (account === undefined || typeof account.getPlatformSession !== 'function') {
    return { error: { source: 'unavailable' } }
  }
  try {
    const session = await account.getPlatformSession()
    if (session === null) return { error: { source: 'signed-out' } }
    return { session }
  } catch {
    return { error: { source: 'error' } }
  }
}

/**
 * Read one date range of Platform usage, retrying only transient failures once.
 *
 * The preferred `by_api_key` endpoint returns buckets at a fixed UTC offset;
 * `tz=` lets the Platform attribute each bucket to the Beijing calendar day
 * the page displays. The monthly fallback endpoint reports whole UTC days and
 * is therefore not used (it would shift usage between days for UTC+8).
 * @param {string} origin - Platform origin.
 * @param {Record<string, string>} headers - request headers including the grant.
 * @param {number} startMs - inclusive range start in epoch milliseconds.
 * @param {number} endMs - exclusive range end in epoch milliseconds.
 * @returns {Promise<object>} `data.biz_data` of the amount response.
 */
async function fetchAccountChunk(origin, headers, startMs, endMs) {
  const start = Math.floor(startMs / 1000)
  const end = Math.floor(endMs / 1000)
  let lastError
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(
        `${origin}/api/v0/usage/by_api_key/amount?start=${start}&end=${end}&tz=${ACCOUNT_TZ_SECONDS}`,
        { headers, redirect: 'error', signal: AbortSignal.timeout(15_000) },
      )
      if (!response.ok) {
        throw platformError(`platform usage HTTP ${response.status}`, {
          retryable: response.status === 429 || response.status >= 500,
          auth: response.status === 401 || response.status === 403,
        })
      }
      const body = await response.json()
      // Platform can reject an expired grant in the top-level envelope with
      // data absent. DSH's own account service treats code 40003 as an
      // unauthorized result, so this is not limited to data.biz_code.
      const topCode = body?.code
      if (topCode === 40002 || topCode === 40003) {
        throw platformError(`platform usage biz ${String(topCode)}`, { auth: true })
      }
      const code = body?.data?.biz_code
      if (code !== 0) {
        throw platformError(`platform usage biz ${String(code)}`, { auth: code === 40002 || code === 40003 })
      }
      return body.data.biz_data
    } catch (error) {
      lastError = error
      if (attempt === 0 && error?.retryable !== false) {
        await new Promise(resolve => { setTimeout(resolve, 400) })
      } else {
        break
      }
    }
  }
  throw lastError
}

/**
 * Read the account-wide daily token usage for one resolved Platform session.
 *
 * The DSH account grant is carried as `x-dsh-auth-token` (the same header the
 * account service uses). The 365-day window is split into 30-day requests so
 * one large response cannot fail the whole year; dates are attributed in
 * Beijing time (UTC+8). A failed chunk keeps the other chunks and is reported
 * as `partial` + `missingChunks` so the page can warn instead of presenting a
 * quietly smaller total.
 * @param {object} session - Platform session from `getPlatformSession`.
 * @param {{locale?: string, timezoneOffset?: number}} [meta] - UI identity for the Platform.
 * @returns {Promise<{source: string, days?: Record<string, number>, updatedAt?: number,
 *   partial?: boolean, missingChunks?: number}>}
 */
async function fetchAccountUsageFromSession(session, meta = {}) {
  const origin = typeof session.origin === 'string' && session.origin.length > 0
    ? session.origin
    : 'https://platform.deepseek.com'
  const headers = {
    accept: 'application/json',
    ...(session.requestHeaders ?? {}),
    ...clientIdentityHeaders(),
    ...(typeof meta.locale === 'string' && meta.locale !== ''
      ? { 'x-client-locale': /^zh/i.test(meta.locale) ? 'zh_CN' : 'en_US' }
      : {}),
    ...(Number.isFinite(meta.timezoneOffset)
      ? { 'x-client-timezone-offset': String(Math.trunc(meta.timezoneOffset)) }
      : {}),
    'x-dsh-auth-token': session.token,
  }

  const today = beijingDateParts()
  const todayStart = Date.UTC(today.year, today.month, today.day) - ACCOUNT_TZ_SECONDS * 1000
  const startMs = todayStart - 364 * ACCOUNT_DAY_MS
  const endMs = todayStart + ACCOUNT_DAY_MS
  const days = {}
  const chunks = []
  for (let start = startMs; start < endMs; start += ACCOUNT_CHUNK_MS) {
    chunks.push({ start, end: Math.min(start + ACCOUNT_CHUNK_MS, endMs) })
  }
  const results = await Promise.all(chunks.map(async chunk => {
    try {
      const biz = await fetchAccountChunk(origin, headers, chunk.start, chunk.end)
      for (const series of biz?.series ?? []) {
        for (const bucket of series?.buckets ?? []) {
          const time = Number(bucket?.time)
          if (!Number.isFinite(time)) continue
          const ms = time * 1000
          if (ms < chunk.start || ms >= chunk.end) continue
          const key = dayKey(ms)
          if (key === undefined) continue
          let total = 0
          for (const [type, scalar] of Object.entries(bucket.usage ?? {})) {
            if (!ACCOUNT_TOKEN_TYPES.has(type)) continue
            const value = scalar !== null && typeof scalar === 'object' ? scalar.value : scalar
            const amount = Number(value)
            if (Number.isFinite(amount)) total += amount
          }
          if (total > 0) days[key] = (days[key] ?? 0) + total
        }
      }
      return { ok: true }
    } catch (error) {
      return { ok: false, auth: error?.auth === true }
    }
  }))
  if (results.some(result => result.auth)) return { source: 'auth' }
  const missing = results.filter(result => !result.ok).length
  if (missing === results.length) return { source: 'error' }
  return {
    source: 'account',
    days,
    updatedAt: Date.now(),
    ...(missing > 0 ? { partial: true, missingChunks: missing } : {}),
  }
}

/**
 * Tell the account service that a grant was rejected so it can clear the
 * credential and publish the session-expired notification.
 * @param {object} ctx - Host scope with the optional `deepseekAccount` service.
 * @param {string} token - the rejected grant.
 * @returns {Promise<void>} resolution after the best-effort removal.
 */
async function rejectAccountSession(ctx, token) {
  const account = ctx.get('deepseekAccount')
  if (typeof account?.rejectToken !== 'function') return
  try {
    await account.rejectToken(token)
  } catch {
    // The next request will fail the same way and retry the removal.
  }
}

/**
 * Read the account-wide daily usage for the current account.
 * @param {object} ctx - Host scope with the optional `deepseekAccount` service.
 * @returns {Promise<{source: string, days?: Record<string, number>, updatedAt?: number}>}
 */
export async function fetchAccountUsage(ctx) {
  const resolved = await resolveAccountSession(ctx)
  if (resolved.error !== undefined) return resolved.error
  const payload = await fetchAccountUsageFromSession(resolved.session)
  if (payload.source === 'auth') {
    await rejectAccountSession(ctx, resolved.session.token)
    return { source: 'signed-out' }
  }
  return payload
}

/**
 * Serve the cached account usage payload to the page.
 *
 * The cache is keyed by the account identity (`userId`, falling back to the
 * grant token) so switching accounts inside the TTL can never serve the
 * previous account's usage.
 * @param {object} ctx - Host scope with the optional `deepseekAccount` service.
 * @param {boolean} force - bypass the cache and read the Platform again.
 * @param {{locale?: string, timezoneOffset?: number}} [meta] - UI identity for the Platform.
 * @returns {Promise<object>} account, signed-out, unavailable, or error payload.
 */
async function readAccountUsage(ctx, force = false, meta = {}) {
  const resolved = await resolveAccountSession(ctx)
  if (resolved.error !== undefined) return resolved.error
  const key = resolved.session.userId ?? resolved.session.token
  const now = Date.now()
  if (!force && accountUsageCache !== undefined && accountUsageCache.key === key) {
    // A failed refresh keeps the last good payload for the failure window,
    // then retries instead of pinning stale data for ten minutes.
    if (accountUsageCache.failedAt !== undefined
      && now - accountUsageCache.failedAt < ACCOUNT_FAILURE_TTL_MS) {
      return accountUsageCache.payload
    }
    const complete = accountUsageCache.payload.source === 'account'
      && accountUsageCache.payload.partial !== true
      && accountUsageCache.payload.stale !== true
    if (accountUsageCache.failedAt === undefined
      && now - accountUsageCache.at < (complete ? ACCOUNT_SUCCESS_TTL_MS : ACCOUNT_FAILURE_TTL_MS)) {
      return accountUsageCache.payload
    }
  }
  // The calendar popover and the Token activity page mount at the same time;
  // without coalescing, one open would fan out two full year reads. Forced
  // refreshes join the same in-flight read instead of multiplying requests.
  if (accountUsageInFlight !== undefined && accountUsageInFlight.key === key) {
    return accountUsageInFlight.promise
  }
  const load = (async () => {
    let payload = await fetchAccountUsageFromSession(resolved.session, meta)
    if (payload.source === 'auth') {
      await rejectAccountSession(ctx, resolved.session.token)
      payload = { source: 'signed-out' }
    }
    // A transient forced-refresh failure keeps this account's last good payload;
    // a different account never inherits it.
    if (payload.source === 'error'
      && accountUsageCache !== undefined
      && accountUsageCache.key === key
      && accountUsageCache.payload.source === 'account') {
      const stale = { ...accountUsageCache.payload, stale: true }
      accountUsageCache = { at: accountUsageCache.at, key, payload: stale, failedAt: Date.now() }
      return stale
    }
    accountUsageCache = { at: Date.now(), key, payload }
    return payload
  })()
  const entry = { key, promise: load }
  accountUsageInFlight = entry
  const clear = () => { if (accountUsageInFlight === entry) accountUsageInFlight = undefined }
  load.then(clear, clear)
  return load
}

/**
 * Mount the projection, warm historical Sessions, and expose the optional
 * account-wide usage route.
 * @param {object} ctx - Host plugin context.
 */
export async function apply(ctx) {
  await ctx.sessionProjections.register(tokenActivityProjection)
  const cache = ctx.get('sessionProjectionCache')
  const persistence = ctx.get('sessionPersistence')
  const sessionData = ctx.get('sessionData')
  const sessions = ctx.get('sessions')
  // Capability checks only: a Host that renames or removes one of these keeps the
  // projection live and simply skips the cold-history warm.
  if (cache !== undefined && persistence !== undefined && sessionData !== undefined && sessions !== undefined
    && typeof cache.write === 'function' && typeof sessionData.open === 'function'
    && typeof sessions.get === 'function'
    && typeof ctx.sessionProjections.getProjectionsFromCache === 'function') {
    ctx.effect(() => {
      const controller = new AbortController()
      void warmActivityHistory(cache, ctx.sessionProjections, persistence, sessionData, sessions, ctx.logger, controller.signal)
      return () => controller.abort()
    }, 'dsh-calendar: warm token activity history')
  }

  // The Web/Desktop host owns a webServer; a headless host simply omits the
  // account-wide portion and the page falls back to local Session activity.
  ctx.inject(['webServer'], (scope) => {
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: ACCOUNT_USAGE_PATH,
      handler: async (req, res) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.statusCode = 405
          res.setHeader('allow', 'GET, HEAD')
          res.end()
          return
        }
        let payload
        try {
          const requestUrl = new URL(String(req.url ?? '/'), 'http://localhost')
          const locale = requestUrl.searchParams.get('locale') ?? undefined
          const tzRaw = requestUrl.searchParams.get('tz')
          const tz = tzRaw === null ? Number.NaN : Number(tzRaw)
          payload = await readAccountUsage(
            scope,
            requestUrl.searchParams.get('refresh') === '1',
            { locale, ...(Number.isFinite(tz) ? { timezoneOffset: tz } : {}) },
          )
        } catch {
          payload = { source: 'error' }
        }
        res.statusCode = 200
        res.setHeader('content-type', 'application/json; charset=utf-8')
        res.setHeader('cache-control', 'no-store')
        if (req.method === 'HEAD') {
          res.end()
          return
        }
        res.end(JSON.stringify(payload))
      },
    }), 'dsh-calendar: account usage route')
  })

  const coldActivityCache = new Map()
  let localActivityInFlight
  const readLocalActivity = () => {
    if (localActivityInFlight !== undefined) return localActivityInFlight
    const operation = collectActivityTotals({
      projections: ctx.sessionProjections,
      persistence,
      sessionData,
      sessions,
    }, coldActivityCache, AbortSignal.timeout(LOCAL_ACTIVITY_TIMEOUT_MS))
    const shared = operation.finally(() => {
      if (localActivityInFlight === shared) localActivityInFlight = undefined
    })
    localActivityInFlight = shared
    return shared
  }
  ctx.inject(['webServer'], (scope) => {
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: LOCAL_ACTIVITY_PATH,
      handler: async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405
          res.setHeader('allow', 'GET')
          res.end()
          return
        }
        res.setHeader('content-type', 'application/json; charset=utf-8')
        res.setHeader('cache-control', 'no-store')
        try {
          const days = await readLocalActivity()
          if (days === null) {
            res.statusCode = 200
            res.end(JSON.stringify({ available: false, days: {} }))
            return
          }
          res.statusCode = 200
          res.end(JSON.stringify({ available: true, days }))
        } catch {
          res.statusCode = 500
          res.end(JSON.stringify({ error: 'local-activity-failed' }))
        }
      },
    }), 'dsh-calendar: local activity route')
  })
}
