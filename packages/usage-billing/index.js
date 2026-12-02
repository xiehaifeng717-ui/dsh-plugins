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

/** The v2 projection definition, client-visible as `usageBilling`. */
const usageBillingProjection = {
  key: 'usageBilling',
  stateVersion: 1,
  stateSchema: identitySchema,
  init: () => ({ totals: {}, route: null, last: null }),
  apply: foldEvent,
  wire: {
    viewSchema: identitySchema,
    view: state => state.totals,
    summary: false,
  },
}

/**
 * Mount the projection. The registration is owned by this plugin's fiber, so
 * unloading the plugin removes the client view again.
 * @param {object} ctx - Host plugin context.
 */
export async function apply(ctx) {
  await ctx.sessionProjections.register(usageBillingProjection)
}
