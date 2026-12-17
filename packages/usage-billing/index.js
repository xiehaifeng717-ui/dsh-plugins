/**
 * Host half of usage-billing 2.1.2.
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

/** Required service: the session projection registry. */
export const inject = ['sessionProjections']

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
 * Mount the projection. The registration is owned by this plugin's fiber, so
 * unloading the plugin removes the client view again.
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
}
