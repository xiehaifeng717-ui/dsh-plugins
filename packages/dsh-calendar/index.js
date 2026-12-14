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
 * The plugin adds no model input and sends nothing to the network.
 */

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

/** Host state/view schema; the registry only uses this for checkpoint restore. */
const identitySchema = { parse: value => value }

/** Daily activity definition, client-visible as `tokenActivity`. */
const tokenActivityProjection = {
  key: 'tokenActivity',
  stateVersion: 1,
  stateSchema: identitySchema,
  init: (_header, inheritedEventCount) => ({
    days: {},
    last: null,
    skip: Number.isSafeInteger(inheritedEventCount) ? inheritedEventCount : 0,
  }),
  apply: foldActivity,
  wire: {
    viewSchema: identitySchema,
    view: state => state.days,
    summary: true,
  },
}

/**
 * Warm the persisted projection cache for cold Sessions.
 *
 * A Session list row serves cold projections only from cached checkpoints. A
 * Session whose log predates this projection has no `tokenActivity` row, so it
 * would be missing from the heatmap until someone opens it. This one-time
 * background pass opens each stored Session the way the Host does (the
 * `sessionData` State Map seeds the cells from the cache rows and folds the rest
 * of the log on first read) and asks `sessionProjectionCache.write` for the
 * refreshed record, which is the 0.3 replacement for the removed `coldSnapshot`
 * API. Later starts skip rows that already carry the key.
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
    let cached
    try {
      cached = projections.getProjectionsFromCache(snapshot.header, ['tokenActivity'])
    } catch {
      cached = undefined
    }
    if (cached !== undefined && cached.values?.tokenActivity !== undefined) continue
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
      logger?.warn?.(`dsh-calendar: token activity warm failed for ${String(snapshot.header.id)}`, error)
    } finally {
      if (data !== undefined) await data.close().catch(() => {})
    }
  }
  if (warmed > 0) logger?.info?.(`dsh-calendar: token activity history warmed for ${warmed} session(s)`)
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

/** `YYYY-MM-DD` for one UTC calendar date in milliseconds. */
function utcDateKey(time) {
  const date = new Date(time)
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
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
 * Read one month of Platform usage, retrying a transient failure once.
 *
 * A month is a hard unit for the year total: if it is dropped, the page shows a
 * lower number with no hint that anything is missing. One immediate retry costs
 * a few hundred milliseconds and absorbs the common dropped-connection case.
 * @param {string} origin - Platform origin.
 * @param {Record<string, string>} headers - request headers including the grant.
 * @param {number} year - Gregorian year.
 * @param {number} monthIndex - zero-based month.
 * @returns {Promise<object>} `data.biz_data` of the monthly response.
 */
async function fetchMonthUsage(origin, headers, year, monthIndex) {
  let lastError
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(
        `${origin}/api/v0/usage/amount?month=${monthIndex + 1}&year=${year}`,
        { headers, signal: AbortSignal.timeout(15_000) },
      )
      if (!response.ok) throw new Error(`platform usage HTTP ${response.status}`)
      const body = await response.json()
      if (body?.data?.biz_code !== 0) throw new Error(`platform usage biz ${String(body?.data?.biz_code)}`)
      return body.data.biz_data
    } catch (error) {
      lastError = error
      if (attempt === 0) await new Promise(resolve => { setTimeout(resolve, 400) })
    }
  }
  throw lastError
}

/** `YYYY-MM` label for one month in the 365-day window. */
function monthLabel(year, monthIndex) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`
}

/**
 * Read the account-wide daily token usage for one resolved Platform session.
 *
 * The DSH account grant is carried as `x-dsh-auth-token` (the same header the
 * account service uses); the monthly amount endpoint yields per-day token
 * buckets across every device and API key of the signed-in account. The
 * 365-day window is read one month at a time; a failed month does not discard
 * the rest of the year, but it is reported back as `partial` + `missingMonths`
 * so the page can warn instead of presenting a quietly smaller total.
 * @param {object} session - Platform session from `getPlatformSession`.
 * @returns {Promise<{source: string, days?: Record<string, number>, updatedAt?: number,
 *   partial?: boolean, missingMonths?: string[]}>}
 */
async function fetchAccountUsageFromSession(session) {
  const origin = typeof session.origin === 'string' && session.origin.length > 0
    ? session.origin
    : 'https://platform.deepseek.com'
  const headers = {
    accept: 'application/json',
    'x-client-platform': 'web',
    ...(session.requestHeaders ?? {}),
    'x-dsh-auth-token': session.token,
  }

  const today = beijingDateParts()
  const endUtc = Date.UTC(today.year, today.month, today.day)
  const startUtc = endUtc - 364 * 86_400_000
  const startKey = utcDateKey(startUtc)
  const endKey = utcDateKey(endUtc)
  const days = {}
  const months = []
  const start = new Date(startUtc)
  const end = new Date(endUtc)
  let year = start.getUTCFullYear()
  let month = start.getUTCMonth()
  while (year < end.getUTCFullYear()
    || (year === end.getUTCFullYear() && month <= end.getUTCMonth())) {
    months.push({ year, month })
    month += 1
    if (month > 11) {
      month = 0
      year += 1
    }
  }
  const results = await Promise.all(months.map(async ({ year: monthYear, month: monthIndex }) => {
    try {
      const biz = await fetchMonthUsage(origin, headers, monthYear, monthIndex)
      for (const day of biz?.days ?? []) {
        if (typeof day.date !== 'string' || day.date < startKey || day.date > endKey) continue
        let total = 0
        for (const entry of day.data ?? []) {
          for (const usage of entry.usage ?? []) {
            if (!ACCOUNT_TOKEN_TYPES.has(usage.type)) continue
            const amount = Number(usage.amount)
            if (Number.isFinite(amount)) total += amount
          }
        }
        if (total > 0) days[day.date] = (days[day.date] ?? 0) + total
      }
      return { ok: true, month: monthLabel(monthYear, monthIndex) }
    } catch {
      // Keep the other months; a single failed month is not a failed year.
      return { ok: false, month: monthLabel(monthYear, monthIndex) }
    }
  }))
  const missingMonths = results.filter(result => !result.ok).map(result => result.month)
  if (missingMonths.length === results.length) return { source: 'error' }
  return {
    source: 'account',
    days,
    updatedAt: Date.now(),
    ...(missingMonths.length > 0 ? { partial: true, missingMonths } : {}),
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
  return fetchAccountUsageFromSession(resolved.session)
}

/**
 * Serve the cached account usage payload to the page.
 *
 * The cache is keyed by the account identity (`userId`, falling back to the
 * grant token) so switching accounts inside the TTL can never serve the
 * previous account's usage.
 * @param {object} ctx - Host scope with the optional `deepseekAccount` service.
 * @param {boolean} force - bypass the cache and read the Platform again.
 * @returns {Promise<object>} account, signed-out, unavailable, or error payload.
 */
async function readAccountUsage(ctx, force = false) {
  const resolved = await resolveAccountSession(ctx)
  if (resolved.error !== undefined) return resolved.error
  const key = resolved.session.userId ?? resolved.session.token
  const now = Date.now()
  if (!force && accountUsageCache !== undefined && accountUsageCache.key === key) {
    // A partial year retries on the failure window instead of pinning the
    // smaller total for ten minutes.
    const complete = accountUsageCache.payload.source === 'account'
      && accountUsageCache.payload.partial !== true
    const ttl = complete ? ACCOUNT_SUCCESS_TTL_MS : ACCOUNT_FAILURE_TTL_MS
    if (now - accountUsageCache.at < ttl) return accountUsageCache.payload
  }
  // The calendar popover and the Token activity page mount at the same time;
  // without coalescing, one open would fan out two full year reads.
  if (!force && accountUsageInFlight !== undefined && accountUsageInFlight.key === key) {
    return accountUsageInFlight.promise
  }
  const load = (async () => {
    const payload = await fetchAccountUsageFromSession(resolved.session)
    // A transient forced-refresh failure keeps this account's last good payload;
    // a different account never inherits it.
    if (payload.source === 'error'
      && accountUsageCache !== undefined
      && accountUsageCache.key === key
      && accountUsageCache.payload.source === 'account') {
      return accountUsageCache.payload
    }
    accountUsageCache = { at: Date.now(), key, payload }
    return payload
  })()
  if (!force) {
    const entry = { key, promise: load }
    accountUsageInFlight = entry
    const clear = () => { if (accountUsageInFlight === entry) accountUsageInFlight = undefined }
    load.then(clear, clear)
  }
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
    && typeof sessions.prepare === 'function'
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
          payload = await readAccountUsage(scope, requestUrl.searchParams.get('refresh') === '1')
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
}
