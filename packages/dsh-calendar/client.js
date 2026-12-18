/* A quiet 2025–2050 calendar in the composer dock.
 *
 * One small calendar glyph sits to the right of the cache-hit reading and
 * opens a month panel above it. The grid is computed from the Gregorian
 * calendar (no data table, no network); navigation is clamped to
 * 2025-01 … 2050-12. Selecting a day only shows how far it is from today;
 * there are no events, holidays, or lunar data yet.
 */

window.__ModuleLoader__.load({
  id: '@xiehaifeng717-ui/dsh-calendar',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')
    const { useEffect, useLayoutEffect, useMemo, useRef, useState } = React
    const h = React.createElement
    const NS = 'dsh-calendar'
    const LOCAL_ACTIVITY_URL = '/dsh-calendar/local-activity'

    /** First and last navigable month, as 0-based month indexes. */
    const MIN_MONTH = 2025 * 12
    const MAX_MONTH = 2050 * 12 + 11

    /** Monday-first weekday dictionary keys. */
    const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

    /** Gap between the trigger and the panel, and the viewport inset. */
    const PANEL_GAP = 8
    const PANEL_MARGIN = 12

    /** Beijing calendar date, independent of the host timezone. */
    const BEIJING_DATE = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    })

    /** Formatters follow the DSH document language instead of a fixed locale. */
    const dateFormats = new Map()
    function formatDate(kind, options, date) {
      const locale = document.documentElement.lang || navigator.language || undefined
      const key = `${kind}:${locale ?? ''}`
      let formatter = dateFormats.get(key)
      if (formatter === undefined) {
        formatter = new Intl.DateTimeFormat(locale, options)
        dateFormats.set(key, formatter)
      }
      return formatter.format(date)
    }
    const MONTH_TITLE_OPTIONS = { year: 'numeric', month: 'long', timeZone: 'UTC' }
    const DATE_LABEL_OPTIONS = { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }
    const MONTH_SHORT_OPTIONS = { month: 'short', timeZone: 'UTC' }
    function formatMonthTitle(date) { return formatDate('monthTitle', MONTH_TITLE_OPTIONS, date) }
    function formatDateLabel(date) { return formatDate('dateLabel', DATE_LABEL_OPTIONS, date) }
    function formatMonthShort(date) { return formatDate('monthShort', MONTH_SHORT_OPTIONS, date) }

    const numberFormats = new Map()
    function formatCompactNumber(value) {
      const locale = document.documentElement.lang || navigator.language || undefined
      const key = locale ?? ''
      let formatter = numberFormats.get(key)
      if (formatter === undefined) {
        formatter = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 })
        numberFormats.set(key, formatter)
      }
      return formatter.format(value)
    }

    const CSS = [
      '.cal-anchor{display:inline-flex;min-width:0;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px))}',
      '.cal-trigger{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding:1px 6px;border:none;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;line-height:inherit;cursor:pointer;white-space:nowrap}',
      '.cal-trigger svg{width:14px;height:14px;flex:none}',
      '.cal-trigger[aria-expanded="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}',
      '@media (hover:hover){.cal-trigger:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}}',
      '.cal-panel{position:fixed;z-index:1100;box-sizing:border-box;width:330px;max-width:calc(100vw - 24px);padding:12px;border:0;border-radius:var(--dsw-radius-lg);background:var(--dsw-specific-menu);backdrop-filter:var(--dsw-menu-backdrop-filter);box-shadow:var(--dsw-elevation-prominent);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);cursor:default;max-height:calc(100dvh - 12px - max(12px,var(--dsh-frame-overlay-top,12px)));overflow-y:auto;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2);margin:0}',
      '.cal-panel:focus{outline:none}',
      '.cal-topbar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:-12px -12px 8px;padding:8px 12px;border-bottom:0.5px solid var(--dsw-alias-border-l2)}',
      '.cal-topbar-label{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary)}',
      '.cal-switch{position:relative;box-sizing:border-box;display:inline-flex;flex:none;width:38px;height:20px;padding:0;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-separator-primary);cursor:pointer;transition:background .18s ease}',
      '.cal-switch-on{background:var(--dsw-alias-brand-primary-new-colorprimary-new-color, #4176e6)}',
      '.cal-switch-thumb{position:absolute;top:1px;left:1px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgb(0 0 0 / 0.18);transition:left .18s cubic-bezier(.2,.8,.2,1)}',
      '.cal-switch-on .cal-switch-thumb{left:19px}',
      '.cal-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary-new-colorprimary-new-color, #4176e6);outline-offset:2px}',
      '.cal-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}',
      '.cal-nav{display:inline-flex;align-items:center;gap:2px}',
      '.cal-navbtn{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:none;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;cursor:pointer}',
      '.cal-navbtn svg{width:12px;height:12px;flex:none}',
      '.cal-navbtn:disabled{opacity:0.35;cursor:default;background:transparent;color:var(--dsw-alias-label-tertiary)}',
      '@media (hover:hover){.cal-navbtn:not(:disabled):hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}}',
      '.cal-title{color:var(--dsw-alias-label-primary);font-weight:500;white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.cal-weekdays{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;margin-bottom:2px}',
      '.cal-wd{color:var(--dsw-alias-label-tertiary);text-align:center;font-size:11px;line-height:18px}',
      '.cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px}',
      '.cal-cell{display:flex;align-items:center;justify-content:center;height:30px;min-width:0}',
      '.cal-with-tokens .cal-cell{height:38px}',
      '.cal-day{padding:0;border:none;background:transparent;font:inherit;color:inherit;cursor:pointer;border-radius:var(--dsw-radius-sm)}',
      '.cal-day-stack{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:0}',
      '.cal-token{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px;line-height:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;letter-spacing:-0.2px}',
      '.cal-day:focus-visible{outline:2px solid var(--dsw-alias-brand-primary-new-colorprimary-new-color, #4176e6);outline-offset:-2px}',
      '.cal-num{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}',
      '.cal-today{background:color-mix(in srgb, var(--dsw-alias-brand-primary-new-colorprimary-new-color, #4176e6) 14%, transparent);color:var(--dsw-alias-brand-primary-new-colorprimary-new-color, #4176e6);font-weight:500}',
      '.cal-selected .cal-num{box-shadow:inset 0 0 0 1px var(--dsw-alias-brand-primary-new-colorprimary-new-color, #4176e6);color:var(--dsw-alias-brand-primary-new-colorprimary-new-color, #4176e6);font-weight:500}',
      '@media (hover:hover){.cal-day:not(.cal-today):hover .cal-num{background:var(--dsw-alias-interactive-bg-hover)}}',
      '.cal-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;padding-top:6px;border-top:0.5px solid var(--dsw-alias-border-l2)}',
      '.cal-today-btn{padding:1px 6px;border:none;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;cursor:pointer}',
      '@media (hover:hover){.cal-today-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}}',
      '.cal-relative{color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;white-space:nowrap}',
      '.ta-page{box-sizing:border-box;height:100%;overflow-y:auto;padding:28px 32px 48px;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}',
      '.ta-inner{max-width:960px;margin:0 auto}',
      '.ta-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:20px}',
      '.ta-title{margin:0;font-size:20px;line-height:28px;font-weight:600;color:var(--dsw-alias-label-primary)}',
      '.ta-subtitle{margin:4px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}',
      '.ta-range{display:flex;flex-direction:column;align-items:flex-end;gap:2px;flex:none;padding-top:2px}',
      '.ta-range-window{font-size:12px;line-height:16px;color:var(--dsw-alias-label-secondary)}',
      '.ta-range-dates{font-size:10px;line-height:14px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;white-space:nowrap}',
      '.ta-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-layer-1);margin-bottom:20px;overflow:hidden}',
      '.ta-stat{padding:14px 16px;border-left:0.5px solid var(--dsw-alias-border-l1)}',
      '.ta-stat:first-child{border-left:0}',
      '.ta-stat-value{font-size:18px;line-height:26px;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums}',
      '.ta-stat-label{margin-top:2px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}',
      '.ta-card{border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-layer-1);padding:16px}',
      '.ta-card-head{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:14px}',
      '.ta-card-title{margin:0;font-size:13px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-primary)}',
      '.ta-legend{display:inline-flex;align-items:center;gap:4px;color:var(--dsw-alias-label-tertiary);font-size:11px}',
      '.ta-legend-cell{width:10px;height:10px;border-radius:3px}',
      '.ta-scroll{overflow-x:auto;overflow-y:hidden}',
      '.ta-grid{display:grid;grid-template-columns:22px repeat(var(--ta-weeks,53),minmax(13px,1fr));grid-template-rows:16px repeat(7,13px);gap:3px;align-items:center}',
      '.ta-month{font-size:10px;line-height:16px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;align-self:start}',
      '.ta-month-last{justify-self:end}',
      '.ta-weekday{font-size:10px;line-height:12px;color:var(--dsw-alias-label-tertiary);text-align:right;padding-right:1px}',
      '.ta-cell{width:100%;height:13px;border-radius:3px;background:var(--dsw-alias-interactive-bg-hover)}',
      '.ta-legend .ta-legend-cell{width:10px;height:10px;flex:none}',
      '.ta-tip{position:fixed;z-index:9999;display:flex;flex-direction:column;gap:2px;padding:7px 9px;border-radius:8px;background:#1b1b20;color:#fff;box-shadow:0 6px 20px rgb(0 0 0 / 0.24);pointer-events:none;transform:translate(-50%,calc(-100% - 8px));white-space:nowrap;font-size:12px;line-height:17px}',
      '.ta-tip-below{transform:translate(-50%,8px)}',
      '.ta-tip-date{font-size:10px;line-height:14px;color:#b9b9c2;font-variant-numeric:tabular-nums}',
      '.ta-tip-amount{font-size:12px;line-height:17px;color:#fff;font-variant-numeric:tabular-nums}',
      '.ta-today{box-shadow:inset 0 0 0 1px var(--dsw-alias-label-primary)}',
      '.ta-note{margin:12px 0 0;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}',
      '@media (max-width:640px){.ta-page{padding:20px 16px 32px}.ta-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.ta-stat:nth-child(3){border-left:0}.ta-stat:nth-child(n+3){border-top:0.5px solid var(--dsw-alias-border-l1)}}',
    ].join('\n')

    /** Small calendar glyph for the dock trigger. */
    const ICON = h('svg', {
      viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true, focusable: 'false',
    },
    h('rect', {
      x: 2.2, y: 3.2, width: 11.6, height: 10.6, rx: 2,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.3,
    }),
    h('path', { d: 'M2.6 6.4h10.8', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3 }),
    h('path', {
      d: 'M5.4 2v2.6M10.6 2v2.6', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round',
    }),
    h('circle', { cx: 5.6, cy: 8.7, r: 0.8, fill: 'currentColor' }),
    h('circle', { cx: 8, cy: 8.7, r: 0.8, fill: 'currentColor' }),
    h('circle', { cx: 10.4, cy: 8.7, r: 0.8, fill: 'currentColor' }))

    /**
     * One navigation glyph.
     * @param {string[]} paths - path data drawn with the shared stroke style.
     * @returns {object} the SVG element.
     */
    function chevrons(paths) {
      return h('svg', {
        viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': true, focusable: 'false',
      },
      paths.map((d, index) => h('path', {
        key: index,
        d,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.4,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      })))
    }

    const PREV_YEAR = chevrons(['M8.5 3.5 4.5 8l4 4.5', 'M12.5 3.5 8.5 8l4 4.5'])
    const PREV_MONTH = chevrons(['M10 3.5 6 8l4 4.5'])
    const NEXT_MONTH = chevrons(['M6 3.5 10 8l-4 4.5'])
    const NEXT_YEAR = chevrons(['M7.5 3.5 11.5 8l-4 4.5', 'M3.5 3.5 7.5 8l-4 4.5'])

    /** Today's date in Beijing, as `{ year, month (0-based), day }`. */
    function beijingToday() {
      const parts = BEIJING_DATE.formatToParts(new Date())
      let year = 1970
      let month = 0
      let day = 1
      for (const part of parts) {
        if (part.type === 'year') year = Number(part.value)
        else if (part.type === 'month') month = Number(part.value) - 1
        else if (part.type === 'day') day = Number(part.value)
      }
      return { year, month, day }
    }

    /** Clamp a 0-based month index into the supported range. */
    function clampMonth(index) {
      return Math.min(Math.max(index, MIN_MONTH), MAX_MONTH)
    }

    /** Convert a month index back into `{ year, month }`. */
    function viewFromIndex(index) {
      return { year: Math.floor(index / 12), month: index % 12 }
    }

    /** Days in one Gregorian month. */
    function daysInMonth(year, month) {
      return new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
    }

    /** Monday-first leading blank count for one month. */
    function leadingBlanks(year, month) {
      return (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7
    }

    /** Signed whole-day distance from `today` to `selected`. */
    function dayDiff(selected, today) {
      return Math.round(
        (Date.UTC(selected.year, selected.month, selected.day)
          - Date.UTC(today.year, today.month, today.day)) / 86_400_000,
      )
    }

    /** "N 天前" / "N 天后" for an explicitly selected date; null for today or no selection. */
    function relativeLabel(selected, today, t) {
      if (selected === null) return null
      const diff = dayDiff(selected, today)
      if (diff === 0) return null
      const days = Math.abs(diff)
      if (diff < 0) return days === 1 ? t('relative.dayAgo') : t('relative.daysAgo', { days })
      return days === 1 ? t('relative.dayLater') : t('relative.daysLater', { days })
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

    /**
     * Keep the portaled panel pinned above its trigger from measured rects; a
     * hidden trigger keeps the last position instead of jumping to a corner.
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

    /**
     * Current Beijing date, refreshed just after each Beijing midnight.
     * @returns {{year: number, month: number, day: number}} current date parts.
     */
    function useBeijingToday() {
      const [today, setToday] = useState(beijingToday)
      useEffect(() => {
        let timer
        const schedule = () => {
          const parts = beijingToday()
          const next = Date.UTC(parts.year, parts.month, parts.day + 1) - 8 * 3600 * 1000
          timer = setTimeout(() => {
            setToday(beijingToday())
            schedule()
          }, Math.max(1000, next - Date.now() + 1000))
        }
        schedule()
        return () => clearTimeout(timer)
      }, [])
      return today
    }

    /** Account-usage route with the UI locale and UTC offset for Platform identity. */
    function accountUsageUrl(force = false) {
      const params = new URLSearchParams()
      if (force) params.set('refresh', '1')
      const locale = document.documentElement.lang || navigator.language
      if (locale) params.set('locale', locale)
      params.set('tz', String(-new Date().getTimezoneOffset() * 60))
      return `/dsh-calendar/account-usage?${params.toString()}`
    }

    /** The dock entry: calendar glyph plus its month panel. */
    function CalendarButton({ t, useSessions, refreshSessions }) {
      const today = useBeijingToday()
      const todayIndex = clampMonth(today.year * 12 + today.month)
      const [open, setOpen] = useState(false)
      const [view, setView] = useState(() => viewFromIndex(todayIndex))
      const [selected, setSelected] = useState(null)
      const [showTokens, setShowTokens] = useState(false)
      const [account, setAccount] = useState(null)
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
      useEffect(() => {
        if (!open || !showTokens || typeof refreshSessions !== 'function') return
        void refreshSessions().catch(() => {})
      }, [open, showTokens, refreshSessions])
      useEffect(() => {
        if (!open || !showTokens) return undefined
        let cancelled = false
        let requestSeq = 0
        const load = () => {
          const seq = ++requestSeq
          return fetch(accountUsageUrl(), { credentials: 'same-origin', cache: 'no-store' })
            .then(response => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
            .then((payload) => {
              if (cancelled || seq !== requestSeq) return
              if (payload?.source === 'account'
                && payload.days !== null && typeof payload.days === 'object') {
                setAccount({
                  days: payload.days,
                  complete: payload.partial !== true && payload.stale !== true,
                })
              } else {
                setAccount(null)
              }
            })
            .catch(() => {
              if (cancelled || seq !== requestSeq) return
              // A failed refresh must not keep presenting an old account as
              // current/complete inside the compact calendar view.
              setAccount(null)
            })
        }
        const onFocus = () => { if (!cancelled) void load() }
        void load()
        window.addEventListener('focus', onFocus)
        return () => {
          cancelled = true
          window.removeEventListener('focus', onFocus)
        }
      }, [open, showTokens])
      const sessions = useSessions(state => state)
      const sessionsRunning = useMemo(
        () => Object.values(sessions?.byId ?? {}).some(row => row?.running === true),
        [sessions],
      )
      const hostDays = useLocalActivityTotals(open && showTokens, sessionsRunning)
      const todayKey = `${today.year}-${pad2(today.month + 1)}-${pad2(today.day)}`
      const tokenDays = useMemo(() => {
        if (!showTokens) return {}
        const local = activityDaysOf(sessions, '0000-01-01', '9999-12-31', hostDays)
        return mergeActivityDays(
          account?.days ?? null,
          local,
          '0000-01-01',
          '9999-12-31',
          todayKey,
          account?.complete === true,
        )
      }, [sessions, account, showTokens, todayKey, hostDays])

      const index = clampMonth(view.year * 12 + view.month)
      const canPrev = index > MIN_MONTH
      const canNext = index < MAX_MONTH
      const go = target => { setView(viewFromIndex(clampMonth(target))) }

      const title = formatMonthTitle(new Date(Date.UTC(view.year, view.month, 1)))
      const leading = leadingBlanks(view.year, view.month)
      const total = daysInMonth(view.year, view.month)
      const cells = []
      for (let blank = 0; blank < leading; blank += 1) cells.push(null)
      for (let day = 1; day <= total; day += 1) cells.push(day)
      while (cells.length < 42) cells.push(null)

      const isToday = (year, month, day) => year === today.year && month === today.month && day === today.day
      const relative = relativeLabel(selected, today, t)

      const panel = h('div', {
        ref: panelRef,
        className: `cal-panel${showTokens ? ' cal-with-tokens' : ''}`,
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': t('title'),
        tabIndex: -1,
      },
      h('div', { className: 'cal-topbar' },
        h('span', { className: 'cal-topbar-label' }, t('showTokens')),
        h('button', {
          type: 'button',
          className: `cal-switch${showTokens ? ' cal-switch-on' : ''}`,
          role: 'switch',
          'aria-checked': showTokens,
          'aria-label': t('showTokens'),
          onClick: () => { setShowTokens(!showTokens) },
        }, h('span', { className: 'cal-switch-thumb' }))),
      h('div', { className: 'cal-head' },
        h('div', { className: 'cal-nav' },
          h('button', {
            type: 'button', className: 'cal-navbtn', disabled: !canPrev,
            'aria-label': t('prevYear'), title: t('prevYear'),
            onClick: () => { go(index - 12) },
          }, PREV_YEAR),
          h('button', {
            type: 'button', className: 'cal-navbtn', disabled: !canPrev,
            'aria-label': t('prevMonth'), title: t('prevMonth'),
            onClick: () => { go(index - 1) },
          }, PREV_MONTH)),
        h('span', { className: 'cal-title' }, title),
        h('div', { className: 'cal-nav' },
          h('button', {
            type: 'button', className: 'cal-navbtn', disabled: !canNext,
            'aria-label': t('nextMonth'), title: t('nextMonth'),
            onClick: () => { go(index + 1) },
          }, NEXT_MONTH),
          h('button', {
            type: 'button', className: 'cal-navbtn', disabled: !canNext,
            'aria-label': t('nextYear'), title: t('nextYear'),
            onClick: () => { go(index + 12) },
          }, NEXT_YEAR))),
      h('div', { className: 'cal-weekdays' },
        WEEKDAYS.map(key => h('span', { key, className: 'cal-wd' }, t(`weekday.${key}`)))),
      h('div', { className: 'cal-grid' },
        cells.map((day, cell) => day === null
          ? h('span', { key: cell, className: 'cal-cell' })
          : (() => {
            const picked = selected !== null
              && selected.year === view.year && selected.month === view.month && selected.day === day
            const dateKey = `${view.year}-${pad2(view.month + 1)}-${pad2(day)}`
            const tokens = showTokens ? (tokenDays[dateKey] ?? 0) : 0
            return h('button', {
              key: cell,
              type: 'button',
              className: `cal-cell cal-day${picked ? ' cal-selected' : ''}`,
              'aria-pressed': picked,
              'aria-label': formatDateLabel(new Date(Date.UTC(view.year, view.month, day))),
              onClick: () => {
                // Picking today returns to the implicit "no selection" state,
                // so the footer never repeats the Today button's label.
                if (isToday(view.year, view.month, day)) setSelected(null)
                else setSelected({ year: view.year, month: view.month, day })
              },
            },
            h('span', { className: 'cal-day-stack' },
              h('span', {
                className: `cal-num${isToday(view.year, view.month, day) ? ' cal-today' : ''}`,
              }, day),
              showTokens ? h('span', { className: 'cal-token' }, tokens > 0 ? formatCompactNumber(tokens) : '') : null))
          })())),
      h('div', { className: 'cal-foot' },
        h('button', {
          type: 'button', className: 'cal-today-btn',
          onClick: () => {
            setSelected(null)
            go(todayIndex)
          },
        }, t('today')),
        relative === null ? null : h('span', { className: 'cal-relative' }, relative)))

      return h('span', { ref: rootRef, className: 'cal-anchor' },
        h('button', {
          type: 'button',
          className: 'cal-trigger',
          'aria-haspopup': 'dialog',
          'aria-expanded': open,
          'aria-label': t('title'),
          title: t('title'),
          onClick: () => { setOpen(!open) },
        }, ICON),
        open && createPortal(panel, document.body))
    }

    /** Sidebar panel id shared by the sidebar row and the main panel. */
    const TOKEN_PANEL_ID = 'token-activity'

    /** Zero-pad one calendar number. */
    function pad2(value) {
      return String(value).padStart(2, '0')
    }

    /** `YYYY-MM-DD` for one UTC calendar date. */
    function utcKey(date) {
      return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`
    }

    /**
     * Aggregate every Session's `tokenActivity` summary map inside one rolling
     * window.
     * @param {object | undefined} sessions - SessionListState from `useSessions`.
     * @param {string} startKey - inclusive first Beijing date key.
     * @param {string} endKey - inclusive last Beijing date key.
     * @param {Record<string, number> | null} hostDays - Host totals over every local Session.
     * @returns {Record<string, number>} date key → tokens for the window.
     */
    function activityDaysOf(sessions, startKey, endKey, hostDays = null) {
      const totals = {}
      const aggregate = hostDays !== null && typeof hostDays === 'object'
      if (!aggregate && (sessions === null || sessions === undefined)) return totals
      const rows = sessions?.byId ?? {}
      const values = aggregate
        ? [hostDays]
        : Object.values(rows)
          .filter(session => session?.origin !== 'subagent')
          .map(session => session?.projectionValues?.tokenActivity
            ?? sessions.projectionsBySession?.[session?.id]?.values?.tokenActivity)
      for (const value of values) {
        if (value === null || typeof value !== 'object') continue
        for (const [date, tokens] of Object.entries(value)) {
          if (typeof tokens !== 'number' || !Number.isFinite(tokens) || tokens <= 0) continue
          if (date < startKey || date > endKey) continue
          totals[date] = (totals[date] ?? 0) + tokens
        }
      }
      return totals
    }

    /**
     * Poll the Host's subagent-inclusive local activity only while a token view
     * is visible. A failure drops the aggregate and retries later.
     * @param {boolean} enabled - whether the current view shows local tokens.
     * @param {boolean} active - whether any Session is currently running.
     * @returns {Record<string, number> | null} combined local activity by date.
     */
    function useLocalActivityTotals(enabled, active) {
      const [days, setDays] = useState(null)
      useEffect(() => {
        if (!enabled) {
          setDays(null)
          return undefined
        }
        let cancelled = false
        let timer
        let controller
        const load = async () => {
          controller = new AbortController()
          const timeout = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
            ? AbortSignal.timeout(30000)
            : undefined
          const signal = timeout !== undefined && typeof AbortSignal.any === 'function'
            ? AbortSignal.any([controller.signal, timeout])
            : (timeout ?? controller.signal)
          try {
            const response = await fetch(LOCAL_ACTIVITY_URL, {
              credentials: 'same-origin', cache: 'no-store', signal,
            })
            if (!response.ok) throw new Error(String(response.status))
            const payload = await response.json()
            if (cancelled) return
            if (payload?.available === true && payload.days !== null
              && typeof payload.days === 'object' && !Array.isArray(payload.days)) {
              setDays(payload.days)
            }
          } catch {
            // Do not keep presenting an old aggregate as current; the timer
            // below retries and the caller falls back to live own projections.
            if (!cancelled) setDays(null)
          }
          if (!cancelled) timer = setTimeout(() => { void load() }, active ? 2000 : 15000)
        }
        void load()
        return () => {
          cancelled = true
          if (timer !== undefined) clearTimeout(timer)
          controller?.abort()
        }
      }, [enabled, active])
      return enabled ? days : null
    }

    /**
     * Totals for the stat strip and the window's longest active streak.
     * @param {Record<string, number>} days - date key → tokens.
     * @param {number} startUtc - inclusive first date in UTC ms.
     * @param {number} endUtc - inclusive last date (today) in UTC ms.
     * @returns {{total: number, active: number, peak: number, peakDay: string | null, longest: number}}
     */
    function activityStats(days, startUtc, endUtc) {
      let total = 0
      let active = 0
      let peak = 0
      let peakDay = null
      for (const [date, tokens] of Object.entries(days)) {
        total += tokens
        if (tokens > 0) active += 1
        if (tokens > peak) {
          peak = tokens
          peakDay = date
        }
      }
      let longest = 0
      let run = 0
      for (let time = startUtc; time <= endUtc; time += 86_400_000) {
        if ((days[utcKey(new Date(time))] ?? 0) > 0) {
          run += 1
          if (run > longest) longest = run
        } else {
          run = 0
        }
      }
      return { total, active, peak, peakDay, longest }
    }

    /**
     * Continuous shade for one day.
     *
     * A 0.6-power curve keeps ordinary days light while spreading the high
     * end, so values like 1.2亿 / 5.1亿 / 7.1亿 receive visibly different
     * depths instead of collapsing into one top bucket. The blend runs from a
     * light blue to a saturated deep blue; low-usage cells stay blue instead
     * of turning the gray-blue of a navy mix.
     * @param {number} tokens - that day's tokens.
     * @param {number} max - the window's highest active day.
     * @returns {string | null} inline background, or null for a zero day.
     */
    function activityColor(tokens, max) {
      if (tokens <= 0) return null
      const ratio = Math.pow(Math.min(1, tokens / (max > 0 ? max : 1)), 0.6)
      const percent = Math.max(4, Math.round(ratio * 100))
      return `color-mix(in oklab, #1e40af ${percent}%, #dbeafe)`
    }

    /**
     * Build the Monday-first heatmap for a rolling window ending today. The
     * first and last columns may be partial; days outside the window are
     * omitted. Month labels mark each month boundary once.
     * @param {number} startUtc - inclusive first date in UTC ms.
     * @param {number} endUtc - inclusive last date (today) in UTC ms.
     * @param {Record<string, number>} days - date key → tokens.
     * @returns {{weeks: number, cells: Array<object | null>, months: Array<object>}}
     */
    function activityGrid(startUtc, endUtc, days) {
      const startWeekday = (new Date(startUtc).getUTCDay() + 6) % 7
      const firstMonday = startUtc - startWeekday * 86_400_000
      const endWeekday = (new Date(endUtc).getUTCDay() + 6) % 7
      const lastMonday = endUtc - endWeekday * 86_400_000
      const weeks = Math.round((lastMonday - firstMonday) / (7 * 86_400_000)) + 1
      let max = 0
      for (const tokens of Object.values(days)) if (tokens > max) max = tokens
      const cells = []
      for (let index = 0; index < weeks * 7; index += 1) {
        const time = firstMonday + index * 86_400_000
        if (time < startUtc || time > endUtc) {
          cells.push(null)
          continue
        }
        const key = utcKey(new Date(time))
        const tokens = days[key] ?? 0
        cells.push({
          key,
          tokens,
          color: activityColor(tokens, max),
          today: time === endUtc,
        })
      }
      const months = []
      const startDate = new Date(startUtc)
      const endDate = new Date(endUtc)
      let year = startDate.getUTCFullYear()
      let month = startDate.getUTCMonth()
      let first = true
      while (year < endDate.getUTCFullYear()
        || (year === endDate.getUTCFullYear() && month <= endDate.getUTCMonth())) {
        const monthStart = first ? startUtc : Date.UTC(year, month, 1)
        const entry = {
          key: `${year}-${month}`,
          label: formatMonthShort(new Date(Date.UTC(year, month, 1))),
          col: Math.floor((monthStart - firstMonday) / (7 * 86_400_000)),
        }
        if (months.length > 0 && months[months.length - 1].col === entry.col) {
          months[months.length - 1] = entry
        } else {
          months.push(entry)
        }
        first = false
        month += 1
        if (month > 11) {
          month = 0
          year += 1
        }
      }
      return { weeks, cells, months, max }
    }

    /** The sidebar row glyph: a small 3×3 activity grid. */
    function TokenActivityIcon({ size }) {
      const edge = size ?? 16
      const squares = []
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 3; col += 1) {
          squares.push(h('rect', {
            key: `${row}-${col}`,
            x: 2 + col * 4.2,
            y: 2 + row * 4.2,
            width: 3.2,
            height: 3.2,
            rx: 0.6,
            fill: 'currentColor',
            opacity: [0.28, 0.52, 0.88][(row + col) % 3],
          }))
        }
      }
      return h('svg', {
        viewBox: '0 0 16 16', width: edge, height: edge, 'aria-hidden': true, focusable: 'false',
      }, squares)
    }

    /**
     * Merge account-wide Platform days with local Sessions. Account data is
     * authoritative for every historical day; only today may take the larger
     * local reading, and only when the account read is complete. `partial`
     * months or a stale fallback stay account-only so the UI never presents a
     * silently mixed total.
     */
    function mergeActivityDays(accountDays, localDays, startKey, endKey, todayKey, accountComplete) {
      if (accountDays === null || typeof accountDays !== 'object') return localDays
      const merged = {}
      for (const [key, value] of Object.entries(accountDays)) {
        if (key < startKey || key > endKey) continue
        const tokens = Number(value)
        if (Number.isFinite(tokens) && tokens > 0) merged[key] = tokens
      }
      if (accountComplete && todayKey !== undefined) {
        const local = Number(localDays[todayKey])
        if (Number.isFinite(local) && local > (merged[todayKey] ?? 0)) merged[todayKey] = local
      }
      return merged
    }

    /** The Token activity page in the main column. */
    function TokenActivityPanel({ t, useSessions, refreshSessions }) {
      const sessions = useSessions(state => state)
      const sessionsRef = useRef(sessions)
      sessionsRef.current = sessions
      const sessionsRunning = useMemo(
        () => Object.values(sessions?.byId ?? {}).some(row => row?.running === true),
        [sessions],
      )
      const hostDays = useLocalActivityTotals(true, sessionsRunning)
      const warmTries = useRef(0)
      useEffect(() => {
        if (typeof refreshSessions !== 'function') return undefined
        let cancelled = false
        let timer
        const pending = () => {
          const state = sessionsRef.current
          const ids = state?.ids
          if (!Array.isArray(ids) || ids.length === 0) return true
          return ids.some((id) => {
            const row = state.byId?.[id]
            return row !== undefined && row.blank !== true
              && row.projectionValues?.tokenActivity === undefined
          })
        }
        const tick = () => {
          if (cancelled || warmTries.current >= 30 || !pending()) return
          warmTries.current += 1
          void refreshSessions().catch(() => {})
          timer = setTimeout(tick, 3000)
        }
        void refreshSessions().catch(() => {})
        timer = setTimeout(tick, 3000)
        return () => {
          cancelled = true
          clearTimeout(timer)
        }
      }, [refreshSessions])
      const [account, setAccount] = useState({ status: 'loading', days: null })
      const [tip, setTip] = useState(null)
      useEffect(() => {
        let cancelled = false
        const controller = new AbortController()
        let requestSeq = 0
        const load = async force => {
          const seq = ++requestSeq
          try {
            const response = await fetch(
              accountUsageUrl(force),
              { credentials: 'same-origin', cache: 'no-store', signal: controller.signal },
            )
            if (!response.ok) throw new Error(String(response.status))
            const payload = await response.json()
            if (cancelled || seq !== requestSeq) return
            if (payload?.source === 'account' && payload.days !== null && typeof payload.days === 'object') {
              setAccount({
                status: 'account',
                days: payload.days,
                partial: payload.partial === true,
                missingChunks: Number.isFinite(payload.missingChunks) ? payload.missingChunks : 0,
                stale: payload.stale === true,
              })
            } else if (payload?.source === 'signed-out' || payload?.source === 'unavailable') {
              setAccount({ status: 'local', days: null })
            } else {
              // A transient error keeps the last account-wide reading.
              setAccount(current => (current.status === 'account'
                ? { ...current, stale: true }
                : { status: 'local', days: null }))
            }
          } catch {
            if (cancelled || seq !== requestSeq) return
            setAccount(current => (current.status === 'account'
              ? { ...current, stale: true }
              : { status: 'local', days: null }))
          }
        }
        void load(false)
        // Re-resolve the account every minute (the Host answers from cache
        // unless the account or grant changed), force-refresh every ten minutes,
        // and re-check on window focus so switching accounts is noticed quickly.
        const pollTimer = setInterval(() => { void load(false) }, 60 * 1000)
        const forceTimer = setInterval(() => { void load(true) }, 10 * 60 * 1000)
        const onFocus = () => { void load(false) }
        window.addEventListener('focus', onFocus)
        return () => {
          cancelled = true
          controller.abort()
          clearInterval(pollTimer)
          clearInterval(forceTimer)
          window.removeEventListener('focus', onFocus)
        }
      }, [])
      const today = useBeijingToday()
      const endUtc = Date.UTC(today.year, today.month, today.day)
      const startUtc = endUtc - 364 * 86_400_000
      const startKey = utcKey(new Date(startUtc))
      const endKey = utcKey(new Date(endUtc))
      const todayKey = `${today.year}-${pad2(today.month + 1)}-${pad2(today.day)}`
      const localDays = useMemo(
        () => activityDaysOf(sessions, startKey, endKey, hostDays),
        [sessions, startKey, endKey, hostDays],
      )
      const days = useMemo(
        () => mergeActivityDays(
          account.days,
          localDays,
          startKey,
          endKey,
          todayKey,
          account.status === 'account' && account.partial !== true && account.stale !== true,
        ),
        [account, localDays, startKey, endKey, todayKey],
      )
      const stats = useMemo(() => activityStats(days, startUtc, endUtc), [days, startUtc, endUtc])
      const grid = useMemo(() => activityGrid(startUtc, endUtc, days), [startUtc, endUtc, days])

      const showTip = (event, cell) => {
        const rect = event.currentTarget.getBoundingClientRect()
        const x = Math.min(Math.max(rect.left + rect.width / 2, 90), window.innerWidth - 90)
        const below = rect.top < 70
        setTip({
          key: cell.key,
          tokens: cell.tokens,
          x,
          y: below ? rect.bottom : rect.top,
          below,
        })
      }

      const stat = (key, value, label, title) => h('div', {
        key, className: 'ta-stat', title: title ?? undefined,
      },
      h('div', { className: 'ta-stat-value' }, value),
      h('div', { className: 'ta-stat-label' }, label))

      const statsRow = h('div', { className: 'ta-stats' },
        stat('total', formatCompactNumber(stats.total), t('activity.total'), `${formatCompactNumber(stats.total)} Token`),
        stat('active', String(stats.active), t('activity.activeDays')),
        stat('peak', formatCompactNumber(stats.peak), t('activity.peak'),
          stats.peakDay === null ? undefined : `${stats.peakDay} · ${formatCompactNumber(stats.peak)} Token`),
        stat('longest', String(stats.longest), t('activity.longest')))

      const weekdays = WEEKDAYS.map((key, row) => row % 2 === 0
        ? h('span', { key, className: 'ta-weekday', style: { gridColumn: 1, gridRow: row + 2 } }, t(`weekday.${key}`))
        : null)

      const months = grid.months.map((month, index) => h('span', {
        key: month.key,
        className: `ta-month${index === grid.months.length - 1 ? ' ta-month-last' : ''}`,
        style: { gridColumn: month.col + 2, gridRow: 1 },
      }, month.label))

      const moveCell = (event, index) => {
        const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[event.key]
        if (step === undefined) return
        event.preventDefault()
        const gridEl = event.currentTarget.closest('.ta-grid')
        if (gridEl === null) return
        for (let next = index + step; next >= 0 && next < grid.cells.length; next += step) {
          if (grid.cells[next] === null) continue
          const target = gridEl.querySelector(`[data-cell-index="${next}"]`)
          if (target !== null) {
            target.focus()
            return
          }
        }
      }

      const cells = grid.cells.map((cell, index) => {
        if (cell === null) return null
        const week = Math.floor(index / 7)
        const row = index % 7
        const label = cell.tokens > 0
          ? `${cell.key} · ${formatCompactNumber(cell.tokens)} Token`
          : `${cell.key} · ${t('activity.noTokens')}`
        return h('span', {
          key: cell.key,
          className: `ta-cell${cell.today ? ' ta-today' : ''}`,
          style: { gridColumn: week + 2, gridRow: row + 2, backgroundColor: cell.color ?? undefined },
          'aria-label': label,
          role: 'img',
          'data-cell-index': index,
          tabIndex: cell.today ? 0 : -1,
          onMouseEnter: event => { showTip(event, cell) },
          onMouseLeave: () => { setTip(null) },
          onFocus: event => { showTip(event, cell) },
          onBlur: () => { setTip(null) },
          onKeyDown: event => { moveCell(event, index) },
        })
      })

      const legendMax = grid.max > 0 ? grid.max : 1
      const legend = [
        h('span', { key: 'empty', className: 'ta-cell ta-legend-cell' }),
        ...[0.02, 0.2, 0.55, 1].map(ratio => h('span', {
          key: ratio,
          className: 'ta-cell ta-legend-cell',
          style: { backgroundColor: activityColor(legendMax * ratio, legendMax) },
        })),
      ]

      const missingChunks = account.status === 'account' && account.partial === true
        ? (account.missingChunks ?? 0)
        : 0
      const sourceNote = account.status === 'account'
        ? [
          t('activity.sourceAccount'),
          account.stale === true ? t('activity.stale') : '',
          missingChunks > 0 ? t('activity.partial', { count: missingChunks }) : '',
        ].filter(Boolean).join(' ')
        : account.status === 'loading'
          ? t('activity.sourceLoading')
          : t('activity.sourceLocal')
      const tipLabel = tip === null
        ? null
        : tip.tokens > 0
          ? `${formatCompactNumber(tip.tokens)} Token`
          : t('activity.noTokens')

      return h('div', { className: 'ta-page' },
        h('div', { className: 'ta-inner' },
          h('header', { className: 'ta-head' },
            h('div', null,
              h('h1', { className: 'ta-title' }, t('activity.title')),
              h('p', { className: 'ta-subtitle' }, t('activity.subtitle'))),
            h('div', { className: 'ta-range' },
              h('span', { className: 'ta-range-window' }, t('activity.window')),
              h('span', { className: 'ta-range-dates' }, `${startKey} – ${endKey}`))),
          statsRow,
          h('section', { className: 'ta-card' },
            h('div', { className: 'ta-card-head' },
              h('h2', { className: 'ta-card-title' }, t('activity.heatTitle')),
              h('div', { className: 'ta-legend' },
                h('span', { className: 'ta-legend-label' }, t('activity.legendLess')),
                legend,
                h('span', { className: 'ta-legend-label' }, t('activity.legendMore')))),
            h('div', { className: 'ta-scroll' },
              h('div', { className: 'ta-grid', style: { '--ta-weeks': grid.weeks } },
                months,
                weekdays,
                cells)),
            h('p', {
              className: 'ta-note',
              title: missingChunks > 0 ? t('activity.partial', { count: missingChunks }) : undefined,
            },
            stats.total === 0
              ? `${t('activity.empty')} · ${sourceNote}`
              : sourceNote))),
        tip === null ? null : createPortal(
          h('div', {
            className: `ta-tip${tip.below ? ' ta-tip-below' : ''}`,
            style: { left: tip.x, top: tip.y },
          },
          h('span', { className: 'ta-tip-date' }, tip.key),
          h('span', { className: 'ta-tip-amount' }, tipLabel)),
          document.body))
    }

    const zh = {
      'title': '日历',
      'showTokens': '显示 Token 消耗',
      'prevYear': '上一年',
      'prevMonth': '上一月',
      'nextMonth': '下一月',
      'nextYear': '下一年',
      'today': '今天',
      'relative.dayAgo': '1 天前',
      'relative.daysAgo': '{days} 天前',
      'relative.dayLater': '1 天后',
      'relative.daysLater': '{days} 天后',
      'weekday.mon': '一',
      'weekday.tue': '二',
      'weekday.wed': '三',
      'weekday.thu': '四',
      'weekday.fri': '五',
      'weekday.sat': '六',
      'weekday.sun': '日',
      'activity.panel': 'Token 活动',
      'activity.title': 'Token 活动',
      'activity.subtitle': 'DeepSeek 平台账户与本机会话的每日 Token 用量',
      'activity.window': '最近 365 天',
      'activity.total': '累计 Token',
      'activity.activeDays': '活跃天数',
      'activity.peak': '单日峰值',
      'activity.longest': '最长连续（天）',
      'activity.heatTitle': '每日用量',
      'activity.legendLess': '少',
      'activity.legendMore': '多',
      'activity.empty': '最近 365 天还没有 Token 记录',
      'activity.sourceLoading': '正在读取 DeepSeek 账户用量…',
      'activity.sourceAccount': '数据来自 DeepSeek 平台账户，包含所有设备；仅今天在账户读取完整时参考本机读数。',
      'activity.partial': '其中 {count} 个时段读取失败，统计可能偏低。',
      'activity.stale': '平台刷新失败，显示的是上次成功读取的数据。',
      'activity.sourceLocal': '账户用量暂不可用，当前仅显示本机会话；请确认已登录 DeepSeek 账户。',
      'activity.noTokens': '无记录',
    }

    const en = {
      'title': 'Calendar',
      'showTokens': 'Show token usage',
      'prevYear': 'Previous year',
      'prevMonth': 'Previous month',
      'nextMonth': 'Next month',
      'nextYear': 'Next year',
      'today': 'Today',
      'relative.dayAgo': '1 day ago',
      'relative.daysAgo': '{days} days ago',
      'relative.dayLater': '1 day later',
      'relative.daysLater': '{days} days later',
      'weekday.mon': 'Mon',
      'weekday.tue': 'Tue',
      'weekday.wed': 'Wed',
      'weekday.thu': 'Thu',
      'weekday.fri': 'Fri',
      'weekday.sat': 'Sat',
      'weekday.sun': 'Sun',
      'activity.panel': 'Token activity',
      'activity.title': 'Token activity',
      'activity.subtitle': 'Daily token usage from the DeepSeek account and local Sessions',
      'activity.window': 'Last 365 days',
      'activity.total': 'Tokens',
      'activity.activeDays': 'Active days',
      'activity.peak': 'Peak day',
      'activity.longest': 'Longest streak (days)',
      'activity.heatTitle': 'Daily usage',
      'activity.legendLess': 'Less',
      'activity.legendMore': 'More',
      'activity.empty': 'No token records in the last 365 days',
      'activity.sourceLoading': 'Loading account-wide usage…',
      'activity.sourceAccount': 'Account-wide usage from the DeepSeek Platform, covering all devices; only today may use a larger local reading when the account read is complete.',
      'activity.partial': '{count} period(s) failed to load; totals may be low.',
      'activity.stale': 'The latest Platform refresh failed; showing the last successful reading.',
      'activity.sourceLocal': 'Account-wide usage is unavailable; showing this machine\'s Sessions only. Sign in to DeepSeek and try again.',
      'activity.noTokens': 'No records',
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
        }, 'dsh-calendar: styles')

        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-calendar: dictionaries')

        const refreshSessions = () => ctx.sessions.refresh()

        // A fresh cell id beside the shipped stats; no priority games.
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'calendar',
          order: 2,
          locale: NS,
          inject: () => ({ refreshSessions }),
        }, CalendarButton))

        // Sidebar row after 自动化任务 (order 10) and before the More button,
        // with its page in the root `main` keyed slot.
        const panelLabel = ctx.locale.bind(NS)
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: TOKEN_PANEL_ID,
          order: 20,
          locale: NS,
          label: () => panelLabel('activity.panel'),
        }, TokenActivityIcon))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: TOKEN_PANEL_ID,
          locale: NS,
          inject: () => ({ refreshSessions }),
        }, TokenActivityPanel))
      },
    }
  },
})
