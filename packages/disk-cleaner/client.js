/* Disk Cleaner — browser half.
 *
 * A right-Sidebar tab, not a conversation view: opening it never unmounts the
 * Chat. Everything happens inside this panel: pick a folder, run a read-only
 * scan, tick files, grant file-operation permission for the page session, then
 * confirm a one-off plan before a move or a permanent delete.
 *
 * Surfaces are deliberately transparent and every colour comes from a DSH
 * `--dsw-alias-*` token, so a wallpaper/glass theme stays visible and this
 * panel never paints its own background over it.
 *
 * The Host half is the authority: it bounds the scan, refuses protected paths,
 * and executes only a plan it issued to a completed scan after a second
 * acknowledgement. This module never writes a file.
 */

window.__ModuleLoader__.load({
  id: '@xiehaifeng717-ui/disk-cleaner',
  factory(require) {
    const React = require('react')
    const { useEffect, useMemo, useRef, useState } = React
    const h = React.createElement
    const NS = 'disk-cleaner'
    const TAB_ID = '@xiehaifeng717-ui/disk-cleaner'
    const TAB_KIND = 'disk-cleaner'
    const API = '/disk-cleaner'
    const POLL_MS = 700
    const JSON_HEADERS = { 'content-type': 'application/json' }
    const MIN_SIZES = [1, 5, 20, 100]
    const DEFAULT_MIN_SIZE = 5
    const SCAN_DEPTH = 6
    /** Host `MAX_SELECTION`; one plan stays a bounded, predictable operation. */
    const SELECTION_LIMIT = 100

    /** Readable byte size; no locale-specific grouping inside a value. */
    function formatBytes(bytes) {
      const value = Number(bytes)
      if (!Number.isFinite(value) || value <= 0) return '0 B'
      const units = ['B', 'KB', 'MB', 'GB', 'TB']
      let size = value
      let index = 0
      while (size >= 1024 && index < units.length - 1) {
        size /= 1024
        index += 1
      }
      const digits = index === 0 || size >= 100 ? 0 : size >= 10 ? 1 : 2
      return `${size.toFixed(digits)} ${units[index]}`
    }

    /** Day precision for a file timestamp. */
    function formatDate(mtimeMs) {
      const value = Number(mtimeMs)
      if (!Number.isFinite(value) || value <= 0) return ''
      try {
        return new Date(value).toLocaleDateString()
      } catch {
        return ''
      }
    }

    /** Compact elapsed time for the progress card. */
    function formatDuration(ms) {
      const value = Number(ms)
      if (!Number.isFinite(value)) return '0s'
      const seconds = Math.max(0, Math.round(value / 1000))
      if (seconds < 60) return `${seconds}s`
      const minutes = Math.floor(seconds / 60)
      return `${minutes}m ${seconds % 60}s`
    }

    /** Grouped integer for counters. */
    function formatCount(value) {
      try {
        return Number(value).toLocaleString()
      } catch {
        return String(value)
      }
    }

    /**
     * Read a JSON response, surfacing the Host's stable error code.
     * @param {string} url - same-origin endpoint.
     * @param {object} [options] - fetch options.
     * @param {number} [timeoutMs] - hard bound for one request.
     * @returns {Promise<object>} parsed JSON body.
     */
    async function requestJson(url, options = {}, timeoutMs = 20000) {
      let signal
      try {
        signal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
          ? AbortSignal.timeout(timeoutMs)
          : undefined
      } catch {
        signal = undefined
      }
      let response
      try {
        response = await fetch(url, {
          credentials: 'same-origin',
          cache: 'no-store',
          ...(signal === undefined ? {} : { signal }),
          ...options,
        })
      } catch (error) {
        const failure = new Error('network')
        failure.code = error?.name === 'TimeoutError' ? 'timeout' : 'network'
        throw failure
      }
      const text = await response.text()
      let body = {}
      try {
        body = text === '' ? {} : JSON.parse(text)
      } catch {
        body = {}
      }
      if (!response.ok) {
        const failure = new Error(typeof body.message === 'string' ? body.message : `HTTP ${response.status}`)
        failure.code = typeof body.error === 'string' ? body.error : 'internal'
        failure.status = response.status
        failure.body = body
        throw failure
      }
      return body
    }

    /**
     * Localize a failure by its stable code, with a generic fallback.
     * @param {(key: string, params?: object) => string} t - bound locale seat.
     * @param {object | undefined} error - thrown failure.
     * @returns {string} user-facing text.
     */
    function errorText(t, error) {
      const code = typeof error?.code === 'string' && error.code !== '' ? error.code : 'unknown'
      const key = `err.${code}`
      const text = t(key)
      return text === key ? t('err.unknown') : text
    }

    /** Localize one per-file result reason. */
    function reasonText(t, code) {
      const key = `err.${typeof code === 'string' ? code : 'unknown'}`
      const text = t(key)
      return text === key ? t('err.unknown') : text
    }

    const ICON = h('svg', {
      viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': true, focusable: 'false',
    },
    h('ellipse', {
      cx: 7, cy: 8.6, rx: 4.6, ry: 4.6, fill: 'none', stroke: 'currentColor', strokeWidth: 1.3,
    }),
    h('circle', { cx: 7, cy: 8.6, r: 1.5, fill: 'currentColor' }),
    h('path', {
      d: 'M12.6 2.2l.55 1.35 1.35.55-1.35.55-.55 1.35-.55-1.35-1.35-.55 1.35-.55z',
      fill: 'currentColor',
    }))

    const LOCK_ICON = h('svg', {
      viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true, focusable: 'false',
    },
    h('rect', {
      x: 3.2, y: 7, width: 9.6, height: 6.5, rx: 1.5,
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.2,
    }),
    h('path', {
      d: 'M5.4 7V5.2a2.6 2.6 0 0 1 5.2 0V7',
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.2,
    }))

    const SHIELD_ICON = h('svg', {
      viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true, focusable: 'false',
    },
    h('path', {
      d: 'M8 1.8l4.8 1.7v4.1c0 2.8-1.9 4.9-4.8 5.9-2.9-1-4.8-3.1-4.8-5.9V3.5z',
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinejoin: 'round',
    }),
    h('path', {
      d: 'M5.9 8.1l1.5 1.5 2.8-3',
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.3,
      strokeLinecap: 'round', strokeLinejoin: 'round',
    }))

    const FOLDER_ICON = h('svg', {
      viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true, focusable: 'false',
    },
    h('path', {
      d: 'M2 4.5a1.3 1.3 0 0 1 1.3-1.3h2.4l1.2 1.3h5.8a1.3 1.3 0 0 1 1.3 1.3v6.1a1.3 1.3 0 0 1-1.3 1.3H3.3A1.3 1.3 0 0 1 2 11.9z',
      fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinejoin: 'round',
    }))

    /** One line icon per Windows shell folder, mirroring Explorer's list. */
    function placeIcon(id) {
      const common = {
        viewBox: '0 0 16 16',
        width: 16,
        height: 16,
        'aria-hidden': true,
        focusable: 'false',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }
      if (id === 'desktop') {
        return h('svg', common,
          h('rect', { x: 2, y: 3, width: 12, height: 8.5, rx: 1.2 }),
          h('path', { d: 'M5.5 13.5h5M8 11.5v2' }))
      }
      if (id === 'downloads') {
        return h('svg', common,
          h('path', { d: 'M8 2.5v7M5.2 6.7 8 9.5l2.8-2.8' }),
          h('path', { d: 'M3 11.5v1.2c0 .7.6 1.3 1.3 1.3h7.4c.7 0 1.3-.6 1.3-1.3v-1.2' }))
      }
      if (id === 'documents') {
        return h('svg', common,
          h('path', { d: 'M4 2.5h5l3 3v8H4z' }),
          h('path', { d: 'M9 2.5v3h3M6 8h4M6 10.5h4' }))
      }
      if (id === 'pictures') {
        return h('svg', common,
          h('rect', { x: 2.5, y: 3.5, width: 11, height: 9, rx: 1.2 }),
          h('circle', { cx: 5.8, cy: 6.8, r: 1.1, fill: 'currentColor', stroke: 'none' }),
          h('path', { d: 'M3.5 11.5 6.5 8.5l2 2 1.5-1.5 2.5 2.5' }))
      }
      if (id === 'music') {
        return h('svg', common,
          h('path', { d: 'M6.5 12.2V5.1l5.5-1.1v7.1' }),
          h('circle', { cx: 5, cy: 12.2, r: 1.5 }),
          h('circle', { cx: 10.5, cy: 11.1, r: 1.5 }))
      }
      if (id === 'videos') {
        return h('svg', common,
          h('rect', { x: 2.5, y: 4, width: 11, height: 8, rx: 1.5 }),
          h('path', { d: 'M6.8 6.4 10 8l-3.2 1.6z', fill: 'currentColor', stroke: 'none' }))
      }
      return FOLDER_ICON
    }

    const CSS = [
      // Transparent by design: the right Sidebar already owns the surface a
      // wallpaper/glass theme controls. This panel adds borders and text only.
      '.dc-root{box-sizing:border-box;display:flex;flex-direction:column;width:100%;height:100%;min-height:0;background:transparent;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5}',
      '.dc-head{display:flex;align-items:flex-start;gap:10px;padding:12px 12px 8px;flex:none}',
      '.dc-head-icon{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:28px;height:28px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);flex:none}',
      '.dc-head-icon svg{width:16px;height:16px}',
      '.dc-head-text{min-width:0;flex:1}',
      '.dc-title{margin:0;font-size:14px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-primary)}',
      '.dc-subtitle{margin:1px 0 0;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}',
      '.dc-auth{display:flex;align-items:center;gap:8px;margin:0 12px 8px;padding:6px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;flex:none}',
      '.dc-auth.is-on{border-color:var(--dsw-alias-state-success-primary)}',
      '.dc-auth-icon{display:inline-flex;flex:none;color:var(--dsw-alias-label-tertiary)}',
      '.dc-auth.is-on .dc-auth-icon{color:var(--dsw-alias-state-success-primary)}',
      '.dc-auth-text{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dc-link{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:24px;padding:0 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;cursor:pointer;white-space:nowrap;flex:none}',
      '@media (hover:hover){.dc-link:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}',
      '.dc-link:disabled{opacity:.45;cursor:default;background:transparent}',
      '.dc-head-actions{display:inline-flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;min-width:0}',
      '.dc-alert{display:flex;align-items:flex-start;gap:8px;margin:0 12px 8px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;flex:none;white-space:pre-line;overflow-wrap:anywhere}',
      '.dc-alert.is-error{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}',
      '.dc-alert-text{flex:1;min-width:0}',
      '.dc-alert-close{border:0;background:transparent;color:inherit;font:inherit;line-height:16px;padding:0 2px;cursor:pointer;opacity:.75;flex:none}',
      '.dc-scroll{flex:1;min-height:0;overflow-y:auto;padding:0 12px 12px;display:flex;flex-direction:column;gap:10px;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}',
      '.dc-card{display:flex;flex-direction:column;gap:8px;padding:10px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:transparent;min-width:0}',
      '.dc-card-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 8px;min-height:18px;font-size:12px;color:var(--dsw-alias-label-secondary)}',
      '.dc-section-title{margin:0;font-size:13px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-primary)}',
      '.dc-label{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}',
      '.dc-muted{min-width:0;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dc-scope{font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;font-variant-numeric:tabular-nums}',
      '.dc-chips{display:flex;flex-wrap:wrap;gap:6px}',
      '.dc-chip{display:inline-flex;align-items:center;gap:6px;box-sizing:border-box;min-height:26px;padding:1px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:18px;cursor:pointer}',
      '@media (hover:hover){.dc-chip:hover{background:var(--dsw-alias-interactive-bg-hover)}}',
      '.dc-chip[data-active="true"]{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}',
      '.dc-chip-meta{color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}',
      '.dc-chip[data-active="true"] .dc-chip-meta{color:var(--dsw-alias-brand-primary)}',
      '.dc-places{display:flex;flex-direction:column;gap:2px}',
      '.dc-place{display:flex;align-items:center;gap:8px;box-sizing:border-box;width:100%;min-width:0;padding:5px 6px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;text-align:left;cursor:pointer}',
      '@media (hover:hover){.dc-place:hover{background:var(--dsw-alias-interactive-bg-hover)}}',
      '.dc-place[data-active="true"]{box-shadow:inset 0 0 0 1px var(--dsw-alias-brand-primary)}',
      '.dc-place:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.dc-place-icon{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;flex:none;color:var(--dsw-alias-label-tertiary)}',
      '.dc-place[data-active="true"] .dc-place-icon{color:var(--dsw-alias-brand-primary)}',
      '.dc-place-body{display:flex;flex-direction:column;gap:0;min-width:0;flex:1}',
      '.dc-place-name{font-size:12px;line-height:17px;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dc-place[data-active="true"] .dc-place-name{color:var(--dsw-alias-brand-primary)}',
      '.dc-place-path{font-size:10px;line-height:14px;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dc-place-check{width:12px;flex:none;text-align:center;font-size:12px;line-height:16px;color:var(--dsw-alias-label-tertiary)}',
      '.dc-place[data-active="true"] .dc-place-check{color:var(--dsw-alias-brand-primary)}',
      '.dc-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}',
      '.dc-primary,.dc-ghost,.dc-danger{box-sizing:border-box;min-height:28px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px;cursor:pointer}',
      '.dc-primary{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}',
      '.dc-danger{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}',
      '@media (hover:hover){.dc-primary:hover,.dc-ghost:hover,.dc-danger:hover{background:var(--dsw-alias-interactive-bg-hover)}}',
      '.dc-primary:disabled,.dc-ghost:disabled,.dc-danger:disabled{opacity:.45;cursor:default;background:transparent}',
      '.dc-primary:focus-visible,.dc-ghost:focus-visible,.dc-danger:focus-visible,.dc-chip:focus-visible,.dc-dir:focus-visible,.dc-link:focus-visible,.dc-input:focus-visible,.dc-header-button:focus-visible,.dc-alert-close:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.dc-hint{margin:0;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}',
      '.dc-warn{margin:0;font-size:11px;line-height:16px;color:var(--dsw-alias-state-warn-primary);overflow-wrap:anywhere}',
      '.dc-error{margin:0;font-size:11px;line-height:16px;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere;white-space:pre-line}',
      '.dc-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px;margin:0}',
      '.dc-stats>div{min-width:0}',
      '.dc-stats dt{font-size:10px;line-height:14px;color:var(--dsw-alias-label-tertiary)}',
      '.dc-stats dd{margin:0;font-size:13px;line-height:18px;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dc-scan-head{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--dsw-alias-label-secondary)}',
      '.dc-spinner{width:14px;height:14px;flex:none;border:1.5px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-brand-primary);border-radius:50%;animation:dc-spin .9s linear infinite}',
      '@keyframes dc-spin{to{transform:rotate(360deg)}}',
      '.dc-folders{display:flex;flex-direction:column;gap:4px}',
      '.dc-folder{display:flex;align-items:center;gap:8px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);min-width:0}',
      '.dc-folder-name{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dc-folder-size{flex:none;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}',
      '.dc-check{display:inline-flex;align-items:center;gap:6px;min-width:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);cursor:pointer}',
      '.dc-check input{accent-color:var(--dsw-alias-brand-primary);width:14px;height:14px;margin:0;flex:none}',
      '.dc-files{display:flex;flex-direction:column;gap:2px;max-height:min(46vh,520px);overflow-y:auto;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}',
      '.dc-file{display:flex;align-items:flex-start;gap:8px;min-width:0;padding:6px;border-radius:8px;cursor:pointer}',
      '@media (hover:hover){.dc-file:hover{background:var(--dsw-alias-interactive-bg-hover)}}',
      '.dc-file-static{cursor:default}',
      '@media (hover:hover){.dc-file-static:hover{background:transparent}}',
      '.dc-file input{accent-color:var(--dsw-alias-brand-primary);width:14px;height:14px;margin:2px 0 0;flex:none}',
      '.dc-file-body{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1}',
      '.dc-file-name{font-size:12px;line-height:17px;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dc-file-path{font-size:10px;line-height:14px;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dc-file-meta{display:flex;flex-direction:column;align-items:flex-end;gap:1px;flex:none;font-variant-numeric:tabular-nums}',
      '.dc-file-size{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary)}',
      '.dc-file-date{font-size:10px;line-height:14px;color:var(--dsw-alias-label-tertiary)}',
      '.dc-foot{display:flex;align-items:center;gap:8px;flex:none;padding:8px 12px;border-top:1px solid var(--dsw-alias-border-l1);background:transparent}',
      '.dc-foot-text{min-width:0;flex:1;font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dc-foot-actions{display:flex;gap:6px;flex:none}',
      '.dc-foot-actions .dc-primary,.dc-foot-actions .dc-ghost,.dc-foot-actions .dc-danger{min-height:26px;padding:0 10px}',
      '.dc-pathbar{display:flex;align-items:center;gap:6px}',
      '.dc-input{box-sizing:border-box;flex:1;min-width:0;min-height:28px;padding:3px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px}',
      '.dc-input::placeholder{color:var(--dsw-alias-label-tertiary)}',
      '.dc-dirs{display:flex;flex-direction:column;gap:1px;max-height:min(40vh,460px);overflow-y:auto;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}',
      '.dc-dir{display:flex;align-items:center;gap:8px;box-sizing:border-box;width:100%;min-width:0;padding:6px 8px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;text-align:left;cursor:pointer}',
      '@media (hover:hover){.dc-dir:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}',
      '.dc-dir svg{width:14px;height:14px;flex:none;opacity:.8}',
      '.dc-dir span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dc-dest{display:flex;flex-direction:column;gap:2px}',
      '.dc-list{margin:0;padding-left:18px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}',
      '.dc-list li{margin:2px 0}',
      '.dc-ack{align-items:flex-start}',
      '.dc-ack input{margin-top:2px}',
      '.dc-badge{flex:none;padding:0 6px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;font-size:10px;line-height:16px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}',
      '.dc-empty{display:flex;flex-direction:column;gap:6px}',
      '.dc-failures{display:flex;flex-direction:column;gap:4px;max-height:240px;overflow-y:auto;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2)}',
      '.dc-failure{font-size:11px;line-height:16px;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}',
      '.dc-failure-path{display:block;color:var(--dsw-alias-label-secondary);word-break:break-all}',
      '.dc-header-button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:28px;height:28px;padding:0;border:.5px solid transparent;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}',
      '@media (hover:hover){.dc-header-button:hover{background:var(--dsw-alias-interactive-bg-hover)}}',
      '.dc-header-button svg{width:16px;height:16px}',
      '@media (max-width:360px){.dc-stats{grid-template-columns:1fr}}',
    ].join('\n')

    const zh = {
      'tab.title': '磁盘清理',
      'tab.open': '打开磁盘清理',
      'guide.title': '清理磁盘空间',
      'guide.description': '扫描选定文件夹里的大文件，勾选后移动或永久删除；所有操作都需要你再次确认。',
      'title': '磁盘清理',
      'subtitle': '只读扫描 · 操作需授权',
      'permission.on': '已允许修改文件（本次面板）',
      'permission.off': '文件操作未授权',
      'permission.grant': '允许',
      'permission.revoke': '撤销',
      'permission.grantedNotice': '已允许本次页面修改文件；每个操作仍需再次确认。',
      'permission.revoked': '已撤销文件操作权限。',
      'permission.requiredShort': '先允许文件操作',
      'permission.title': '允许修改文件？',
      'permission.body': '授权后，本面板才能移动或删除文件。授权只在当前面板有效，关闭页签或刷新页面后重置。',
      'permission.p1': '只作用于你在扫描结果里勾选、并在下一步再次确认的文件。',
      'permission.p2': '每个操作生成一次性计划，2 分钟内有效，执行前会重新核对文件大小与修改时间。',
      'permission.p3': '不向 agent 提供任何工具；移动/删除只能从本面板发起。',
      'permission.p4': '永久删除不进入回收站；系统目录、DSH 配置目录和磁盘根目录文件会被拒绝。',
      'permission.allow': '允许本次页面会话',
      'permission.cancel': '取消',
      'permission.scopeHint': '扫描和浏览目录是只读的，不受此开关限制。',
      'scope.label': '扫描位置',
      'scope.browse': '浏览',
      'scope.empty': '还没有选择文件夹',
      'suggest.desktop': '桌面',
      'suggest.downloads': '下载',
      'suggest.documents': '文档',
      'suggest.pictures': '图片',
      'suggest.music': '音乐',
      'suggest.videos': '视频',
      'places.title': '用户文件夹',
      'places.subtitle': 'Windows 常用位置',
      'places.hint': '点击会把上方「扫描位置」切换到该文件夹；扫描只读，移动/删除仍需授权与二次确认。',
      'places.empty': '没有找到常用文件夹，请用「浏览」选择。',
      'minSize.label': '最小文件大小',
      'scan.start': '开始扫描',
      'scan.starting': '正在启动…',
      'scan.hint': '只读取文件名、大小与修改时间，不读取文件内容；扫描期间可以随时停止。',
      'scan.running': '正在扫描…',
      'scan.cancelling': '正在停止…',
      'scan.cancel': '停止扫描',
      'scan.runningHint': '关闭面板不会中断扫描；大目录可能需要一两分钟。',
      'scan.cancelled': '已停止扫描。',
      'scan.reconnecting': '与 Host 的连接中断，正在继续查询扫描进度…',
      'scan.elapsed': '已用时间',
      'results.scope': '扫描结果',
      'results.back': '返回扫描',
      'results.change': '更换目录',
      'results.rescan': '重新扫描',
      'results.files': '大文件',
      'results.scannedFiles': '已扫描文件',
      'results.scannedBytes': '已扫描大小',
      'results.dirs': '已扫描目录',
      'results.duration': '用时',
      'results.viewLast': '查看上次结果',
      'results.truncated': '扫描达到上限，结果可能不完整。可缩小目录或稍后重试。',
      'results.skipped': '已跳过 {count} 项（符号链接或系统目录）',
      'results.errors': '{count} 项无法读取',
      'folders.title': '占用最多的目录',
      'folders.hint': '按一级子目录汇总，仅供参考；本版本不直接删除目录。',
      'files.selectAll': '全选',
      'files.selectFirst': '全选前 {count} 个',
      'files.clearAll': '取消选择',
      'files.showing': '显示 {shown} / 共 {total} 个',
      'files.selected': '已选 {count} 项',
      'files.limit': '一次最多处理 {count} 个文件，请分批操作。',
      'files.emptyTitle': '没有发现大文件',
      'files.emptyHint': '试着降低最小文件大小，或换一个更具体的文件夹。',
      'files.adjust': '调整条件',
      'action.move': '移动…',
      'action.delete': '永久删除',
      'picker.scopeTitle': '选择扫描文件夹',
      'picker.moveTitle': '选择移动目标',
      'picker.cancel': '取消',
      'picker.go': '前往',
      'picker.parent': '上一级',
      'picker.empty': '这个文件夹里没有子目录',
      'picker.chooseScope': '扫描此文件夹',
      'picker.chooseMove': '移动到此处',
      'picker.hint': '也可以直接输入路径后点“前往”。符号链接目录不会列出。',
      'picker.pathPlaceholder': '输入绝对路径',
      'picker.loading': '正在读取…',
      'confirm.deleteTitle': '确认永久删除',
      'confirm.moveTitle': '确认移动',
      'confirm.destination': '目标文件夹',
      'confirm.total': '合计大小',
      'confirm.count': '文件数量',
      'confirm.warningDelete': '删除后无法恢复，也不会进入回收站。',
      'confirm.warningMove': '目标位置已有任意同名文件时，整批移动会被拒绝，不会覆盖；执行期间才出现的同名文件会跳过并报告。',
      'confirm.ackDelete': '我确认永久删除这 {count} 个文件',
      'confirm.ackMove': '我确认把这 {count} 个文件移动到目标文件夹',
      'confirm.cancel': '返回',
      'confirm.delete': '永久删除',
      'confirm.move': '移动',
      'confirm.executing': '正在处理…',
      'confirm.progress': '已处理 {processed} / {total} 个文件',
      'confirm.expiry': '这个计划 2 分钟内有效，只能执行一次。关闭页签或刷新后，未执行的计划最迟 2 分钟后过期。',
      'confirm.stop': '停止后续文件',
      'execution.stopping': '已请求停止，当前文件结束后不再处理剩余文件。',
      'execution.reconnecting': '与 Host 的连接中断，正在继续查询执行进度…',
      'done.title': '操作完成',
      'done.stopped': '操作已停止',
      'done.succeeded': '成功',
      'done.failed': '失败',
      'done.freed': '释放空间',
      'done.moved': '移动大小',
      'done.failures': '未处理的文件',
      'done.back': '返回结果',
      'done.backToScan': '返回扫描',
      'err.unknown': '操作失败，请重试。',
      'err.network': '无法连接 Host，请稍后重试。',
      'err.timeout': '请求超时。',
      'err.bad-path': '路径无效。',
      'err.relative-path': '请输入绝对路径。',
      'err.unc-path': '不支持 UNC 或设备命名空间路径，请使用盘符路径。',
      'err.protected-root': '这个文件夹是系统保留位置（如回收站、系统卷信息），不能作为扫描根目录。',
      'err.not-found': '路径不存在。',
      'err.not-a-directory': '不是文件夹。',
      'err.not-readable': '没有权限读取该位置。',
      'err.list-failed': '无法列出这个文件夹。',
      'err.scan-busy': '已有扫描在进行，请等它结束或先停止。',
      'err.scan-not-found': '扫描已过期，请重新扫描。',
      'err.scan-not-ready': '扫描还没结束。',
      'err.scan-failed': '扫描失败。',
      'err.selection-invalid': '选择无效，请重新勾选。',
      'err.action-invalid': '不支持的操作。',
      'err.destination-required': '请选择目标文件夹。',
      'err.destination-conflict': '目标文件夹里已有同名文件。',
      'err.destination-protected': '不能移动到系统或 DSH 目录。',
      'err.protected': '包含受保护的文件，已拒绝。',
      'err.file-changed': '文件在扫描后发生了变化，请重新扫描。',
      'err.acknowledge-required': '需要先勾选确认。',
      'err.plan-not-found': '操作计划已失效。',
      'err.plan-expired': '操作计划已过期，请重新确认。',
      'err.execution-not-found': '执行记录已过期。',
      'err.execution-failed': '执行中断，请重新扫描确认。',
      'err.execution-busy': '已有文件操作在执行，请等它结束或先停止。',
      'err.cancelled': '操作已停止；剩余文件未处理，已完成的改动不会回滚。',
      'err.state-unknown': '文件操作超时，状态未知；请重新扫描并核对该文件是否仍在原处。',
      'err.destination-changed': '目标文件夹在确认后发生了变化，已停止。',
      'err.permission-denied': '没有权限执行该操作。',
      'err.busy': '文件正被占用。',
      'err.missing': '文件已不存在。',
      'err.target-exists': '目标位置已有同名文件。',
      'err.changed': '文件已变化。',
      'err.failed': '操作失败。',
      'err.cross-volume': '跨磁盘移动失败。',
      'err.copy-verify-failed': '复制校验失败，已保留源文件并清理目标副本。',
      'err.body-too-large': '请求过大。',
      'err.bad-json': '请求格式错误。',
      'err.internal': 'Host 内部错误。',
      'err.not-authorized': '请先允许文件操作。',
      'common.close': '关闭',
    }

    const en = {
      'tab.title': 'Disk cleaner',
      'tab.open': 'Open disk cleaner',
      'guide.title': 'Free up disk space',
      'guide.description': 'Scan a folder for large files, then move or permanently delete the ones you select; every operation needs your confirmation.',
      'title': 'Disk cleaner',
      'subtitle': 'Read-only scan · operations need permission',
      'permission.on': 'File changes allowed (this panel)',
      'permission.off': 'File changes are not allowed',
      'permission.grant': 'Allow',
      'permission.revoke': 'Revoke',
      'permission.grantedNotice': 'File changes are now allowed for this page; each operation still needs confirmation.',
      'permission.revoked': 'File-change permission revoked.',
      'permission.requiredShort': 'Allow file changes first',
      'permission.title': 'Allow file changes?',
      'permission.body': 'This panel can move or delete files only after you allow it. The grant lasts for this panel and resets when you close the tab or reload the page.',
      'permission.p1': 'It applies only to files you check in the scan result and confirm in the next step.',
      'permission.p2': 'Every operation becomes a one-off plan valid for 2 minutes; each file’s size and modification time are re-checked before it runs.',
      'permission.p3': 'No agent tool is exposed; moves and deletes can only be started from this panel.',
      'permission.p4': 'Permanent delete bypasses the Recycle Bin; system directories, the DSH configuration directory, and volume-root files are refused.',
      'permission.allow': 'Allow for this page session',
      'permission.cancel': 'Cancel',
      'permission.scopeHint': 'Scanning and folder browsing are read-only and do not depend on this switch.',
      'scope.label': 'Scan location',
      'scope.browse': 'Browse',
      'scope.empty': 'No folder selected yet',
      'suggest.desktop': 'Desktop',
      'suggest.downloads': 'Downloads',
      'suggest.documents': 'Documents',
      'suggest.pictures': 'Pictures',
      'suggest.music': 'Music',
      'suggest.videos': 'Videos',
      'places.title': 'User folders',
      'places.subtitle': 'Windows places',
      'places.hint': 'Clicking one sets the scan location above; scanning is read-only, and moving or deleting still needs permission and a second confirmation.',
      'places.empty': 'No common user folder was found; use Browse instead.',
      'minSize.label': 'Minimum file size',
      'scan.start': 'Start scan',
      'scan.starting': 'Starting…',
      'scan.hint': 'Reads names, sizes, and modification times only, never file contents; you can stop the scan at any time.',
      'scan.running': 'Scanning…',
      'scan.cancelling': 'Stopping…',
      'scan.cancel': 'Stop scan',
      'scan.runningHint': 'Closing the panel does not stop the scan; a large folder can take a minute or two.',
      'scan.cancelled': 'Scan stopped.',
      'scan.reconnecting': 'Lost contact with the Host; still reconnecting to the scan…',
      'scan.elapsed': 'Elapsed',
      'results.scope': 'Scan result',
      'results.back': 'Back',
      'results.change': 'Change folder',
      'results.rescan': 'Rescan',
      'results.files': 'Large files',
      'results.scannedFiles': 'Files scanned',
      'results.scannedBytes': 'Size scanned',
      'results.dirs': 'Folders scanned',
      'results.duration': 'Took',
      'results.viewLast': 'View last result',
      'results.truncated': 'The scan hit its limit, so results may be incomplete. Try a narrower folder or scan again later.',
      'results.skipped': 'Skipped {count} items (symlinks or system folders)',
      'results.errors': '{count} items could not be read',
      'folders.title': 'Largest folders',
      'folders.hint': 'Totals by first-level folder, for reference only; this version does not delete folders.',
      'files.selectAll': 'Select all',
      'files.selectFirst': 'Select first {count}',
      'files.clearAll': 'Clear selection',
      'files.showing': 'Showing {shown} of {total}',
      'files.selected': '{count} selected',
      'files.limit': 'Up to {count} files per operation; process them in batches.',
      'files.emptyTitle': 'No large files found',
      'files.emptyHint': 'Try a smaller minimum size or a more specific folder.',
      'files.adjust': 'Adjust options',
      'action.move': 'Move…',
      'action.delete': 'Delete permanently',
      'picker.scopeTitle': 'Choose a folder to scan',
      'picker.moveTitle': 'Choose a destination',
      'picker.cancel': 'Cancel',
      'picker.go': 'Go',
      'picker.parent': 'Parent',
      'picker.empty': 'No subfolders here',
      'picker.chooseScope': 'Scan this folder',
      'picker.chooseMove': 'Move here',
      'picker.hint': 'You can also type a path and choose Go. Symlinked folders are not listed.',
      'picker.pathPlaceholder': 'Type an absolute path',
      'picker.loading': 'Loading…',
      'confirm.deleteTitle': 'Confirm permanent delete',
      'confirm.moveTitle': 'Confirm move',
      'confirm.destination': 'Destination',
      'confirm.total': 'Total size',
      'confirm.count': 'Files',
      'confirm.warningDelete': 'Deleted files cannot be recovered and do not go to the Recycle Bin.',
      'confirm.warningMove': 'If any destination name already exists, the whole move is refused and nothing is overwritten; a name that appears during execution is skipped and reported.',
      'confirm.ackDelete': 'I confirm permanently deleting these {count} files',
      'confirm.ackMove': 'I confirm moving these {count} files to the destination',
      'confirm.cancel': 'Back',
      'confirm.delete': 'Delete permanently',
      'confirm.move': 'Move',
      'confirm.executing': 'Working…',
      'confirm.progress': 'Processed {processed} of {total} files',
      'confirm.expiry': 'This plan is valid for 2 minutes and can run once. If you close the tab or reload, an unexecuted plan expires after 2 minutes at the latest.',
      'confirm.stop': 'Stop after this file',
      'execution.stopping': 'Stop requested; remaining files will be skipped after the current one.',
      'execution.reconnecting': 'Lost contact with the Host; still reconnecting to the execution…',
      'done.title': 'Done',
      'done.stopped': 'Operation stopped',
      'done.succeeded': 'Succeeded',
      'done.failed': 'Failed',
      'done.freed': 'Freed',
      'done.moved': 'Moved',
      'done.failures': 'Files not processed',
      'done.back': 'Back to results',
      'done.backToScan': 'Back to scan',
      'err.unknown': 'The operation failed; try again.',
      'err.network': 'Could not reach the Host; try again.',
      'err.timeout': 'The request timed out.',
      'err.bad-path': 'Invalid path.',
      'err.relative-path': 'Enter an absolute path.',
      'err.unc-path': 'UNC and device-namespace paths are not supported; use a drive-letter path.',
      'err.protected-root': 'That folder is a reserved system location (for example the Recycle Bin or System Volume Information) and cannot be used as a scan root.',
      'err.not-found': 'The path does not exist.',
      'err.not-a-directory': 'That path is not a folder.',
      'err.not-readable': 'No permission to read that location.',
      'err.list-failed': 'Could not list that folder.',
      'err.scan-busy': 'A scan is already running; stop it or wait for it to finish.',
      'err.scan-not-found': 'The scan expired; scan again.',
      'err.scan-not-ready': 'The scan has not finished yet.',
      'err.scan-failed': 'The scan failed.',
      'err.selection-invalid': 'The selection is invalid; select files again.',
      'err.action-invalid': 'Unsupported action.',
      'err.destination-required': 'Choose a destination folder.',
      'err.destination-conflict': 'The destination already has files with these names.',
      'err.destination-protected': 'Cannot move into a system or DSH directory.',
      'err.protected': 'Includes protected files and was refused.',
      'err.file-changed': 'Files changed after the scan; scan again.',
      'err.acknowledge-required': 'Confirm with the checkbox first.',
      'err.plan-not-found': 'The operation plan is no longer valid.',
      'err.plan-expired': 'The plan expired; confirm again.',
      'err.execution-not-found': 'The execution record expired.',
      'err.execution-failed': 'The execution stopped; scan again to confirm the result.',
      'err.execution-busy': 'Another file operation is running; wait for it or stop it first.',
      'err.cancelled': 'The operation stopped. Remaining files were not processed, and completed changes were not rolled back.',
      'err.state-unknown': 'A file operation timed out and its state is unknown; scan again and check whether the file is still there.',
      'err.destination-changed': 'The destination changed after you confirmed; the operation stopped.',
      'err.permission-denied': 'No permission to perform that operation.',
      'err.busy': 'The file is in use.',
      'err.missing': 'The file no longer exists.',
      'err.target-exists': 'A file with that name already exists at the destination.',
      'err.changed': 'The file changed.',
      'err.failed': 'The operation failed.',
      'err.cross-volume': 'The cross-volume move failed.',
      'err.copy-verify-failed': 'Copy verification failed; the source was kept.',
      'err.body-too-large': 'The request was too large.',
      'err.bad-json': 'Malformed request.',
      'err.internal': 'Internal Host error.',
      'err.not-authorized': 'Allow file changes first.',
      'common.close': 'Close',
    }

    /**
     * The panel. All views share one root so focus, width, and transparency do
     * not change when the user moves from scan to confirmation.
     */
    function DiskCleanerView(props) {
      const { t } = props
      const [roots, setRoots] = useState({ drives: [], suggestions: [] })
      const [scope, setScope] = useState('')
      const [minSizeMb, setMinSizeMb] = useState(DEFAULT_MIN_SIZE)
      const [view, setView] = useState('main')
      const [scanId, setScanId] = useState(null)
      const [scan, setScan] = useState(null)
      const [result, setResult] = useState(null)
      const [selected, setSelected] = useState(() => new Set())
      const [authorized, setAuthorized] = useState(false)
      const [permissionReturn, setPermissionReturn] = useState('main')
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const [notice, setNotice] = useState('')
      const [cancelling, setCancelling] = useState(false)
      const [elapsedMs, setElapsedMs] = useState(0)
      const [picker, setPicker] = useState(null)
      const [plan, setPlan] = useState(null)
      const [ack, setAck] = useState(false)
      const [outcome, setOutcome] = useState(null)
      const [executionId, setExecutionId] = useState(null)
      const [execution, setExecution] = useState(null)
      const mountedRef = useRef(true)
      const scrollRef = useRef(null)
      const panelRef = useRef(null)
      const pickerRequestRef = useRef(0)
      const planRequestRef = useRef(0)
      const cancelRevokeRef = useRef(false)

      useEffect(() => {
        mountedRef.current = true
        return () => { mountedRef.current = false }
      }, [])

      // Re-adopt a scan that is still running after this tab was closed or
      // remounted; the Host keeps the scan record until it finishes.
      useEffect(() => {
        let alive = true
        requestJson(`${API}/scan/active`).then(body => {
          if (!alive || !mountedRef.current) return
          if (typeof body?.scanId === 'string' && body.status === 'running') {
            setScanId(body.scanId)
            setScan(body)
            setView('scanning')
          }
        }).catch(() => {})
        return () => { alive = false }
      }, [])

      // Read-only volume list; mounted only when the user opens this tab.
      useEffect(() => {
        let alive = true
        requestJson(`${API}/roots`).then(body => {
          if (!alive || !mountedRef.current) return
          const drives = Array.isArray(body.drives) ? body.drives : []
          const suggestions = Array.isArray(body.suggestions) ? body.suggestions : []
          setRoots({ drives, suggestions })
          const preferred = suggestions.find(entry => entry.id === 'downloads')?.path
            ?? suggestions[0]?.path
            ?? drives[0]?.path
            ?? ''
          setScope(current => (current !== '' ? current : preferred))
        }).catch(failure => {
          if (alive && mountedRef.current) setError(errorText(t, failure))
        })
        return () => { alive = false }
      }, [])

      // One request in flight, then wait. A transient failure retries a few
      // times before the panel gives up, so a busy Host does not lose the scan.
      useEffect(() => {
        if (view !== 'scanning' || scanId === null) return undefined
        let alive = true
        let timer = 0
        let failures = 0
        const tick = async () => {
          try {
            const body = await requestJson(`${API}/scan/${encodeURIComponent(scanId)}`)
            if (!alive || !mountedRef.current) return
            failures = 0
            setScan(body)
            if (body.status === 'done') {
              setResult(body.result ?? null)
              setSelected(new Set())
              setView('results')
              return
            }
            if (body.status === 'cancelled') {
              setScanId(null)
              setScan(null)
              setView('main')
              setNotice(t('scan.cancelled'))
              return
            }
            if (body.status === 'failed') {
              setScanId(null)
              setScan(null)
              setView('main')
              setError(t('err.scan-failed'))
              return
            }
            timer = setTimeout(tick, POLL_MS)
          } catch (failure) {
            if (!alive || !mountedRef.current) return
            if (failure?.code === 'scan-not-found') {
              setScanId(null)
              setScan(null)
              setView('main')
              setError(errorText(t, failure))
              return
            }
            failures += 1
            if (failures === 3) setNotice(t('scan.reconnecting'))
            timer = setTimeout(tick, Math.min(POLL_MS * 2 ** Math.min(failures, 4), 5000))
          }
        }
        void tick()
        return () => {
          alive = false
          if (timer !== 0) clearTimeout(timer)
        }
      }, [view, scanId])

      // Local elapsed timer so progress reads as alive even when counters rest.
      useEffect(() => {
        if (view !== 'scanning') return undefined
        const startedAt = scan?.startedAt
        if (typeof startedAt !== 'number') return undefined
        const timer = setInterval(() => {
          if (mountedRef.current) setElapsedMs(Date.now() - startedAt)
        }, 500)
        return () => clearInterval(timer)
      }, [view, scan?.startedAt])

      // Execute in the background and poll. A slow move no longer turns into a
      // client-side timeout while the Host keeps deleting files.
      useEffect(() => {
        if (executionId === null) return undefined
        let alive = true
        let timer = 0
        let failures = 0
        const tick = async () => {
          try {
            const body = await requestJson(`${API}/execute/${encodeURIComponent(executionId)}`, {}, 15000)
            if (!alive || !mountedRef.current) return
            failures = 0
            setExecution(body)
            if (body.status === 'running') {
              timer = setTimeout(tick, 500)
              return
            }
            setExecutionId(null)
            setBusy(false)
            if (cancelRevokeRef.current) {
              cancelRevokeRef.current = false
              setAuthorized(false)
            }
            // Both done and failed terminal records can contain successfully
            // processed files (for example "Stop after this file", a changed
            // destination, or a timed-out write). Reconcile them before the
            // outcome page so the result list never keeps files that are gone.
            const succeededPaths = new Set(
              (Array.isArray(body.results) ? body.results : [])
                .filter(entry => entry.ok)
                .map(entry => entry.path),
            )
            setResult(current => {
              if (current === null) return current
              const files = current.files.filter(file => !succeededPaths.has(file.path))
              return {
                ...current,
                files,
                summary: {
                  ...current.summary,
                  filesMatched: Math.max(0, (current.summary.filesMatched ?? 0) - (body.succeeded ?? 0)),
                },
              }
            })
            setSelected(new Set())
            setOutcome(body)
            setPlan(null)
            setAck(false)
            setView('done')
          } catch (failure) {
            if (!alive || !mountedRef.current) return
            if (failure?.code === 'execution-not-found') {
              setExecutionId(null)
              setBusy(false)
              setError(errorText(t, failure))
              setView('main')
              return
            }
            failures += 1
            if (failures === 3) setNotice(t('execution.reconnecting'))
            timer = setTimeout(tick, Math.min(1000 * 2 ** Math.min(failures, 3), 5000))
          }
        }
        void tick()
        return () => {
          alive = false
          if (timer !== 0) clearTimeout(timer)
        }
      }, [executionId])

      // Leaving the picker/results while /plan is in flight cancels the stale
      // confirmation: a late success must not reopen a screen the user left.
      useEffect(() => {
        if (view !== 'picker') planRequestRef.current += 1
      }, [view])

      // If the panel goes away while a plan is pending, tell the Host to drop
      // it. A consumed plan is already out of the map, so the extra call is a
      // harmless no-op after execution.
      useEffect(() => () => {
        if (plan === null) return
        void requestJson(`${API}/plan/${encodeURIComponent(plan.planId)}/cancel`, { method: 'POST' }, 10000).catch(() => {})
      }, [plan])

      // Escape backs out of every transient step. A confirmed plan is one-off,
      // and backing out also tells the Host to drop it.
      useEffect(() => {
        if (view !== 'picker' && view !== 'confirm' && view !== 'permission') return undefined
        const onKeyDown = event => {
          const panel = panelRef.current
          if (panel === null || panel.getClientRects().length === 0) return
          const style = window.getComputedStyle(panel)
          if (style.visibility === 'hidden' || style.display === 'none') return
          if (event.key !== 'Escape' || busy) return
          if (view === 'confirm') {
            const id = plan?.planId
            setPlan(null)
            setAck(false)
            setView(result === null ? 'main' : 'results')
            if (typeof id === 'string') {
              void requestJson(`${API}/plan/${encodeURIComponent(id)}/cancel`, { method: 'POST' }, 10000).catch(() => {})
            }
            return
          }
          if (view === 'picker') {
            setPicker(null)
            setView(result === null ? 'main' : 'results')
            return
          }
          setView(safePermissionReturn)
          setPermissionReturn('main')
        }
        document.addEventListener('keydown', onKeyDown)
        return () => document.removeEventListener('keydown', onKeyDown)
      }, [view, busy, plan, result, permissionReturn])

      const allIds = useMemo(
        () => (result?.files ?? []).map(file => file.id),
        [result],
      )
      const selectableCount = Math.min(allIds.length, SELECTION_LIMIT)
      const allSelected = selectableCount > 0 && selected.size >= selectableCount
      const selectAllLabel = allSelected
        ? t('files.clearAll')
        : allIds.length > SELECTION_LIMIT
          ? t('files.selectFirst', { count: SELECTION_LIMIT })
          : t('files.selectAll')
      const selectedBytes = useMemo(() => {
        if (result === null) return 0
        let total = 0
        for (const file of result.files) {
          if (selected.has(file.id)) total += file.size
        }
        return total
      }, [result, selected])

      const startScan = async () => {
        if (busy) return
        if (scope === '') {
          setError(t('err.bad-path'))
          return
        }
        setBusy(true)
        setError('')
        setNotice('')
        try {
          const body = await requestJson(`${API}/scan`, {
            method: 'POST',
            headers: JSON_HEADERS,
            body: JSON.stringify({
              path: scope,
              minSize: Math.round(minSizeMb * 1024 * 1024),
              depth: SCAN_DEPTH,
            }),
          }, 30000)
          if (!mountedRef.current) return
          setResult(null)
          setSelected(new Set())
          setOutcome(null)
          setScanId(body.scanId)
          setScan({ progress: { dirs: 0, files: 0, bytes: 0 }, startedAt: body.startedAt ?? Date.now() })
          setElapsedMs(0)
          setView('scanning')
        } catch (failure) {
          if (!mountedRef.current) return
          if (failure?.code === 'scan-busy' && typeof failure.body?.scanId === 'string') {
            setScanId(failure.body.scanId)
            setScan(null)
            setElapsedMs(0)
            setView('scanning')
            return
          }
          setError(errorText(t, failure))
        } finally {
          if (mountedRef.current) setBusy(false)
        }
      }

      const cancelScan = async () => {
        if (scanId === null || cancelling) return
        setCancelling(true)
        try {
          await requestJson(`${API}/scan/${encodeURIComponent(scanId)}/cancel`, { method: 'POST' }, 15000)
        } catch (failure) {
          if (mountedRef.current) setError(errorText(t, failure))
        } finally {
          if (mountedRef.current) setCancelling(false)
        }
      }

      const cancelExecution = async (alsoRevoke = false) => {
        if (alsoRevoke) cancelRevokeRef.current = true
        if (executionId === null || cancelling) return
        setCancelling(true)
        try {
          await requestJson(`${API}/execute/${encodeURIComponent(executionId)}/cancel`, { method: 'POST' }, 15000)
          if (mountedRef.current) {
            if (cancelRevokeRef.current) {
              cancelRevokeRef.current = false
              setAuthorized(false)
            }
            setNotice(t('execution.stopping'))
          }
        } catch (failure) {
          if (mountedRef.current) setError(errorText(t, failure))
        } finally {
          if (mountedRef.current) setCancelling(false)
        }
      }

      const loadDir = async path => {
        const request = pickerRequestRef.current + 1
        pickerRequestRef.current = request
        setPicker(current => (current === null ? current : { ...current, loading: true, error: '' }))
        try {
          const body = await requestJson(`${API}/list`, {
            method: 'POST',
            headers: JSON_HEADERS,
            body: JSON.stringify({ path }),
          }, 30000)
          if (!mountedRef.current || request !== pickerRequestRef.current) return
          setPicker(current => (current === null ? current : {
            ...current,
            path: body.path,
            parent: body.parent ?? null,
            dirs: Array.isArray(body.dirs) ? body.dirs : [],
            input: body.path,
            loading: false,
            error: '',
          }))
        } catch (failure) {
          if (!mountedRef.current || request !== pickerRequestRef.current) return
          setPicker(current => (current === null ? current : {
            ...current,
            loading: false,
            error: errorText(t, failure),
          }))
        }
      }

      /** The view the permission step should return to, preserving a scan or plan. */
      const currentReturnView = () => {
        if (view === 'results') return 'results'
        if (view === 'scanning') return 'scanning'
        if (view === 'picker') return 'picker'
        if (view === 'confirm') return 'confirm'
        if (view === 'done') return 'done'
        if (view === 'permission') return permissionReturn
        return 'main'
      }

      const openPicker = purpose => {
        if (purpose === 'move' && !authorized) {
          setPermissionReturn(currentReturnView())
          setView('permission')
          return
        }
        const start = purpose === 'move' ? (result?.root ?? scope) : scope
        setError('')
        setNotice('')
        setPicker({
          purpose,
          path: start,
          parent: null,
          dirs: [],
          input: start,
          loading: true,
          error: '',
        })
        setView('picker')
        void loadDir(start)
      }

      const closePicker = () => {
        setPicker(null)
        setView(result === null ? 'main' : 'results')
      }

      const chooseFolder = async () => {
        if (picker === null || picker.loading || picker.error !== '' || busy) return
        if (picker.purpose === 'scope') {
          setScope(picker.path)
          setPicker(null)
          setResult(null)
          setSelected(new Set())
          setOutcome(null)
          setView('main')
          return
        }
        await createPlan('move', picker.path)
      }

      const createPlan = async (action, destination) => {
        if (!authorized) {
          setPermissionReturn(currentReturnView())
          setView('permission')
          return
        }
        if (scanId === null || selected.size === 0 || busy) return
        const ticket = ++planRequestRef.current
        setBusy(true)
        setError('')
        try {
          const body = await requestJson(`${API}/plan`, {
            method: 'POST',
            headers: JSON_HEADERS,
            body: JSON.stringify({
              scanId,
              ids: [...selected],
              action,
              ...(destination === undefined ? {} : { destination }),
            }),
          }, 30000)
          if (!mountedRef.current || ticket !== planRequestRef.current) return
          setPlan(body)
          setAck(false)
          setPicker(null)
          setView('confirm')
        } catch (failure) {
          if (!mountedRef.current || ticket !== planRequestRef.current) return
          const text = errorText(t, failure)
          const details = Array.isArray(failure?.body?.conflicts)
            ? failure.body.conflicts
            : Array.isArray(failure?.body?.paths)
              ? failure.body.paths
              : []
          setError(details.length === 0 ? text : `${text}\n${details.join('\n')}`)
        } finally {
          if (mountedRef.current) setBusy(false)
        }
      }

      const discardPlan = () => {
        const id = plan?.planId
        setPlan(null)
        setAck(false)
        setView(result === null ? 'main' : 'results')
        if (typeof id === 'string') {
          void requestJson(`${API}/plan/${encodeURIComponent(id)}/cancel`, { method: 'POST' }, 10000).catch(() => {})
        }
      }

      const execute = async () => {
        if (plan === null || !ack || busy || !authorized) return
        cancelRevokeRef.current = false
        setBusy(true)
        setError('')
        try {
          const body = await requestJson(`${API}/execute`, {
            method: 'POST',
            headers: JSON_HEADERS,
            body: JSON.stringify({ planId: plan.planId, acknowledge: true }),
          }, 30000)
          if (!mountedRef.current) return
          setExecution({
            status: 'running',
            action: body.action,
            total: body.total ?? plan.files.length,
            processed: 0,
            succeeded: 0,
            failed: 0,
          })
          setExecutionId(body.executionId)
        } catch (failure) {
          if (!mountedRef.current) return
          setBusy(false)
          setError(errorText(t, failure))
          if (failure?.code === 'plan-expired' || failure?.code === 'plan-not-found') {
            setPlan(null)
            setAck(false)
            setView('main')
          }
        }
      }

      const toggleSelected = id => {
        if (selected.has(id)) {
          const next = new Set(selected)
          next.delete(id)
          setSelected(next)
          return
        }
        if (selected.size >= SELECTION_LIMIT) {
          setNotice(t('files.limit', { count: SELECTION_LIMIT }))
          return
        }
        const next = new Set(selected)
        next.add(id)
        setSelected(next)
      }

      const toggleAll = () => {
        if (allSelected) {
          setSelected(new Set())
          return
        }
        setSelected(new Set(allIds.slice(0, SELECTION_LIMIT)))
        if (allIds.length > SELECTION_LIMIT) setNotice(t('files.limit', { count: SELECTION_LIMIT }))
      }

      /** Fall back to main when the view a permission step returns to is gone. */
      const safePermissionReturn = () => {
        if (permissionReturn === 'results' && result === null) return 'main'
        if (permissionReturn === 'confirm' && plan === null) return 'main'
        if (permissionReturn === 'picker' && picker === null) return 'main'
        if (permissionReturn === 'done' && outcome === null) return 'main'
        if (permissionReturn === 'scanning' && scanId === null) return 'main'
        return permissionReturn
      }

      const grantPermission = () => {
        setAuthorized(true)
        setView(safePermissionReturn())
        setPermissionReturn('main')
        setNotice(t('permission.grantedNotice'))
      }

      const revokePermission = () => {
        if (executionId !== null) {
          // Revoking permission during a background operation must also stop
          // the remaining files. Only show the permission as revoked after the
          // Host accepted that stop request; a failed request leaves it granted.
          void cancelExecution(true)
        } else {
          cancelRevokeRef.current = false
          setAuthorized(false)
          setNotice(t('permission.revoked'))
        }
      }

      const renderScopeCard = () => {
        const drives = roots.drives ?? []
        return h('section', { className: 'dc-card' },
          h('div', { className: 'dc-card-head' },
            h('span', null, t('scope.label')),
            h('button', {
              type: 'button',
              className: 'dc-link',
              onClick: () => openPicker('scope'),
            }, t('scope.browse'))),
          drives.length > 0 && h('div', { className: 'dc-chips' }, drives.map(drive => h('button', {
            key: drive.path,
            type: 'button',
            className: 'dc-chip',
            'data-active': scope === drive.path,
            title: `${drive.path} · ${formatBytes(drive.freeBytes)} / ${formatBytes(drive.totalBytes)}`,
            onClick: () => setScope(drive.path),
          },
          h('span', null, drive.name),
          h('span', { className: 'dc-chip-meta' }, formatBytes(drive.freeBytes))))),
          h('div', { className: 'dc-scope', title: scope }, scope === '' ? t('scope.empty') : scope),
          h('div', null,
            h('div', { className: 'dc-label' }, t('minSize.label')),
            h('div', { className: 'dc-chips' }, MIN_SIZES.map(size => h('button', {
              key: size,
              type: 'button',
              className: 'dc-chip',
              'data-active': minSizeMb === size,
              onClick: () => setMinSizeMb(size),
            }, `${size} MB`)))),
          h('div', { className: 'dc-actions' },
            h('button', {
              type: 'button',
              className: 'dc-primary',
              disabled: busy || scope === '',
              onClick: () => { void startScan() },
            }, busy ? t('scan.starting') : t('scan.start')),
            result !== null && h('button', {
              type: 'button',
              className: 'dc-ghost',
              onClick: () => setView('results'),
            }, t('results.viewLast'))),
          h('p', { className: 'dc-hint' }, t('scan.hint')))
      }

      const selectPlace = path => {
        setScope(path)
        setError('')
        setNotice('')
        // The scan button and the selected path live in the card above; bring
        // them back into view after a click on a folder below.
        const node = scrollRef.current
        if (node !== null && typeof node.scrollTo === 'function') {
          node.scrollTo({ top: 0, behavior: 'smooth' })
        }
      }

      const renderPlacesCard = () => {
        const suggestions = roots.suggestions ?? []
        return h('section', { className: 'dc-card' },
          h('div', { className: 'dc-card-head' },
            h('span', null, t('places.title')),
            h('span', { className: 'dc-muted' }, t('places.subtitle'))),
          suggestions.length === 0
            ? h('p', { className: 'dc-hint' }, t('places.empty'))
            : h('div', { className: 'dc-places' }, suggestions.map(place => h('button', {
              key: place.id,
              type: 'button',
              className: 'dc-place',
              'data-active': scope === place.path,
              title: place.path,
              onClick: () => selectPlace(place.path),
            },
            h('span', { className: 'dc-place-icon' }, placeIcon(place.id)),
            h('span', { className: 'dc-place-body' },
              h('span', { className: 'dc-place-name' }, t(`suggest.${place.id}`)),
              h('span', { className: 'dc-place-path' }, place.path)),
            h('span', { className: 'dc-place-check', 'aria-hidden': true }, scope === place.path ? '✓' : '›')))),
          h('p', { className: 'dc-hint' }, t('places.hint')))
      }

      const renderScanning = () => h('section', { className: 'dc-card' },
        h('div', { className: 'dc-scan-head' },
          h('span', { className: 'dc-spinner', 'aria-hidden': true }),
          h('span', null, cancelling ? t('scan.cancelling') : t('scan.running'))),
        h('div', { className: 'dc-scope', title: scan?.root ?? scope }, scan?.root ?? scope),
        h('dl', { className: 'dc-stats' },
          h('div', null, h('dt', null, t('results.scannedFiles')), h('dd', null, formatCount(scan?.progress?.files ?? 0))),
          h('div', null, h('dt', null, t('results.scannedBytes')), h('dd', null, formatBytes(scan?.progress?.bytes ?? 0))),
          h('div', null, h('dt', null, t('results.dirs')), h('dd', null, formatCount(scan?.progress?.dirs ?? 0))),
          h('div', null, h('dt', null, t('scan.elapsed')), h('dd', null, formatDuration(elapsedMs)))),
        h('div', { className: 'dc-actions' },
          h('button', {
            type: 'button',
            className: 'dc-ghost',
            disabled: cancelling,
            onClick: () => { void cancelScan() },
          }, t('scan.cancel'))),
        h('p', { className: 'dc-hint' }, t('scan.runningHint')))

      const renderResults = () => {
        if (result === null) return null
        const summary = result.summary ?? {}
        const files = Array.isArray(result.files) ? result.files : []
        const folders = Array.isArray(result.folders) ? result.folders : []
        return h(React.Fragment, null,
          h('section', { className: 'dc-card' },
            h('div', { className: 'dc-card-head' },
              h('span', null, t('results.scope')),
              h('span', { className: 'dc-head-actions' },
                h('button', {
                  type: 'button',
                  className: 'dc-link',
                  onClick: () => setView('main'),
                }, t('results.back')),
                h('button', {
                  type: 'button',
                  className: 'dc-link',
                  onClick: () => openPicker('scope'),
                }, t('results.change')),
                h('button', {
                  type: 'button',
                  className: 'dc-link',
                  disabled: busy,
                  onClick: () => { void startScan() },
                }, t('results.rescan')))),
            h('div', { className: 'dc-scope', title: result.root }, result.root),
            h('dl', { className: 'dc-stats' },
              h('div', null, h('dt', null, t('results.files')), h('dd', null, formatCount(summary.filesMatched ?? files.length))),
              h('div', null, h('dt', null, t('results.scannedFiles')), h('dd', null, formatCount(summary.filesScanned ?? 0))),
              h('div', null, h('dt', null, t('results.scannedBytes')), h('dd', null, formatBytes(summary.bytesScanned ?? 0))),
              h('div', null, h('dt', null, t('results.duration')), h('dd', null, formatDuration(summary.durationMs ?? 0)))),
            summary.truncated === true && h('p', { className: 'dc-warn' }, t('results.truncated')),
            (summary.skipped ?? 0) > 0 && h('p', { className: 'dc-hint' }, t('results.skipped', { count: formatCount(summary.skipped) })),
            (summary.errors ?? 0) > 0 && h('p', { className: 'dc-hint' }, t('results.errors', { count: formatCount(summary.errors) }))),
          folders.length > 0 && h('section', { className: 'dc-card' },
            h('div', { className: 'dc-card-head' }, h('span', null, t('folders.title'))),
            h('div', { className: 'dc-folders' }, folders.map(folder => h('div', {
              key: folder.name,
              className: 'dc-folder',
            },
            h('span', { className: 'dc-folder-name', title: folder.name }, folder.name),
            h('span', { className: 'dc-folder-size' }, formatBytes(folder.bytes))))),
            h('p', { className: 'dc-hint' }, t('folders.hint'))),
          h('section', { className: 'dc-card' },
            h('div', { className: 'dc-card-head' },
              files.length > 0 && h('label', { className: 'dc-check' },
                h('input', {
                  type: 'checkbox',
                  checked: allSelected,
                  onChange: toggleAll,
                }),
                h('span', null, selectAllLabel)),
              h('span', { className: 'dc-muted' }, t('files.showing', {
                shown: formatCount(files.length),
                total: formatCount(summary.filesMatched ?? files.length),
              }))),
            files.length === 0
              ? h('div', { className: 'dc-empty' },
                h('p', { className: 'dc-section-title' }, t('files.emptyTitle')),
                h('p', { className: 'dc-hint' }, t('files.emptyHint')),
                h('div', { className: 'dc-actions' },
                  h('button', {
                    type: 'button',
                    className: 'dc-ghost',
                    onClick: () => setView('main'),
                  }, t('files.adjust'))))
              : h('div', { className: 'dc-files' }, files.map(file => h('label', {
                key: file.id,
                className: 'dc-file',
              },
              h('input', {
                type: 'checkbox',
                checked: selected.has(file.id),
                onChange: () => toggleSelected(file.id),
              }),
              h('span', { className: 'dc-file-body' },
                h('span', { className: 'dc-file-name', title: file.path }, file.name),
                h('span', { className: 'dc-file-path', title: file.path }, file.path)),
              h('span', { className: 'dc-file-meta' },
                h('span', { className: 'dc-file-size' }, formatBytes(file.size)),
                h('span', { className: 'dc-file-date' }, formatDate(file.mtimeMs))))))))
      }

      const renderPicker = () => {
        if (picker === null) return null
        return h(React.Fragment, null,
          h('section', { className: 'dc-card' },
            h('div', { className: 'dc-card-head' },
              h('span', null, picker.purpose === 'move' ? t('picker.moveTitle') : t('picker.scopeTitle')),
              h('button', { type: 'button', className: 'dc-link', onClick: closePicker }, t('picker.cancel'))),
            h('div', { className: 'dc-pathbar' },
              h('input', {
                className: 'dc-input',
                value: picker.input,
                placeholder: t('picker.pathPlaceholder'),
                spellCheck: false,
                onChange: event => setPicker(current => (current === null ? current : { ...current, input: event.target.value })),
                onKeyDown: event => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    void loadDir(picker.input)
                  }
                },
              }),
              h('button', {
                type: 'button',
                className: 'dc-ghost',
                disabled: picker.loading,
                onClick: () => { void loadDir(picker.input) },
              }, t('picker.go'))),
            picker.error !== '' && h('p', { className: 'dc-error' }, picker.error),
            picker.loading && h('p', { className: 'dc-hint' }, t('picker.loading')),
            h('div', { className: 'dc-dirs' },
              picker.parent !== null && h('button', {
                type: 'button',
                className: 'dc-dir',
                onClick: () => { void loadDir(picker.parent) },
              }, h('span', null, `.. ${t('picker.parent')}`)),
              picker.dirs.map(dir => h('button', {
                key: dir.path,
                type: 'button',
                className: 'dc-dir',
                title: dir.path,
                onClick: () => { void loadDir(dir.path) },
              }, FOLDER_ICON, h('span', null, dir.name))),
              !picker.loading && picker.dirs.length === 0 && h('p', { className: 'dc-hint' }, t('picker.empty'))),
            h('div', { className: 'dc-actions' },
              h('button', {
                type: 'button',
                className: 'dc-primary',
                disabled: picker.loading || picker.error !== '' || busy,
                onClick: () => { void chooseFolder() },
              }, picker.purpose === 'move' ? t('picker.chooseMove') : t('picker.chooseScope'))),
            h('p', { className: 'dc-hint' }, t('picker.hint'))))
      }

      const renderPermission = () => h('section', { className: 'dc-card' },
        h('h2', { className: 'dc-section-title' }, t('permission.title')),
        h('p', { className: 'dc-hint' }, t('permission.body')),
        h('ul', { className: 'dc-list' },
          h('li', null, t('permission.p1')),
          h('li', null, t('permission.p2')),
          h('li', null, t('permission.p3')),
          h('li', null, t('permission.p4'))),
        h('div', { className: 'dc-actions' },
          h('button', { type: 'button', className: 'dc-primary', onClick: grantPermission }, t('permission.allow')),
          h('button', {
            type: 'button',
            className: 'dc-ghost',
            onClick: () => {
              setView(safePermissionReturn())
              setPermissionReturn('main')
            },
          }, t('permission.cancel'))),
        h('p', { className: 'dc-hint' }, t('permission.scopeHint')))

      const renderConfirm = () => {
        if (plan === null) return null
        const deleting = plan.action === 'delete'
        const files = Array.isArray(plan.files) ? plan.files : []
        return h(React.Fragment, null,
          h('section', { className: 'dc-card' },
            h('div', { className: 'dc-card-head' },
              h('span', { className: 'dc-section-title' }, deleting ? t('confirm.deleteTitle') : t('confirm.moveTitle')),
              h('span', { className: 'dc-badge' }, formatCount(files.length))),
            !deleting && h('div', { className: 'dc-dest' },
              h('span', { className: 'dc-label' }, t('confirm.destination')),
              h('span', { className: 'dc-scope' }, plan.destination ?? '')),
            h('dl', { className: 'dc-stats' },
              h('div', null, h('dt', null, t('confirm.total')), h('dd', null, formatBytes(plan.totalBytes))),
              h('div', null, h('dt', null, t('confirm.count')), h('dd', null, formatCount(files.length)))),
            h('p', { className: 'dc-warn' }, deleting ? t('confirm.warningDelete') : t('confirm.warningMove'))),
          h('section', { className: 'dc-card' },
            h('div', { className: 'dc-files' }, files.map(file => h('div', {
              key: file.path,
              className: 'dc-file dc-file-static',
            },
            h('span', { className: 'dc-file-body' },
              h('span', { className: 'dc-file-name', title: file.path }, file.name),
              h('span', { className: 'dc-file-path', title: file.path }, file.path)),
            h('span', { className: 'dc-file-meta' },
              h('span', { className: 'dc-file-size' }, formatBytes(file.size))))))),
          h('section', { className: 'dc-card' },
            h('label', { className: 'dc-check dc-ack' },
              h('input', {
                type: 'checkbox',
                checked: ack,
                onChange: event => setAck(event.target.checked),
              }),
              h('span', null, deleting
                ? t('confirm.ackDelete', { count: formatCount(files.length) })
                : t('confirm.ackMove', { count: formatCount(files.length) }))),
            execution !== null && execution.status === 'running' && h('div', { className: 'dc-scan-head' },
              h('span', { className: 'dc-spinner', 'aria-hidden': true }),
              h('span', null, t('confirm.progress', {
                processed: formatCount(execution.processed ?? 0),
                total: formatCount(execution.total ?? files.length),
              })),
              h('button', {
                type: 'button',
                className: 'dc-ghost',
                disabled: cancelling,
                onClick: () => { void cancelExecution() },
              }, t('confirm.stop'))),
            h('div', { className: 'dc-actions' },
              h('button', {
                type: 'button',
                className: deleting ? 'dc-danger' : 'dc-primary',
                disabled: !ack || busy || !authorized,
                onClick: () => { void execute() },
              }, busy ? t('confirm.executing') : (deleting ? t('confirm.delete') : t('confirm.move'))),
              h('button', {
                type: 'button',
                className: 'dc-ghost',
                disabled: busy,
                onClick: discardPlan,
              }, t('confirm.cancel'))),
            h('p', { className: 'dc-hint' }, t('confirm.expiry'))))
      }

      const renderDone = () => {
        if (outcome === null) return null
        const failures = (outcome.results ?? []).filter(entry => !entry.ok)
        const deleting = outcome.action === 'delete'
        const stopped = outcome.status === 'failed'
        return h('section', { className: 'dc-card' },
          h('h2', { className: 'dc-section-title' }, t(stopped ? 'done.stopped' : 'done.title')),
          stopped && h('p', { className: 'dc-error', role: 'alert' }, reasonText(t, outcome.error)),
          h('dl', { className: 'dc-stats' },
            h('div', null, h('dt', null, t('done.succeeded')), h('dd', null, formatCount(outcome.succeeded ?? 0))),
            h('div', null, h('dt', null, t('done.failed')), h('dd', null, formatCount(outcome.failed ?? 0))),
            h('div', null, h('dt', null, deleting ? t('done.freed') : t('done.moved')),
              h('dd', null, formatBytes(deleting ? (outcome.freedBytes ?? 0) : (outcome.movedBytes ?? 0))))),
          failures.length > 0 && h('div', null,
            h('p', { className: 'dc-label' }, t('done.failures')),
            h('div', { className: 'dc-failures' }, failures.map(entry => h('div', {
              key: entry.path,
              className: 'dc-failure',
            },
            h('span', { className: 'dc-failure-path' }, entry.path),
            h('span', null, reasonText(t, entry.error)))))),
          h('div', { className: 'dc-actions' },
            h('button', {
              type: 'button',
              className: 'dc-primary',
              onClick: () => setView(result === null ? 'main' : 'results'),
            }, t('done.back')),
            h('button', {
              type: 'button',
              className: 'dc-ghost',
              onClick: () => {
                setOutcome(null)
                setResult(null)
                setSelected(new Set())
                setView('main')
              },
            }, t('done.backToScan'))))
      }

      let body = null
      if (view === 'main') body = h(React.Fragment, null, renderScopeCard(), renderPlacesCard())
      else if (view === 'scanning') body = renderScanning()
      else if (view === 'results') body = renderResults()
      else if (view === 'picker') body = renderPicker()
      else if (view === 'permission') body = renderPermission()
      else if (view === 'confirm') body = renderConfirm()
      else if (view === 'done') body = renderDone()

      const showFoot = view === 'results' && selected.size > 0
      return h('div', { ref: panelRef, className: 'dc-root' },
        h('header', { className: 'dc-head' },
          h('span', { className: 'dc-head-icon' }, ICON),
          h('div', { className: 'dc-head-text' },
            h('h1', { className: 'dc-title' }, t('title')),
            h('p', { className: 'dc-subtitle' }, t('subtitle')))),
        h('div', { className: authorized ? 'dc-auth is-on' : 'dc-auth' },
          h('span', { className: 'dc-auth-icon' }, authorized ? SHIELD_ICON : LOCK_ICON),
          h('span', { className: 'dc-auth-text' }, authorized ? t('permission.on') : t('permission.off')),
          h('button', {
            type: 'button',
            className: 'dc-link',
            disabled: authorized && busy && executionId === null,
            onClick: authorized
              ? revokePermission
              : () => {
                setPermissionReturn(currentReturnView())
                setView('permission')
              },
          }, authorized ? t('permission.revoke') : t('permission.grant'))),
        error !== '' && h('div', { className: 'dc-alert is-error', role: 'alert' },
          h('span', { className: 'dc-alert-text' }, error),
          h('button', {
            type: 'button',
            className: 'dc-alert-close',
            'aria-label': t('common.close'),
            onClick: () => setError(''),
          }, '×')),
        notice !== '' && h('div', { className: 'dc-alert' },
          h('span', { className: 'dc-alert-text' }, notice),
          h('button', {
            type: 'button',
            className: 'dc-alert-close',
            'aria-label': t('common.close'),
            onClick: () => setNotice(''),
          }, '×')),
        h('div', { className: 'dc-scroll', ref: scrollRef }, body),
        showFoot && h('footer', { className: 'dc-foot' },
          h('span', { className: 'dc-foot-text' },
            `${t('files.selected', { count: formatCount(selected.size) })} · ${formatBytes(selectedBytes)}`,
            authorized ? '' : ` · ${t('permission.requiredShort')}`),
          h('span', { className: 'dc-foot-actions' },
            h('button', {
              type: 'button',
              className: 'dc-ghost',
              disabled: busy || !authorized,
              title: authorized ? undefined : t('permission.requiredShort'),
              onClick: () => openPicker('move'),
            }, t('action.move')),
            h('button', {
              type: 'button',
              className: 'dc-danger',
              disabled: busy || !authorized,
              title: authorized ? undefined : t('permission.requiredShort'),
              onClick: () => { void createPlan('delete') },
            }, t('action.delete')))))
    }

    /** Header seat control that reveals the right-Sidebar tab. */
    function HeaderButton(props) {
      return h('button', {
        type: 'button',
        className: 'dc-header-button',
        title: props.t('tab.open'),
        'aria-label': props.t('tab.open'),
        onClick: () => props.openCleaner(),
      }, ICON)
    }

    return {
      inject: ['slots', 'locale', 'sidebarRightTabs', 'sidebarRight'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)

        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'disk-cleaner: dictionaries')

        const style = document.createElement('style')
        style.dataset.dshPlugin = NS
        style.textContent = CSS
        ctx.effect(() => {
          document.head.append(style)
          return () => { style.remove() }
        }, 'disk-cleaner: styles')

        // The desk lives in the right column, not a conversation view: opening
        // it leaves the Chat mounted, so a long Session does not rebuild.
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: TAB_ID,
          kind: TAB_KIND,
          title: () => t('tab.title'),
          guide: [{
            id: 'disk-cleaner',
            order: 40,
            title: () => t('guide.title'),
            description: () => t('guide.description'),
          }],
          // Keep a running scan's poll and its results while the column hides.
          keepMounted: true,
        }), 'disk-cleaner: sidebar tab type')

        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: TAB_ID,
          locale: NS,
        }, DiskCleanerView))
        ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab.title',
          key: TAB_ID,
          locale: NS,
        }, function DiskCleanerTabTitle({ t }) {
          return t('tab.title')
        }))

        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities',
          id: 'disk-cleaner',
          order: 8,
          locale: NS,
          inject: () => ({
            openCleaner: () => { ctx.sidebarRight.openTab(TAB_KIND) },
          }),
        }, HeaderButton))
      },
    }
  },
})
