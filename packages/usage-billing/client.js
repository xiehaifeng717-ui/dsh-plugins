/* Token usage dialog with a model-aware, peak/off-peak RMB/USD billing column.
 *
 * The composer's built-in usage pill is a `conversation.composer.dock` list
 * entry with the id `usage`. This module registers the same id at a lower
 * priority so it shadows that cell (the slot core rejects a same-priority
 * duplicate), and owns the whole pill: the compact reading, the click-open
 * dialog, and the billing column.
 *
 * Every figure comes from the Host `usageBilling` projection, which folds
 * each settled model attempt by its completion time and its actual model.
 * The client owns the price tables and the currency switch; it adds no
 * requests, tools, or data. A legacy `tokenUsage` fallback keeps the entry
 * usable when an older Host half is mounted.
 */

window.__ModuleLoader__.load({
  id: '@xiehaifeng717-ui/usage-billing',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')
    const { useEffect, useLayoutEffect, useMemo, useRef, useState } = React
    const h = React.createElement
    const NS = 'usage-billing'
    const SUBTREE_TOTALS_URL = '/usage-billing/subtree-totals'

    /**
     * Published DeepSeek prices per 1M tokens, keyed by model then currency and
     * period. Peak rates are exactly double the off-peak rates. Update a model
     * here (or add one) to follow a price change; unknown models use the
     * `deepseek-flash` table so a session still renders a number.
     */
    const PRICES = {
      'deepseek-flash': {
        cny: {
          peak: { hit: 0.04, miss: 2, output: 8 },
          offPeak: { hit: 0.02, miss: 1, output: 4 },
        },
        usd: {
          peak: { hit: 0.006, miss: 0.3, output: 1.2 },
          offPeak: { hit: 0.003, miss: 0.15, output: 0.6 },
        },
      },
      'deepseek-v4-pro': {
        cny: {
          peak: { hit: 0.3, miss: 9, output: 27 },
          offPeak: { hit: 0.15, miss: 4.5, output: 13.5 },
        },
        usd: {
          peak: { hit: 0.044, miss: 1.32, output: 3.96 },
          offPeak: { hit: 0.022, miss: 0.66, output: 1.98 },
        },
      },
    }

    /** Legacy model ids that still resolve to a current price table. */
    const MODEL_ALIASES = {
      'deepseek-v4-flash': 'deepseek-flash',
      'deepseek-v4-flash-vision-exp': 'deepseek-flash',
      'deepseek-v4-pro-0813': 'deepseek-v4-pro',
    }

    /** Symbols shown by the currency switch and the cost column. */
    const SYMBOLS = { cny: '¥', usd: '$' }

    /** Beijing-time weekday labels used by `Intl` with the `en-US` locale. */
    const WEEKEND = new Set(['Sat', 'Sun'])

    /** Must stay in sync with the Host holiday list. */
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

    const CSS = [
      '.dsu-anchor{display:inline-flex;min-width:0;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px))}',
      '.dsu-pill{display:inline-flex;align-items:center;gap:6px;box-sizing:border-box;max-width:100%;padding:1px 8px;border:none;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-variant-numeric:tabular-nums;line-height:inherit;white-space:nowrap}',
      '.dsu-pill svg{width:14px;height:14px;flex:none}',
      'button.dsu-pill{cursor:pointer}',
      'button.dsu-pill[aria-expanded="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}',
      '@media (hover:hover){button.dsu-pill:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}}',
      '.dsu-label{min-width:0;overflow:hidden;text-overflow:ellipsis}',
      '.dsu-sep{color:var(--dsw-alias-separator-primary);margin:0 6px}',
      '.dsu-panel{position:fixed;z-index:1100;box-sizing:border-box;width:340px;max-width:calc(100vw - 24px);padding:16px;border:0;border-radius:var(--dsw-radius-lg);background:var(--dsw-specific-menu);backdrop-filter:var(--dsw-menu-backdrop-filter);box-shadow:var(--dsw-elevation-prominent);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);cursor:default;max-height:calc(100dvh - 12px - max(12px,var(--dsh-frame-overlay-top,12px)));overflow-x:hidden;overflow-y:auto;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2);margin:0}',
      '.dsu-panel:focus{outline:none}',
      '.dsu-head{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin-bottom:8px;color:var(--dsw-alias-label-primary);font-weight:500}',
      '.dsu-head-label{display:inline-flex;align-items:center;gap:6px;min-width:0;white-space:nowrap}',
      '.dsu-head-label svg{width:14px;height:14px;flex:none}',
      '.dsu-head-values{display:inline-flex;align-items:center;gap:10px;margin-left:auto;font-variant-numeric:tabular-nums;white-space:nowrap}',
      '.dsu-head-tokens{color:var(--dsw-alias-label-secondary);font-weight:400}',
      '.dsu-head-cost{color:var(--dsw-alias-label-primary)}',
      '.dsu-switch{display:inline-flex;align-items:center;box-sizing:border-box;padding:1px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:10px;line-height:14px;font-weight:400;cursor:pointer}',
      '.dsu-switch span{min-width:18px;padding:0 3px;border-radius:999px;text-align:center}',
      '.dsu-switch span[data-active="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
      '.dsu-rule{margin-bottom:10px;border-top:0.5px solid var(--dsw-alias-border-l2)}',
      '.dsu-rows{display:grid;grid-template-columns:minmax(76px,1fr) max-content max-content;gap:6px 14px;margin:0;color:var(--dsw-alias-label-tertiary)}',
      '.dsu-rows dt,.dsu-rows dd{min-width:0;margin:0}',
      '.dsu-rows dd{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}',
      '.dsu-tokens{color:var(--dsw-alias-label-secondary)}',
      '.dsu-cost{color:var(--dsw-alias-label-secondary);min-width:52px}',
      '.dsu-split{display:flex;align-items:center;gap:6px;margin-top:10px;padding-top:8px;border-top:0.5px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;white-space:nowrap}',
      // Sidebar Session-row badge. The slot is documented as non-interactive, so
      // it must not swallow the row's own click; the muted colour keeps it out
      // of the title's reading order.
      '.dsu-row-cost{pointer-events:none;color:var(--dsw-alias-label-tertiary);font-size:calc(var(--dsh-content-font-size-secondary,13px) - 3px);font-variant-numeric:tabular-nums;white-space:nowrap}',
      '.dsu-row-hover{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}',
    ].join('\n')

    const ICON = h('svg', {
      viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true, focusable: 'false',
    },
    h('ellipse', {
      cx: 8, cy: 4.2, rx: 4.8, ry: 2, fill: 'none', stroke: 'currentColor', strokeWidth: 1.2,
    }),
    h('path', {
      d: 'M3.2 4.2v3.6c0 1.1 2.15 2 4.8 2s4.8-.9 4.8-2V4.2',
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round',
    }),
    h('path', {
      d: 'M3.2 7.8v3.6c0 1.1 2.15 2 4.8 2s4.8-.9 4.8-2V7.8',
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round',
    }))

    /** Shared Host subtree totals, fetched once for every sidebar badge/pill. */
    let treeTotalsStore = null
    const EMPTY_TREE_TOTALS = Object.freeze({ trees: null })

    function subscribeTreeTotals(listener) {
      return treeTotalsStore === null ? () => {} : treeTotalsStore.subscribe(listener)
    }

    function getTreeTotalsSnapshot() {
      return treeTotalsStore === null ? EMPTY_TREE_TOTALS : treeTotalsStore.getSnapshot()
    }

    function useSubtreeTotals() {
      return React.useSyncExternalStore(subscribeTreeTotals, getTreeTotalsSnapshot, getTreeTotalsSnapshot)
    }

    /**
     * Poll the Host's aggregated views while at least one consumer is mounted.
     * Running Sessions refresh quickly; idle lists refresh slowly. A failed
     * refresh drops the aggregate so callers use the live own projection.
     * @param {object} sessions - the sessions Client service.
     * @returns {{subscribe: Function, getSnapshot: Function, dispose: Function}} store.
     */
    function createTreeTotalsStore(sessions) {
      let stopped = true
      let timer
      let inFlight = false
      let dirty = false
      let lastFetchAt = 0
      let listUnsubscribe
      let snapshot = EMPTY_TREE_TOTALS
      const listeners = new Set()
      const hasRunning = () => {
        try {
          const rows = sessions?.list?.getSnapshot()?.byId ?? {}
          return Object.values(rows).some(row => row?.running === true)
        } catch {
          return false
        }
      }
      const emit = () => {
        for (const listener of [...listeners]) listener()
      }
      const schedule = (delay) => {
        if (timer !== undefined) clearTimeout(timer)
        timer = setTimeout(() => {
          timer = undefined
          void poll()
        }, delay)
      }
      const poll = async () => {
        if (stopped || inFlight) return
        inFlight = true
        dirty = false
        lastFetchAt = Date.now()
        try {
          const signal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
            ? AbortSignal.timeout(30000)
            : undefined
          const response = await fetch(SUBTREE_TOTALS_URL, {
            credentials: 'same-origin',
            cache: 'no-store',
            ...(signal === undefined ? {} : { signal }),
          })
          if (!response.ok) throw new Error(String(response.status))
          const payload = await response.json()
          if (stopped) return
          if (payload?.available === true && payload.trees !== null
            && typeof payload.trees === 'object' && !Array.isArray(payload.trees)) {
            snapshot = { trees: payload.trees }
            emit()
          } else if (snapshot.trees !== null) {
            snapshot = EMPTY_TREE_TOTALS
            emit()
          }
        } catch {
          if (!stopped && snapshot.trees !== null) {
            snapshot = EMPTY_TREE_TOTALS
            emit()
          }
        } finally {
          inFlight = false
          if (!stopped) {
            if (dirty) schedule(Math.max(100, 500 - (Date.now() - lastFetchAt)))
            else schedule(hasRunning() ? 1500 : 15000)
          }
        }
      }
      const onListChange = () => {
        if (stopped) return
        dirty = true
        if (inFlight) return
        const since = Date.now() - lastFetchAt
        if (since < 500) {
          schedule(500 - since)
          return
        }
        if (timer !== undefined) clearTimeout(timer)
        void poll()
      }
      const subscribe = (listener) => {
        listeners.add(listener)
        if (listeners.size === 1) {
          stopped = false
          try {
            const dispose = sessions?.list?.subscribe?.(onListChange)
            if (typeof dispose === 'function') listUnsubscribe = dispose
          } catch { /* polling still works without list notifications */ }
          void poll()
        }
        return () => {
          listeners.delete(listener)
          if (listeners.size > 0) return
          stopped = true
          if (timer !== undefined) {
            clearTimeout(timer)
            timer = undefined
          }
          try { listUnsubscribe?.() } catch { /* already disposed */ }
          listUnsubscribe = undefined
        }
      }
      return {
        subscribe,
        getSnapshot: () => snapshot,
        dispose() {
          stopped = true
          if (timer !== undefined) {
            clearTimeout(timer)
            timer = undefined
          }
          try { listUnsubscribe?.() } catch { /* already disposed */ }
          listUnsubscribe = undefined
          listeners.clear()
        },
      }
    }

    /**
     * Exact token count with the locale's digit grouping.
     * @param {number} value - non-negative token count.
     * @param {(key: string, params?: object) => string} t - bound locale seat.
     * @returns {string} grouped integer text.
     */
    function formatExact(value, t) {
      const digits = String(Math.max(0, Math.round(value)))
      const groups = []
      for (let end = digits.length; end > 0; end -= 3) {
        groups.unshift(digits.slice(Math.max(0, end - 3), end))
      }
      return groups.join(t('number.groupSeparator'))
    }

    /**
     * Compact token count: 517 / 12.2K / 517K / 1.2M.
     * @param {number} value - non-negative token count.
     * @param {(key: string, params?: object) => string} t - bound locale seat.
     * @returns {string} compact text.
     */
    function formatCompact(value, t) {
      const scaled = candidate => (candidate >= 100
        ? String(Math.round(candidate))
        : String(Math.round(candidate * 10) / 10))
      if (value < 1_000) return String(Math.round(value))
      if (value < 1_000_000) return t('number.thousand', { value: scaled(value / 1_000) })
      return t('number.million', { value: scaled(value / 1_000_000) })
    }

    /**
     * Cache-hit share that never rounds a partial hit up to 100%.
     * @param {number} cacheReadTokens - prompt tokens served from cache.
     * @param {number} promptTokens - all billed prompt tokens.
     * @returns {string | null} percentage text, or null without prompt input.
     */
    function cacheHitPercent(cacheReadTokens, promptTokens) {
      if (promptTokens <= 0) return null
      if (cacheReadTokens >= promptTokens) return '100'
      const read = BigInt(Math.max(0, Math.floor(cacheReadTokens)))
      const prompt = BigInt(Math.floor(promptTokens))
      for (let places = 0; places <= 4; places += 1) {
        const factor = 10 ** places
        const scale = BigInt(factor)
        // Integer round-half-up: avoids 57.49999999999999 rounding down to 57.
        const rounded = (read * 100n * scale + prompt / 2n) / prompt
        if (rounded < 100n * scale) {
          const value = Number(rounded) / factor
          return places === 0 ? String(value) : value.toFixed(places).replace(/0+$/, '').replace(/\.$/, '')
        }
      }
      return '99.9999'
    }

    /**
     * Money text with the guard currency symbol.
     * @param {number} value - amount in the active currency.
     * @param {'cny' | 'usd'} currency - active currency.
     * @returns {string} display amount.
     */
    function formatMoney(value, currency) {
      const symbol = SYMBOLS[currency]
      const absolute = Math.abs(value)
      if (!Number.isFinite(value)) return symbol + '—'
      if (absolute === 0) return symbol + '0.00'
      if (absolute < 0.0001) return `${symbol}<0.0001`
      if (absolute >= 0.01) return symbol + value.toFixed(2)
      return symbol + value.toFixed(4)
    }

    /** Reused formatter: the browser may run in any timezone, billing is Beijing time. */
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
     * Whether one completion timestamp falls in a peak window. Mirrors the Host
     * classifier; used only by the legacy `tokenUsage` fallback.
     * @param {number} time - completion time in epoch milliseconds.
     * @returns {boolean} true for Beijing weekday 09:00–12:00 / 14:00–18:00.
     */
    function isPeak(time) {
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

    /**
     * Resolve one model id to its price table, falling back to Flash for
     * unknown or legacy ids.
     * @param {string} model - provider model id from the projection.
     * @returns {object} currency → period → per-1M-token prices.
     */
    function priceFor(model) {
      if (Object.prototype.hasOwnProperty.call(PRICES, model)) return PRICES[model]
      const alias = Object.prototype.hasOwnProperty.call(MODEL_ALIASES, model)
        ? MODEL_ALIASES[model]
        : undefined
      return alias !== undefined && Object.prototype.hasOwnProperty.call(PRICES, alias)
        ? PRICES[alias]
        : PRICES['deepseek-flash']
    }

    /** Whether a model has its own (or an aliased) published price table. */
    function isKnownModel(model) {
      if (Object.prototype.hasOwnProperty.call(PRICES, model)) return true
      return Object.prototype.hasOwnProperty.call(MODEL_ALIASES, model)
        && Object.prototype.hasOwnProperty.call(PRICES, MODEL_ALIASES[model])
    }

    /**
     * Choose the model-aware projection, or synthesize a single-period view
     * from the legacy `tokenUsage` projection when the Host half is older.
     * @param {object | undefined} billing - `usageBilling` projection value.
     * @param {object | undefined} legacy - `tokenUsage` projection value.
     * @returns {{view: object | undefined, fallback: boolean}} the view and
     *   whether it is the coarse legacy estimate.
     */
    function viewOf(billing, legacy) {
      // An empty object is a valid value (a forked Session with no own usage),
      // not a missing projection. Only a missing/non-object value falls back.
      if (billing !== undefined && billing !== null && typeof billing === 'object') {
        return { view: billing, fallback: false }
      }
      if (legacy === undefined) return { view: undefined, fallback: false }
      return {
        view: { 'deepseek-flash': { [isPeak(Date.now()) ? 'peak' : 'offPeak']: legacy } },
        fallback: true,
      }
    }

    /**
     * Aggregate one model-aware view into display buckets and money costs.
     * Each model/period pair uses its own rate; cache writes are billed at the
     * miss rate, as the provider does.
     * @param {object} view - model → `{ peak, offPeak }` bucket view.
     * @param {'cny' | 'usd'} currency - active currency.
     * @returns {object} summed buckets, per-row costs, period split, and models.
     */
    function costsFromView(view, currency) {
      const buckets = {
        uncachedInputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0,
      }
      const cost = {
        uncached: 0, cacheRead: 0, cacheWrite: 0, output: 0, peak: 0, offPeak: 0, total: 0,
      }
      const models = []
      const unknownModels = []
      for (const model of Object.keys(view ?? {})) {
        const periods = view[model]
        if (periods === null || typeof periods !== 'object') continue
        models.push(model)
        if (!isKnownModel(model)) unknownModels.push(model)
        const table = priceFor(model)[currency]
        for (const period of ['peak', 'offPeak']) {
          const sample = periods[period]
          if (sample === null || typeof sample !== 'object') continue
          const rate = table[period]
          const uncached = (sample.uncachedInputTokens ?? 0) * rate.miss / 1_000_000
          const cacheRead = (sample.cacheReadTokens ?? 0) * rate.hit / 1_000_000
          const cacheWrite = (sample.cacheWriteTokens ?? 0) * rate.miss / 1_000_000
          const output = (sample.outputTokens ?? 0) * rate.output / 1_000_000
          cost.uncached += uncached
          cost.cacheRead += cacheRead
          cost.cacheWrite += cacheWrite
          cost.output += output
          cost[period] += uncached + cacheRead + cacheWrite + output
          buckets.uncachedInputTokens += sample.uncachedInputTokens ?? 0
          buckets.cacheReadTokens += sample.cacheReadTokens ?? 0
          buckets.cacheWriteTokens += sample.cacheWriteTokens ?? 0
          buckets.outputTokens += sample.outputTokens ?? 0
        }
      }
      cost.total = cost.peak + cost.offPeak
      return { buckets, cost, models, unknownModels }
    }

    /** Observe the Chat performance-detail preference; detailed when unavailable. */
    function createModeStore(form) {
      let mode = 'detailed'
      const listeners = new Set()
      const adopt = () => {
        let next
        try { next = form?.getSnapshot()?.value?.performanceUsage } catch { next = undefined }
        if ((next === 'compact' || next === 'detailed') && next !== mode) {
          mode = next
          for (const listener of [...listeners]) listener()
        }
      }
      let unsubscribe
      if (form !== undefined && typeof form.subscribe === 'function') {
        try { unsubscribe = form.subscribe(adopt) } catch { unsubscribe = undefined }
      }
      adopt()
      return {
        snapshot: {
          getSnapshot: () => mode,
          subscribe(listener) {
            listeners.add(listener)
            return () => { listeners.delete(listener) }
          },
        },
        dispose() {
          if (typeof unsubscribe === 'function') unsubscribe()
          listeners.clear()
        },
      }
    }

    /**
     * Observe the Session catalog's list snapshot.
     *
     * The badge needs every row's summary projections, not just the open one,
     * so it reads `sessions.list` (which carries `projectionValues` for catalog
     * rows) instead of the per-Session `useProjection` seat. Subscribing is
     * best-effort: a snapshot that cannot be subscribed to still renders its
     * current value instead of failing the slot, and a React build without
     * `useSyncExternalStore` falls back to an effect-driven re-render.
     * @param {object | undefined} list - the `sessions.list` observable snapshot.
     * @returns {object | undefined} the current list state.
     */
    function useSessionList(list) {
      const subscribe = useMemo(() => (listener) => {
        if (typeof list?.subscribe !== 'function') return () => {}
        try {
          const dispose = list.subscribe(listener)
          return typeof dispose === 'function' ? dispose : () => {}
        } catch {
          return () => {}
        }
      }, [list])
      const read = useMemo(() => () => {
        try { return list?.getSnapshot() } catch { return undefined }
      }, [list])
      return React.useSyncExternalStore(subscribe, read, read)
    }

    /**
     * Re-pull the Session list while the Host is still warming cold checkpoints.
     *
     * The Host folds missing `usageBilling` rows in the background at startup,
     * so the first list pull can land before those values exist and the badge
     * would stay blank until some unrelated activity refreshed the list. This
     * polls a bounded number of times and stops as soon as every live row
     * carries the projection, so a fully warm start costs one extra call.
     * @param {object | undefined} sessions - the `sessions` Client service.
     * @returns {() => void} cancellation.
     */
    function startListWarmPoll(sessions) {
      const MAX_MS = 120000
      const started = Date.now()
      let delay = 2000
      let handle
      const stop = () => {
        if (handle !== undefined) {
          clearTimeout(handle)
          handle = undefined
        }
      }
      /** Whether any listed non-blank row still lacks the projection. */
      const pending = () => {
        let state
        try { state = sessions?.list?.getSnapshot() } catch { return true }
        const ids = state?.ids
        if (!Array.isArray(ids) || ids.length === 0) return true
        return ids.some((id) => {
          const row = state.byId?.[id]
          return row !== undefined && row.blank !== true
            && row.projectionValues?.usageBilling === undefined
        })
      }
      const tick = () => {
        handle = undefined
        if (Date.now() - started > MAX_MS || !pending()) return
        try { Promise.resolve(sessions?.refresh?.()).catch(() => {}) } catch { /* retried on the next tick */ }
        handle = setTimeout(tick, delay)
        delay = Math.min(Math.round(delay * 1.5), 15000)
      }
      handle = setTimeout(tick, delay)
      return stop
    }

    /** Close the portaled panel on Escape, an outside pointerdown, or an outside click. */
    function useDismiss(rootRef, panelRef, open, setOpen) {
      useEffect(() => {
        if (!open) return undefined
        const inside = event => (rootRef.current?.contains(event.target) === true)
          || (panelRef.current?.contains(event.target) === true)
        const onPointerDown = event => { if (!inside(event)) setOpen(false) }
        const onClick = event => { if (!inside(event)) setOpen(false) }
        const onKeyDown = event => { if (event.key === 'Escape') setOpen(false) }
        document.addEventListener('pointerdown', onPointerDown)
        document.addEventListener('click', onClick, true)
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown)
          document.removeEventListener('click', onClick, true)
          document.removeEventListener('keydown', onKeyDown)
        }
      }, [open, panelRef, rootRef, setOpen])
    }

    /** A static reading: cache hit only, with the full text as its title. */
    function PlainPill({ text }) {
      return h('span', { className: 'dsu-anchor', 'data-composer-stat': 'usage' },
        h('span', { className: 'dsu-pill', title: text },
          ICON,
          h('span', { className: 'dsu-label' }, text)))
    }

    /** Gap between the trigger and the panel, and the viewport inset. */
    const PANEL_GAP = 8
    const PANEL_MARGIN = 12

    /**
     * Keep the portaled panel pinned to its trigger from measured rectangles.
     * CSS anchor positioning re-resolves on composer layout changes and falls
     * back to a viewport corner when a permission takeover hides the anchor, so
     * the panel is positioned here instead: above the pill when it fits, below
     * otherwise, clamped inside the viewport, and never moved by unrelated
     * transcript or streaming updates.
     */
    function useAnchoredPosition(rootRef, panelRef, open) {
      useLayoutEffect(() => {
        if (!open) return undefined
        let frame = 0
        let lastLeft = null
        let lastTop = null
        const place = () => {
          frame = 0
          const anchor = rootRef.current
          const panel = panelRef.current
          if (anchor !== null && panel !== null) {
            const rect = anchor.getBoundingClientRect()
            // A hidden trigger (permission takeover) must not drag the panel
            // anywhere: keep the last measured position.
            if (rect.width > 0 || rect.height > 0) {
              const width = panel.offsetWidth
              const height = panel.offsetHeight
              const viewportWidth = window.innerWidth
              const viewportHeight = window.innerHeight
              const left = Math.max(
                PANEL_MARGIN,
                Math.min(rect.left, viewportWidth - PANEL_MARGIN - width),
              )
              let top = rect.top - PANEL_GAP - height
              if (top < PANEL_MARGIN) top = rect.bottom + PANEL_GAP
              if (top + height > viewportHeight - PANEL_MARGIN) {
                top = Math.max(PANEL_MARGIN, viewportHeight - PANEL_MARGIN - height)
              }
              const roundedLeft = Math.round(left)
              const roundedTop = Math.round(top)
              if (roundedLeft !== lastLeft || roundedTop !== lastTop) {
                lastLeft = roundedLeft
                lastTop = roundedTop
                panel.style.left = `${roundedLeft}px`
                panel.style.top = `${roundedTop}px`
              }
            }
          }
        }
        const schedule = () => {
          if (frame === 0) frame = window.requestAnimationFrame(place)
        }
        // Place synchronously so the first paint already sits above the pill,
        // then measure only when the viewport or either element changes.
        place()
        const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null
        if (observer !== null) {
          if (rootRef.current !== null) observer.observe(rootRef.current)
          if (panelRef.current !== null) observer.observe(panelRef.current)
        }
        window.addEventListener('resize', schedule)
        window.addEventListener('scroll', schedule, true)
        return () => {
          if (frame !== 0) window.cancelAnimationFrame(frame)
          observer?.disconnect()
          window.removeEventListener('resize', schedule)
          window.removeEventListener('scroll', schedule, true)
        }
      }, [open, panelRef, rootRef])
    }

    /** The click-open dialog pill with the billing column and currency switch. */
    function DialogPill({ billing, fallback, cacheHit, total, t }) {
      const [open, setOpen] = useState(false)
      const [currency, setCurrency] = useState('cny')
      const rootRef = useRef(null)
      const panelRef = useRef(null)
      useDismiss(rootRef, panelRef, open, setOpen)
      useAnchoredPosition(rootRef, panelRef, open)
      useEffect(() => {
        if (!open) return undefined
        const previous = document.activeElement
        panelRef.current?.focus()
        return () => {
          if (previous !== null && typeof previous.focus === 'function' && previous.isConnected !== false) {
            previous.focus()
          }
        }
      }, [open])

      const { buckets, cost, models, unknownModels } = costsFromView(billing, currency)
      const usd = currency === 'usd'
      const totalText = t('count', { count: formatCompact(total, t) })
      const cacheHitText = cacheHit === null ? null : t('cacheHit.text', { percent: cacheHit })
      const reading = cacheHitText === null ? totalText : `${totalText} · ${cacheHitText}`
      const countText = value => t('count', { count: formatExact(value, t) })
      const pricingNote = fallback
        ? t('pricing.fallback')
        : unknownModels.length > 0
          ? t('pricing.unknown', { models: unknownModels.join(' / ') })
          : t('pricing.note', {
            models: models.length > 0 ? models.join(' / ') : t('model.none'),
          })

      const label = h('span', { className: 'dsu-label' },
        totalText,
        cacheHitText !== null && h('span', { className: 'dsu-sep', 'aria-hidden': true }, '·'),
        cacheHitText)

      const trigger = h('button', {
        type: 'button',
        className: 'dsu-pill',
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
        'aria-label': reading,
        title: reading,
        onClick: () => { setOpen(!open) },
      }, ICON, label)

      const switchButton = h('button', {
        type: 'button',
        className: 'dsu-switch',
        role: 'switch',
        'aria-checked': usd,
        'aria-label': t(usd ? 'switch.toCny' : 'switch.toUsd'),
        title: t('switch.title'),
        onClick: () => { setCurrency(usd ? 'cny' : 'usd') },
      },
      h('span', { 'data-active': !usd, 'aria-hidden': true }, '¥'),
      h('span', { 'data-active': usd, 'aria-hidden': true }, '$'))

      const head = h('div', { className: 'dsu-head' },
        h('span', { className: 'dsu-head-label' }, ICON, t('title')),
        h('span', { className: 'dsu-head-values' },
          h('span', { className: 'dsu-head-tokens' }, countText(total)),
          h('span', { className: 'dsu-head-cost', title: pricingNote }, formatMoney(cost.total, currency)),
          switchButton))

      const rows = []
      if (cacheHit !== null) {
        rows.push(h(React.Fragment, { key: 'hit' },
          h('dt', null, t('cacheHit')),
          h('dd', { className: 'dsu-tokens' }, `${cacheHit}%`),
          h('dd', { className: 'dsu-cost', 'aria-hidden': true })))
      }
      rows.push(h(React.Fragment, { key: 'input' },
        h('dt', null, t('input')),
        h('dd', { className: 'dsu-tokens' }, countText(buckets.uncachedInputTokens)),
        h('dd', { className: 'dsu-cost' }, formatMoney(cost.uncached, currency))))
      rows.push(h(React.Fragment, { key: 'cacheRead' },
        h('dt', null, t('cacheRead')),
        h('dd', { className: 'dsu-tokens' }, countText(buckets.cacheReadTokens)),
        h('dd', { className: 'dsu-cost' }, formatMoney(cost.cacheRead, currency))))
      if (buckets.cacheWriteTokens !== 0) {
        rows.push(h(React.Fragment, { key: 'cacheWrite' },
          h('dt', null, t('cacheWrite')),
          h('dd', { className: 'dsu-tokens' }, countText(buckets.cacheWriteTokens)),
          h('dd', { className: 'dsu-cost' }, formatMoney(cost.cacheWrite, currency))))
      }
      rows.push(h(React.Fragment, { key: 'output' },
        h('dt', null, t('output')),
        h('dd', { className: 'dsu-tokens' }, countText(buckets.outputTokens)),
        h('dd', { className: 'dsu-cost' }, formatMoney(cost.output, currency))))

      const split = fallback
        ? h('div', { className: 'dsu-split', title: pricingNote }, t('split.fallback'))
        : h('div', {
          className: 'dsu-split',
          title: pricingNote,
        },
        h('span', null, `${t('split.peak')} ${formatMoney(cost.peak, currency)}`),
        h('span', { className: 'dsu-sep', 'aria-hidden': true }, '·'),
        h('span', null, `${t('split.offPeak')} ${formatMoney(cost.offPeak, currency)}`))

      const panel = h('div', {
        ref: panelRef,
        className: 'dsu-panel',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': t('title'),
        tabIndex: -1,
      },
      head,
      h('div', { className: 'dsu-rule', 'aria-hidden': true }),
      h('dl', { className: 'dsu-rows' }, rows),
      split)

      return h('span', {
        ref: rootRef, className: 'dsu-anchor', 'data-composer-stat': 'usage',
      },
      trigger,
        open && createPortal(panel, document.body))
    }

    /** The composer usage entry: compact reading, or the detailed dialog. */
    function UsageBillingPill(props) {
      const { useProjection, t } = props
      const mode = typeof props.usePerformanceUsage === 'function'
        ? props.usePerformanceUsage(value => value)
        : 'detailed'
      // The v2 Host projection is model- and period-aware; the legacy token
      // projection keeps the entry usable if an older Host half is mounted.
      const billing = useProjection('usageBilling')
      const legacy = useProjection('tokenUsage')
      const subtree = useSubtreeTotals()
      const aggregated = subtree.trees !== null && typeof props.sessionId === 'string'
        && Object.prototype.hasOwnProperty.call(subtree.trees, props.sessionId)
        ? subtree.trees[props.sessionId]
        : undefined
      const { view, fallback } = viewOf(aggregated ?? billing, legacy)
      if (view === undefined) return null
      const { buckets } = costsFromView(view, 'cny')
      const billedInput = buckets.uncachedInputTokens + buckets.cacheReadTokens + buckets.cacheWriteTokens
      if (billedInput === 0 && buckets.outputTokens === 0) return null
      const cacheHit = cacheHitPercent(buckets.cacheReadTokens, billedInput)
      if (mode === 'compact') {
        return cacheHit === null
          ? null
          : h(PlainPill, { text: t('cacheHit.text', { percent: cacheHit }) })
      }
      return h(DialogPill, {
        billing: view,
        fallback,
        cacheHit,
        total: billedInput + buckets.outputTokens,
        t,
      })
    }

    const zh = {
      'title': 'Token 用量',
      'cacheHit': '缓存命中',
      'cacheHit.text': '缓存命中 {percent}%',
      'input': '未缓存输入',
      'cacheRead': '缓存读取',
      'cacheWrite': '缓存写入',
      'output': '输出',
      'count': '{count} tok',
      'number.groupSeparator': ',',
      'number.thousand': '{value}K',
      'number.million': '{value}M',
      'switch.toUsd': '切换为美元显示',
      'switch.toCny': '切换为人民币显示',
      'switch.title': '按实际模型的峰谷单价估算；点击切换人民币 / 美元',
      'pricing.note': '按 {models} 的峰谷单价估算；峰时为北京时间周一至周五 09:00–12:00、14:00–18:00（不含已发布的法定节假日）',
      'pricing.fallback': '旧版 Host 投影：按 deepseek-flash 当前时段估算，等待新投影',
      'pricing.unknown': '模型 {models} 未内置价目，以下金额按 deepseek-flash 估算',
      'split.peak': '峰时',
      'split.offPeak': '谷时',
      'split.fallback': '旧投影：当前时段估算',
      'model.none': '未知模型',
      'badge.title': '本会话预计花费 {cost}（按峰谷单价估算）',
      'badge.title.unknown': '本会话预计花费 {cost}（含未内置价目模型，按 deepseek-flash 估算）',
    }

    const en = {
      'title': 'Token usage',
      'cacheHit': 'Cache hit',
      'cacheHit.text': 'Cache hit {percent}%',
      'input': 'Uncached input',
      'cacheRead': 'Cached input',
      'cacheWrite': 'Cache write',
      'output': 'Output',
      'count': '{count} tok',
      'number.groupSeparator': ',',
      'number.thousand': '{value}K',
      'number.million': '{value}M',
      'switch.toUsd': 'Show amounts in US dollars',
      'switch.toCny': 'Show amounts in Chinese yuan',
      'switch.title': 'Estimated with each request model’s peak/off-peak rates; switch between CNY and USD',
      'pricing.note': 'Estimated with {models} peak/off-peak rates; peak is Beijing time Mon–Fri 09:00–12:00 and 14:00–18:00 (published public holidays excluded)',
      'pricing.fallback': 'Legacy Host projection: estimated with deepseek-flash at the current window while the new projection loads',
      'pricing.unknown': 'No built-in price for {models}; amounts below are estimated with deepseek-flash',
      'split.peak': 'Peak',
      'split.offPeak': 'Off-peak',
      'split.fallback': 'Legacy projection: current-window estimate',
      'model.none': 'Unknown model',
      'badge.title': 'Estimated spend for this session: {cost} (peak/off-peak rates)',
      'badge.title.unknown': 'Estimated spend for this session: {cost} (includes models without a built-in price, estimated with deepseek-flash)',
    }

    /**
     * One sidebar spend entry. The trailing variant is the compact amount; the
     * hover-card variant is rendered only while the row's hover card is open.
     */
    function SessionCostBadge(props) {
      const t = typeof props.t === 'function'
        ? props.t
        : (_key, params) => (params?.cost ?? '')
      const state = useSessionList(props.list)
      const billing = state?.byId?.[props.sessionId]?.projectionValues?.usageBilling
      const subtree = useSubtreeTotals()
      const aggregated = subtree.trees !== null
        && Object.prototype.hasOwnProperty.call(subtree.trees, props.sessionId)
        ? subtree.trees[props.sessionId]
        : undefined
      const { view } = viewOf(aggregated ?? billing, undefined)
      if (view === undefined) return null
      const { cost, unknownModels } = costsFromView(view, 'cny')
      if (!(cost.total > 0)) return null
      const money = formatMoney(cost.total, 'cny')
      const hover = props.variant === 'hover'
      const title = t(unknownModels.length > 0 ? 'badge.title.unknown' : 'badge.title', { cost: money })
      return h('span', hover
        ? { className: 'dsu-row-hover' }
        : { className: 'dsu-row-cost', 'aria-label': title }, hover ? title : money)
    }

    return {
      inject: ['slots', 'locale', 'sessions'],
      apply(ctx) {
        const style = document.createElement('style')
        style.dataset.dshPlugin = NS
        style.textContent = CSS
        ctx.effect(() => {
          document.head.append(style)
          return () => { style.remove() }
        }, 'usage-billing: styles')

        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'usage-billing: dictionaries')

        let form
        try { form = ctx.get('configForms')?.get('ui-chat') } catch { form = undefined }
        const modeStore = createModeStore(form)
        ctx.effect(() => () => { modeStore.dispose() }, 'usage-billing: performance mode')

        const subtreeStore = createTreeTotalsStore(ctx.sessions)
        ctx.effect(() => {
          treeTotalsStore = subtreeStore
          return () => {
            if (treeTotalsStore === subtreeStore) treeTotalsStore = null
            subtreeStore.dispose()
          }
        }, 'usage-billing: subtree totals')

        // A cold start can render the Sidebar before the Host finished warming
        // cached checkpoints, so re-pull the list a bounded number of times
        // instead of leaving those rows blank until unrelated activity.
        ctx.effect(() => startListWarmPoll(ctx.sessions), 'usage-billing: warm list poll')

        // Reusing the shipped `usage` id puts this entry in that cell and
        // shadows the built-in pill. The shipped entry registers the same id at
        // priority 0, and the slot core rejects a same-priority duplicate at
        // load time, so the replacement must sit at a lower priority (lowest
        // renders).
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'usage',
          order: 1,
          priority: -1,
          locale: NS,
          inject: () => ({ hooks: { performanceUsage: modeStore.snapshot } }),
        }, UsageBillingPill))

        // Sidebar Session-row spend badge. The row hands over its own
        // `sessionId`; the amount comes from that row's summary projection, so
        // pricing a Session never opens it and costs no extra request. The
        // trailing seat is hidden while the row is hovered, so the full text
        // also appears in the row's hover card.
        ctx.slots.inject('sidebar.session.row.trailing', () => ctx.slots.register({
          name: 'sidebar.session.row.trailing',
          id: 'usage-cost',
          order: 20,
          locale: NS,
          inject: () => ({ list: ctx.sessions?.list }),
        }, SessionCostBadge))
        ctx.slots.inject('sidebar.session.row.hover', () => ctx.slots.register({
          name: 'sidebar.session.row.hover',
          id: 'usage-cost',
          order: 20,
          locale: NS,
          inject: () => ({ variant: 'hover', list: ctx.sessions?.list }),
        }, SessionCostBadge))
      },
    }
  },
})
