/**
 * Host half of usage-billing 2.5.0.
 *
 * Registers one client-visible session projection that folds every settled
 * model attempt by its completion time and its actual model:
 *
 * - `peak` / `offPeak` follow Beijing time: Monday–Friday, 09:00–12:00 and
 *   14:00–18:00 are peak; everything else (including weekends and the
 *   published Chinese statutory holiday periods) is off-peak.
 * - Each assistant message carries its provider/model source, so a session that
 *   switches models is priced with the model that actually produced each
 *   request. Attempts without a committed message use the route of the latest
 *   `request/header`.
 *
 * The wire view is token buckets only; the client owns the price tables and
 * the currency switch.
 */

import { PRICES } from './pricing.js'

/** Required service: the session projection registry. */
export const inject = ['sessionProjections']

/** Subtree totals route and the bound for one on-demand tree read. */
const SUBTREE_TOTALS_PATH = '/usage-billing/subtree-totals'
/** Same-origin per-session summary consumed by the bundled mobile extension. */
const ROUTE_SUMMARY = '/api/usage-billing/summary'
const SUBTREE_READ_TIMEOUT_MS = 20_000

/** The four disjoint billing buckets. */
const BUCKETS = ['uncachedInputTokens', 'cacheReadTokens', 'cacheWriteTokens', 'outputTokens']

/** Beijing-time weekday labels used by `Intl` with the `en-US` locale. */
const WEEKEND = new Set(['Sat', 'Sun'])

/** Reused formatter: the Host may run in any timezone, billing is Beijing time. */
const BEIJING_CLOCK = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Shanghai',
  weekday: 'short',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/**
 * Published Chinese statutory holiday periods for the years this plugin ships
 * rates for. Update this list when the State Council announces the next year.
 * Weekends are already off-peak; only weekday dates need to be listed.
 */
const CHINA_HOLIDAYS = new Set([
  '2025-01-01',
  '2025-01-28', '2025-01-29', '2025-01-30', '2025-01-31', '2025-02-03', '2025-02-04',
  '2025-04-04',
  '2025-05-01', '2025-05-02', '2025-05-05',
  '2025-06-02',
  '2025-10-01', '2025-10-02', '2025-10-03', '2025-10-06', '2025-10-07', '2025-10-08',
  '2026-01-01', '2026-01-02',
  '2026-02-16', '2026-02-17', '2026-02-18', '2026-02-19', '2026-02-20', '2026-02-23',
  '2026-04-06',
  '2026-05-01', '2026-05-04', '2026-05-05',
  '2026-06-19',
  '2026-09-25',
  '2026-10-01', '2026-10-02', '2026-10-05', '2026-10-06', '2026-10-07',
])

/**
 * Whether one completion timestamp falls in a peak window.
 *
 * Peak windows are 09:00–12:00 and 14:00–18:00 Beijing time on weekdays,
 * excluding published statutory holiday periods.
 * @param {number} time - completion time in epoch milliseconds.
 * @returns {boolean} true when the request is billed at peak rates.
 */
export function isPeak(time) {
  if (!Number.isFinite(time)) return false
  const parts = BEIJING_CLOCK.formatToParts(new Date(time))
  let weekday
  let hour = 0
  let minute = 0
  let year
  let month
  let day
  for (const part of parts) {
    if (part.type === 'weekday') weekday = part.value
    else if (part.type === 'year') year = part.value
    else if (part.type === 'month') month = part.value
    else if (part.type === 'day') day = part.value
    else if (part.type === 'hour') hour = Number(part.value)
    else if (part.type === 'minute') minute = Number(part.value)
  }
  if (weekday === undefined || WEEKEND.has(weekday)) return false
  if (year === undefined || month === undefined || day === undefined) return false
  if (CHINA_HOLIDAYS.has(`${year}-${month}-${day}`)) return false
  const minutes = hour * 60 + minute
  return (minutes >= 9 * 60 && minutes < 12 * 60)
    || (minutes >= 14 * 60 && minutes < 18 * 60)
}

/** One all-zero token bucket object. */
function zeroBuckets() {
  return { uncachedInputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0 }
}

/** One model's two period buckets, both zero. */
function zeroPeriods() {
  return { peak: zeroBuckets(), offPeak: zeroBuckets() }
}

/** Read the four buckets out of one provider usage sample. */
function bucketsFrom(usage) {
  if (usage === null || typeof usage !== 'object') return zeroBuckets()
  return {
    uncachedInputTokens: usage.inputTokens ?? 0,
    cacheReadTokens: usage.cacheReadTokens ?? 0,
    cacheWriteTokens: usage.cacheWriteTokens ?? 0,
    outputTokens: usage.outputTokens ?? 0,
  }
}

/** Whether two samples describe the same billed amount. */
function bucketsEqual(left, right) {
  return BUCKETS.every(key => left[key] === right[key])
}

/** Add or subtract one sample in place on a mutable bucket object. */
function applyBuckets(target, source, sign) {
  for (const key of BUCKETS) target[key] += sign * (source[key] ?? 0)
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

/** The model that produced one settled attempt. */
function modelOf(event, route) {
  if (event.type === 'assistant/message') {
    const model = event.data.message?.source?.model
    if (typeof model === 'string' && model.length > 0) return model
  }
  return typeof route?.model === 'string' && route.model.length > 0 ? route.model : 'unknown'
}

/** Copy one model's period buckets so a mutation never touches the previous state. */
function clonePeriods(periods) {
  return {
    peak: { ...(periods?.peak ?? zeroBuckets()) },
    offPeak: { ...(periods?.offPeak ?? zeroBuckets()) },
  }
}

/** Read only an own model key, never a prototype member such as `constructor`. */
function ownTotals(totals, model) {
  return Object.prototype.hasOwnProperty.call(totals, model) ? totals[model] : undefined
}

/** Define an ordinary data property even when a model id is `__proto__`. */
function setOwnTotals(totals, model, periods) {
  Object.defineProperty(totals, model, {
    value: periods, enumerable: true, configurable: true, writable: true,
  })
}

/** Add one model → period totals table into another without mutating the source. */
function addModelTotals(target, source) {
  if (!isModelTotals(source)) return target
  for (const [model, periods] of Object.entries(source)) {
    const current = clonePeriods(ownTotals(target, model))
    applyBuckets(current.peak, periods.peak, 1)
    applyBuckets(current.offPeak, periods.offPeak, 1)
    setOwnTotals(target, model, current)
  }
  return target
}

/**
 * Fold one session event into billing buckets.
 *
 * Provider usage is replacement-aware exactly like the `tokenUsage`
 * projection: a later sample for the same turn/step replaces the previous one
 * (subtracting it from the same model/period), and `llm/retry-started` closes
 * the replacement slot so the retried attempt is billed in addition.
 * @param {object} state - current projection state.
 * @param {object} event - committed session event.
 * @returns {object} the same reference for irrelevant events, else a new state.
 */
export function foldEvent(state, event) {
  // A forked Session replays its parent's prefix; those attempts are the
  // parent's bill, not this Session's, so the count `init` recorded is skipped
  // before any folding starts.
  if (state.skip > 0) return { ...state, skip: state.skip - 1 }
  if (event.type === 'request/header') {
    const config = event.data?.header?.config
    const model = config?.model
    if (typeof model !== 'string' || model.length === 0) return state
    if (state.route?.model === model) return state
    return { ...state, route: { provider: config.provider, model } }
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

  const { turn, step } = event.data
  const previous = state.last !== null && state.last.turn === turn && state.last.step === step
    ? state.last
    : undefined
  const model = modelOf(event, state.route)
  const period = isPeak(event.time) ? 'peak' : 'offPeak'
  const buckets = bucketsFrom(usage)
  if (previous !== undefined
    && previous.model === model
    && previous.period === period
    && bucketsEqual(previous.buckets, buckets)) return state

  const totals = { ...state.totals }
  const current = clonePeriods(ownTotals(totals, model))
  if (previous !== undefined) {
    if (previous.model === model) {
      applyBuckets(current[previous.period], previous.buckets, -1)
    } else {
      const restored = clonePeriods(ownTotals(totals, previous.model))
      applyBuckets(restored[previous.period], previous.buckets, -1)
      setOwnTotals(totals, previous.model, restored)
    }
  }
  applyBuckets(current[period], buckets, 1)
  setOwnTotals(totals, model, current)
  return { ...state, totals, last: { turn, step, model, period, buckets } }
}

/** Whether a value is a plain JSON object. */
function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** Whether one period bucket holds four finite non-negative token counts. */
function isBucket(value) {
  return isObject(value) && BUCKETS.every(key =>
    typeof value[key] === 'number' && Number.isFinite(value[key]) && value[key] >= 0)
}

/** Whether a model → { peak, offPeak } table is well formed. */
function isModelTotals(totals) {
  return isObject(totals) && Object.values(totals).every(periods =>
    isObject(periods) && isBucket(periods.peak) && isBucket(periods.offPeak))
}

/**
 * Reject malformed cached state so the State Map discards the row and refolds
 * from `init` instead of letting `foldEvent` throw later.
 */
const stateSchema = {
  parse(value) {
    if (!isObject(value) || !isModelTotals(value.totals)
      || !(value.route === null || isObject(value.route))
      || !(value.last === null || isObject(value.last))
      || !Number.isSafeInteger(value.skip) || value.skip < 0) {
      throw new TypeError('invalid usage billing state')
    }
    return value
  },
}

/** Reject malformed cached views so a corrupt row is skipped, not rendered. */
const viewSchema = {
  parse(value) {
    if (!isModelTotals(value)) throw new TypeError('invalid usage billing view')
    return value
  },
}

/**
 * The v3 projection definition, client-visible as `usageBilling`.
 *
 * Deliberately **not** `summary: false`. A summary-marked projection rides
 * every Session-list row as `projectionValues[key]`, which is what lets the
 * Sidebar row badge price a Session without opening it and without one
 * projection request per row. The cost is payload size only: `view` returns
 * the already-computed `totals` object unchanged, so the Host performs no
 * extra fold per row, and a Session whose log predates this projection simply
 * has no cached state and therefore no badge (see `warmBillingHistory`).
 *
 * `stateVersion` 2 added the inherited-prefix skip for forked Sessions.
 * `stateVersion` 3 invalidates rows folded before prototype-named model ids
 * were stored as own data keys, so those Sessions refold without losing usage.
 */
export const usageBillingProjection = {
  key: 'usageBilling',
  stateVersion: 3,
  stateSchema,
  init: (_header, inheritedEventCount) => ({
    totals: {},
    route: null,
    last: null,
    skip: Number.isSafeInteger(inheritedEventCount) ? inheritedEventCount : 0,
  }),
  apply: foldEvent,
  wire: {
    viewSchema,
    view: state => state.totals,
  },
}

/**
 * Warm the persisted projection cache for cold Sessions.
 *
 * A Session-list row serves cold projections only from cached checkpoints, so a
 * Session whose log predates this projection — or whose row was written at an
 * older `stateVersion` — carries no usable `usageBilling` value and the Sidebar
 * badge stays blank until someone opens that Session. This background pass opens each
 * stored Session read-only (the `sessionData` State Map seeds the cells from
 * the cache rows and folds the rest of the log on first read) and asks
 * `sessionProjectionCache.write` for the refreshed record. `write` reads the
 * Session's header and `readonlyView().getStates()` and skips the live flush
 * for a non-live view, so its input is a small read-only facade: warming never
 * takes a write handle and never mutates a Session log. Rows that are missing,
 * stale behind the stored log, or from an older stateVersion are backfilled.
 * @param {object} cache - sessionProjectionCache service.
 * @param {object} projections - sessionProjections service.
 * @param {object} persistence - sessionPersistence service.
 * @param {object} sessionData - sessionData service.
 * @param {object} sessions - sessions (store) service.
 * @param {object | undefined} logger - Host logger.
 * @param {AbortSignal} signal - plugin-lifetime cancellation.
 * @returns {Promise<void>} resolution after the pass or cancellation.
 */
async function warmBillingHistory(cache, projections, persistence, sessionData, sessions, logger, signal) {
  let snapshots
  try {
    snapshots = await persistence.list({ signal })
  } catch (error) {
    if (!signal.aborted) logger?.warn?.('usage-billing: history list failed', error)
    return
  }
  let warmed = 0
  for (const snapshot of snapshots) {
    if (signal.aborted) return
    if (snapshot.formatStatus === 'migration-required') continue
    if (sessions.get(snapshot.header.id) !== undefined) continue
    let cached
    try {
      cached = projections.getProjectionsFromCache(snapshot.header, ['usageBilling'])
    } catch {
      cached = undefined
    }
    const cachedSeq = cached?.meta?.usageBilling?.seq
    const eventCount = snapshot.eventCount
    const fresh = cached !== undefined && cached.values?.usageBilling !== undefined
      && (typeof eventCount !== 'number' || (typeof cachedSeq === 'number' && cachedSeq >= eventCount - 1))
    if (fresh) continue
    try {
      const data = await sessionData.open(snapshot.header.id, { mode: 'read', signal })
      // Only the fields `sessionProjectionCache.write` reads; no write handle,
      // no log repair, no live Session.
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
      logger?.warn?.(`usage-billing: warm failed for ${String(snapshot.header.id)}`, error)
    }
  }
  if (warmed > 0) logger?.info?.(`usage-billing: billing history warmed for ${warmed} session(s)`)
}

/**
 * Combine each Session's own usage along the subagent parent links.
 *
 * Only `origin: 'subagent'` edges join a tree. Ordinary forks and side chats
 * remain independent Sessions, and each child's projection already skips its
 * inherited prefix, so parent and child usage can be added without double
 * counting. The result contains a subtree total for every Session id.
 * @param {Map<string, object>} headers - Session id to immutable header.
 * @param {Map<string, object>} ownBySession - Session id to own billing view.
 * @returns {Map<string, object>} Session id to including-descendants totals.
 */
function aggregateUsageTrees(headers, ownBySession) {
  const children = new Map()
  for (const [id, header] of headers) {
    if (header?.origin !== 'subagent' || typeof header.parentSession !== 'string') continue
    if (!headers.has(header.parentSession)) continue
    const list = children.get(header.parentSession) ?? []
    list.push(id)
    children.set(header.parentSession, list)
  }

  const totals = new Map()
  const visiting = new Set()
  const visit = (id) => {
    const existing = totals.get(id)
    if (existing !== undefined) return existing
    if (visiting.has(id)) return {}
    visiting.add(id)
    const total = {}
    addModelTotals(total, ownBySession.get(id))
    for (const child of children.get(id) ?? []) addModelTotals(total, visit(child))
    visiting.delete(id)
    totals.set(id, total)
    return total
  }
  for (const id of headers.keys()) visit(id)
  return totals
}

/**
 * Read one stored Session's own billing view, reusing a fresh checkpoint or a
 * cold in-memory result. Live Sessions are read directly from their projection.
 * @param {string} id - Session id.
 * @param {Map<string, object>} stored - stored list snapshots by id.
 * @param {Map<string, {version: string, totals: object}>} coldCache - plugin-instance read cache.
 * @param {object} services - Host services used for the read.
 * @param {AbortSignal} signal - deadline/cancellation for storage reads.
 * @returns {Promise<object>} the Session's own model totals.
 */
async function readUsageTotals(id, stored, coldCache, services, signal) {
  const { projections, sessionData, sessions } = services
  const live = typeof sessions.get === 'function' ? sessions.get(id) : undefined
  if (live !== undefined) {
    const snapshot = projections.getProjections(live, ['usageBilling'])
    if (snapshot?.error !== undefined) throw snapshot.error
    return snapshot?.values?.usageBilling ?? {}
  }
  const snapshot = stored.get(id)
  if (snapshot === undefined || snapshot.formatStatus === 'migration-required') return {}
  const eventCount = snapshot.eventCount
  const revision = typeof snapshot.revision === 'string' ? snapshot.revision : undefined
  const version = revision ?? (typeof eventCount === 'number' ? `count:${eventCount}` : undefined)
  const cachedCold = coldCache.get(id)
  if (cachedCold !== undefined && version !== undefined && cachedCold.version === version) {
    return cachedCold.totals
  }
  let cached
  try {
    cached = projections.getProjectionsFromCache?.(snapshot.header, ['usageBilling'])
  } catch {
    cached = undefined
  }
  const cachedSeq = cached?.meta?.usageBilling?.seq
  const staleTotals = isModelTotals(cached?.values?.usageBilling) ? cached.values.usageBilling : undefined
  if (cached?.values?.usageBilling !== undefined
    && typeof eventCount === 'number' && typeof cachedSeq === 'number' && cachedSeq >= eventCount - 1) {
    const totals = cached.values.usageBilling
    if (version !== undefined) coldCache.set(id, { version, totals })
    return totals
  }
  try {
    const data = await sessionData.open(id, { mode: 'read', signal })
    const projection = projections.getProjections(data, ['usageBilling'])
    if (projection?.error !== undefined) throw projection.error
    const totals = projection?.values?.usageBilling ?? {}
    if (version !== undefined) coldCache.set(id, { version, totals })
    return totals
  } catch (error) {
    // A stale checkpoint is still better than letting one unreadable log erase
    // this Session's own visible cost as well as its parent's attribution.
    if (staleTotals !== undefined && !signal.aborted) return staleTotals
    throw error
  }
}

/**
 * Read all known Sessions and return subtree totals keyed by Session id.
 * @param {object} services - Host persistence, data, store and projection services.
 * @param {Map<string, {version: string, totals: object}>} coldCache - read cache.
 * @param {AbortSignal} signal - read cancellation.
 * @returns {Promise<Map<string, object> | null>} trees, or null when a service is unavailable.
 */
async function collectUsageSubtreeTotals(services, coldCache, signal) {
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
  const failed = new Set()
  let next = 0
  const worker = async () => {
    while (next < ids.length) {
      const id = ids[next]
      next += 1
      try {
        ownBySession.set(id, await readUsageTotals(id, stored, coldCache, services, signal))
      } catch (error) {
        if (signal.aborted) throw error
        // One unreadable old Session must not hide every other tree's cost.
        failed.add(id)
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, Math.max(1, ids.length)) }, worker))
  const totals = aggregateUsageTrees(headers, ownBySession)
  // Do not publish an authoritative empty result for a failed Session: its
  // client row must fall back to that Session's own projection instead.
  for (const id of failed) totals.delete(id)
  return totals
}

/** Answer one Host HTTP request with JSON. */
function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(payload))
}

/** The last segment of a session's working directory, used as the project label. */
function projectOf(session) {
  const cwd = session?.header?.cwd
  if (typeof cwd !== 'string' || cwd.length === 0) return ''
  const parts = cwd.split(/[\\/]+/).filter(Boolean)
  return parts[parts.length - 1] || cwd
}

/**
 * The conversation's title, as the app itself shows it.
 *
 * `sessionTitle` is the host's log-backed title fold; reading it here keeps the
 * billing row matching the conversation the user recognises. It is an optional
 * service — a host without it falls back to the project folder name, which at
 * least separates two sessions from different workspaces.
 */
function titleOf(session, titles) {
  try {
    const snapshot = titles && typeof titles.get === 'function' ? titles.get(session) : undefined
    const title = typeof snapshot?.title === 'string' ? snapshot.title.trim() : ''
    if (title) return title
  } catch { /* 标题服务坏了不该让整条路由失败 */ }
  return projectOf(session) || '未命名会话'
}

/** Read the billing totals of one live session, or an empty view when nothing is billed yet. */
function totalsOf(projections, session) {
  const snapshot = projections.getProjections(session, ['usageBilling'])
  const value = snapshot?.values?.usageBilling
  return value !== null && typeof value === 'object' ? value : {}
}

/**
 * Whether any bucket of any model holds a non-zero count.
 *
 * A conversation that was opened and closed without a model call has no
 * buckets at all, and one whose request failed may still end up at zero. Those
 * sessions are real, but they are noise in a cost list: the phone would draw a
 * row reading `¥0.000` for every empty chat.
 */
function hasUsage(totals) {
  for (const model of Object.keys(totals || {})) {
    const periods = totals[model]
    if (periods === null || typeof periods !== 'object') continue
    for (const period of ['peak', 'offPeak']) {
      const sample = periods[period]
      if (sample === null || typeof sample !== 'object') continue
      if (BUCKETS.some(key => (sample[key] ?? 0) > 0)) return true
    }
  }
  return false
}

/**
 * Mount the projection, the subtree totals route used by the desktop client,
 * and the summary route used by the bundled mobile extension. All
 * registrations are owned by this plugin's fiber, so unloading the plugin
 * removes them again.
 * @param {object} ctx - Host plugin context.
 */
export async function apply(ctx) {
  await ctx.sessionProjections.register(usageBillingProjection)

  // Cold rows serve projections only from cached checkpoints, so Sessions the
  // cache does not already cover would show no Sidebar amount until opened.
  // Every service below is optional and detected by capability, so a Host that
  // renames or removes one keeps the open-Session behaviour instead of failing.
  const cache = ctx.get('sessionProjectionCache')
  const persistence = ctx.get('sessionPersistence')
  const sessionData = ctx.get('sessionData')
  const sessions = ctx.get('sessions')
  if (cache !== undefined && persistence !== undefined && sessionData !== undefined && sessions !== undefined
    && typeof cache.write === 'function' && typeof sessionData.open === 'function'
    && typeof sessions.get === 'function'
    && typeof ctx.sessionProjections.getProjectionsFromCache === 'function') {
    ctx.effect(() => {
      const controller = new AbortController()
      void warmBillingHistory(cache, ctx.sessionProjections, persistence, sessionData, sessions, ctx.logger, controller.signal)
      return () => controller.abort()
    }, 'usage-billing: warm billing history')
  }

  const coldUsageCache = new Map()
  let usageTreeInFlight
  const readUsageTree = () => {
    if (usageTreeInFlight !== undefined) return usageTreeInFlight
    const operation = collectUsageSubtreeTotals({
      projections: ctx.sessionProjections,
      persistence,
      sessionData,
      sessions,
    }, coldUsageCache, AbortSignal.timeout(SUBTREE_READ_TIMEOUT_MS))
    const shared = operation.finally(() => {
      if (usageTreeInFlight === shared) usageTreeInFlight = undefined
    })
    usageTreeInFlight = shared
    return shared
  }
  ctx.inject(['webServer'], (scope) => {
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: SUBTREE_TOTALS_PATH,
      handler: async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405
          res.setHeader('allow', 'GET')
          res.end()
          return
        }
        try {
          const trees = await readUsageTree()
          if (trees === null) {
            sendJson(res, 200, { available: false, trees: {} })
            return
          }
          sendJson(res, 200, { available: true, trees: Object.fromEntries(trees) })
        } catch {
          sendJson(res, 500, { error: 'tree-totals-failed' })
        }
      },
    }), 'usage-billing: subtree totals route')
  })

  // Mobile extension: serve the same billing tree numbers plus the metadata
  // the phone page needs to list conversations. The route stays under
  // `/api/usage-billing/` so the App's `host.data` channel can allow it.
  ctx.inject(['webServer'], (scope) => {
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: ROUTE_SUMMARY,
      handler: async (req, res) => {
        try {
          const url = new URL(req.url || ROUTE_SUMMARY, 'http://127.0.0.1')
          const wanted = url.searchParams.get('session')
          const single = wanted !== null && wanted !== ''
          const titles = typeof ctx.get === 'function' ? ctx.get('sessionTitle') : undefined
          const live = typeof sessions?.list === 'function' ? sessions.list() : []
          const liveIds = new Set(live.map(session => String(session.id)))
          // Reuse the desktop subtree read so subagent usage (including
          // multi-level subagents) is folded into its parent conversation here
          // too. If the aggregate is unavailable, fall back to each live
          // session's own projection rather than breaking the mobile page.
          let trees = null
          try { trees = await readUsageTree() } catch { trees = null }
          const rows = []
          for (const session of live) {
            const id = String(session.id)
            if (single && wanted !== id) continue
            const parentSession = session?.header?.parentSession
              ? String(session.header.parentSession)
              : null
            const origin = session?.header?.origin ?? null
            const folded = trees !== null && trees.has(id)
            // In the standalone list a subagent's cost already appears inside
            // its parent row, so do not draw it a second time. An orphan
            // subagent (parent missing or unreadable) stays visible, and an
            // explicit `?session=<childId>` is always honored.
            if (!single && folded && origin === 'subagent' && parentSession !== null
              && trees.has(parentSession) && liveIds.has(parentSession)) continue
            const totals = folded ? trees.get(id) : totalsOf(ctx.sessionProjections, session)
            if (!single && !hasUsage(totals)) continue
            rows.push({
              id,
              title: titleOf(session, titles),
              project: projectOf(session),
              createdAt: session?.header?.createdAt ?? 0,
              parentSession,
              origin,
              totals,
            })
          }
          rows.sort((left, right) => right.createdAt - left.createdAt)
          return sendJson(res, 200, { ok: true, prices: PRICES, sessions: rows })
        } catch (error) {
          return sendJson(res, 500, {
            ok: false,
            code: 'usage-billing-failed',
            message: error instanceof Error ? error.message : '读取用量失败',
          })
        }
      },
    }), 'usage-billing: mobile summary route')
  })
}
