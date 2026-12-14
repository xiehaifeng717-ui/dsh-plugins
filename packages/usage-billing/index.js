/**
 * Host half of usage-billing 2.0.0.
 *
 * Registers one client-visible session projection that folds every settled
 * model attempt by its completion time and its actual model:
 *
 * - `peak` / `offPeak` follow Beijing time: Monday–Friday, 09:00–12:00 and
 *   14:00–18:00 are peak; everything else (including weekends) is off-peak.
 *   Chinese statutory holidays are intentionally not modelled yet, so a
 *   weekday holiday is currently priced as peak.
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
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/**
 * Whether one completion timestamp falls in a peak window.
 *
 * Peak windows are 09:00–12:00 and 14:00–18:00 Beijing time on weekdays.
 * Statutory holidays are not excluded yet; weekends are always off-peak.
 * @param {number} time - completion time in epoch milliseconds.
 * @returns {boolean} true when the request is billed at peak rates.
 */
export function isPeak(time) {
  if (!Number.isFinite(time)) return false
  const parts = BEIJING_CLOCK.formatToParts(new Date(time))
  let weekday
  let hour = 0
  let minute = 0
  for (const part of parts) {
    if (part.type === 'weekday') weekday = part.value
    else if (part.type === 'hour') hour = Number(part.value)
    else if (part.type === 'minute') minute = Number(part.value)
  }
  if (weekday === undefined || WEEKEND.has(weekday)) return false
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
  const current = clonePeriods(totals[model])
  if (previous !== undefined) {
    if (previous.model === model) {
      applyBuckets(current[previous.period], previous.buckets, -1)
    } else {
      const restored = clonePeriods(totals[previous.model])
      applyBuckets(restored[previous.period], previous.buckets, -1)
      totals[previous.model] = restored
    }
  }
  applyBuckets(current[period], buckets, 1)
  totals[model] = current
  return { ...state, totals, last: { turn, step, model, period, buckets } }
}

/** Host state schema; the registry only uses this for checkpoint restore. */
const identitySchema = { parse: value => value }

/**
 * The v2 projection definition, client-visible as `usageBilling`.
 *
 * Deliberately **not** `summary: false`. A summary-marked projection rides
 * every Session-list row as `projectionValues[key]`, which is what lets the
 * Sidebar row badge price a Session without opening it and without one
 * projection request per row. The cost is payload size only: `view` returns
 * the already-computed `totals` object unchanged, so the Host performs no
 * extra fold per row, and a Session whose log predates this projection simply
 * has no cached state and therefore no badge (see `warmBillingHistory`).
 *
 * `stateVersion` 2 adds the inherited-prefix skip: a forked Session replays its
 * parent's prefix, and counting those events would bill the child for the whole
 * parent transcript. The bump also invalidates cached version-1 rows, whose
 * fork totals were folded without the skip, so every Session is re-folded once.
 */
export const usageBillingProjection = {
  key: 'usageBilling',
  stateVersion: 2,
  stateSchema: identitySchema,
  init: (_header, inheritedEventCount) => ({
    totals: {},
    route: null,
    last: null,
    skip: Number.isSafeInteger(inheritedEventCount) ? inheritedEventCount : 0,
  }),
  apply: foldEvent,
  wire: {
    viewSchema: identitySchema,
    view: state => state.totals,
  },
}

/**
 * Warm the persisted projection cache for cold Sessions.
 *
 * A Session-list row serves cold projections only from cached checkpoints, so a
 * Session whose log predates this projection — or whose row was written at
 * `stateVersion` 1 — carries no `usageBilling` value and the Sidebar badge stays
 * blank until someone opens that Session. This one-time background pass opens
 * each stored Session the way the Host does (the `sessionData` State Map seeds
 * the cells from the cache rows and folds the rest of the log on first read)
 * and asks `sessionProjectionCache.write` for the refreshed record, which is the
 * 0.3 replacement for the removed `coldSnapshot` API. Later starts skip rows
 * that already carry the current version.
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
    let cached
    try {
      cached = projections.getProjectionsFromCache(snapshot.header, ['usageBilling'])
    } catch {
      cached = undefined
    }
    if (cached !== undefined && cached.values?.usageBilling !== undefined) continue
    let data
    try {
      data = await sessionData.open(snapshot.header.id, { mode: 'write', signal })
      // Preparing the Session folds every registered state to the log end; the
      // cache then stores that cut. The Session is never entered or announced,
      // so this pass cannot make a cold Session live.
      const session = sessions.prepare(data, { mode: 'restore' })
      await data.flush()
      await cache.write(session)
      warmed += 1
    } catch (error) {
      if (signal.aborted) return
      logger?.warn?.(`usage-billing: warm failed for ${String(snapshot.header.id)}`, error)
    } finally {
      if (data !== undefined) await data.close().catch(() => {})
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
    && typeof sessions.prepare === 'function'
    && typeof ctx.sessionProjections.getProjectionsFromCache === 'function') {
    ctx.effect(() => {
      const controller = new AbortController()
      void warmBillingHistory(cache, ctx.sessionProjections, persistence, sessionData, sessions, ctx.logger, controller.signal)
      return () => controller.abort()
    }, 'usage-billing: warm billing history')
  }
}
