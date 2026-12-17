/* Office Studio — browser half.
 *
 * One right-Sidebar tab: a form that captures what the user wants, a prompt
 * that hands the actual authoring to the Session's agent (the office skill),
 * a preview pane, and an export dialog. The Host half owns the job directory
 * and the HTTP surface; this half never writes files itself.
 */

window.__ModuleLoader__.load({
  id: '@xiehaifeng717-ui/office-studio',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')
    const { useEffect, useMemo, useRef, useState } = React
    const h = React.createElement
    const NS = 'office-studio'

    /** Right-Sidebar tab type identity: the definition id and the kind `openTab` takes. */
    const TAB_ID = '@xiehaifeng717-ui/office-studio'
    const TAB_KIND = 'office-studio'

    /** Document kinds the tab can create, in tab order. */
    const KINDS = [
      { id: 'docx', labelKey: 'kind.docx', hintKey: 'kind.docx.hint' },
      { id: 'xlsx', labelKey: 'kind.xlsx', hintKey: 'kind.xlsx.hint' },
      { id: 'pptx', labelKey: 'kind.pptx', hintKey: 'kind.pptx.hint' },
      { id: 'md', labelKey: 'kind.md', hintKey: 'kind.md.hint' },
    ]

    /** Templates per kind; the id is passed to the Host and quoted in the prompt. */
    const TEMPLATES = {
      docx: ['blank', 'minutes', 'weekly', 'resume', 'contract'],
      xlsx: ['blank', 'budget', 'tasks', 'dataset'],
      pptx: ['blank', 'review', 'training'],
      md: ['blank', 'notes', 'guide'],
    }

    /** Poll cadence while the agent is producing the file. */
    const POLL_MS = 1500

    /** Give up describing a job as "producing" after this long without output. */
    const PRODUCING_HORIZON_MS = 30 * 60 * 1000

    /** Once the document exists, keep polling this long for its preview.pdf. */
    const PREVIEW_GRACE_MS = 2 * 60 * 1000

    /** Markdown preview ceiling; larger files are refused instead of buffered. */
    const MAX_MARKDOWN_CHARS = 5 * 1024 * 1024

    const CSS = [
      // ---- design tokens -------------------------------------------------
      // The desk deliberately owns a solid, self-consistent surface instead of
      // inheriting the page's `--dsw-alias-*` surfaces: theme plugins (the
      // wallpaper glass layer in particular) remap those page-wide, which turns
      // form controls translucent and lets a wallpaper show through text. One
      // radius scale (8 for controls, 12 for panels) and one border colour keep
      // the control and its popup reading as the same component.
      '.osm-root,.osm-zoom{--osm-r:8px;--osm-surface:#ffffff;--osm-surface-2:#f3f4f6;--osm-surface-3:#e9ebef;--osm-ink:#1f2328;--osm-ink-2:#59626d;--osm-line:rgba(16,24,40,.14);--osm-accent:#3d6ef2;--osm-accent-ink:#ffffff}',
      'body[data-ds-dark-theme] .osm-root,body[data-ds-dark-theme] .osm-zoom{--osm-surface:#232329;--osm-surface-2:#2c2c34;--osm-surface-3:#35353e;--osm-ink:#e7e9ec;--osm-ink-2:#a7aeb8;--osm-line:rgba(255,255,255,.16);--osm-accent:#5b83f5;--osm-accent-ink:#ffffff}',
      '.osm-root{box-sizing:border-box;width:100%;height:100%;min-height:0;overflow-y:auto;padding:12px 12px 14px;display:flex;flex-direction:column;gap:12px;color:var(--osm-ink);font-size:13px;line-height:1.5}',
      // ---- header --------------------------------------------------------
      '.osm-head{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center}',
      '.osm-kinds{display:flex;flex-wrap:wrap;gap:6px}',
      '.osm-kind{box-sizing:border-box;min-height:30px;padding:0 12px;border:1px solid var(--osm-line);border-radius:var(--osm-r);background:var(--osm-surface-2);color:var(--osm-ink-2);font:inherit;font-size:12px;cursor:pointer}',
      '.osm-kind[data-active="true"]{background:var(--osm-accent);border-color:var(--osm-accent);color:var(--osm-accent-ink)}',
      '.osm-kind:focus-visible,.osm-select:focus-visible,.osm-option:focus-visible,.osm-primary:focus-visible,.osm-ghost:focus-visible,.osm-job:focus-visible{outline:2px solid var(--osm-accent);outline-offset:1px}',
      '@media (hover:hover){.osm-kind:hover:not([data-active="true"]){background:var(--osm-surface-3)}}',
      '.osm-hint{color:var(--osm-ink-2);font-size:12px}',
      // ---- layout --------------------------------------------------------
      // The desk lives in the right Sidebar, a narrow column: one stacked flow
      // (request card, then preview) instead of the two-column layout it had as
      // a conversation view. Title and template share a row to save height.
      '.osm-row{display:grid;grid-template-columns:minmax(0,1fr) 148px;gap:8px;align-items:end}',
      '.osm-form{display:flex;flex-direction:column;gap:10px;flex:none;padding:12px;border:1px solid var(--osm-line);border-radius:12px;background:var(--osm-surface)}',
      '.osm-form-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding-bottom:2px}',
      '.osm-form-title{margin:0;font-size:13px;font-weight:600;color:var(--osm-ink)}',
      '.osm-form-sub{color:var(--osm-ink-2);font-size:11px}',
      '.osm-field{display:flex;flex-direction:column;gap:4px}',
      '.osm-label{color:var(--osm-ink-2);font-size:12px}',
      // ---- controls (one metric family) ----------------------------------
      '.osm-input,.osm-textarea{box-sizing:border-box;width:100%;min-height:30px;padding:4px 10px;border:1px solid var(--osm-line);border-radius:var(--osm-r);background:var(--osm-surface-2);color:var(--osm-ink);font:inherit;font-size:13px}',
      '.osm-input::placeholder,.osm-textarea::placeholder{color:var(--osm-ink-2);opacity:.75}',
      '.osm-input:focus,.osm-textarea:focus{border-color:var(--osm-accent);outline:none;background:var(--osm-surface)}',
      '.osm-textarea{min-height:72px;padding:8px 10px;resize:vertical;line-height:1.55}',
      // Rendered in the conversation header, outside this desk's own token scope,
      // so it matches the host buttons it sits beside instead of our surfaces.
      '.osm-header-button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:28px;height:28px;padding:0;border:.5px solid transparent;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}',
      '@media (hover:hover){.osm-header-button:hover{background:var(--dsw-alias-interactive-bg-hover)}}',
      '.osm-header-button svg{width:16px;height:16px;opacity:1}',
      // Custom dropdown: the native <select> popup is drawn by the platform and
      // cannot be themed, so a rounded control would open a square, system-
      // coloured list. This one is markup we own.
      '.osm-select{position:relative;display:flex;align-items:center;gap:8px;box-sizing:border-box;width:100%;min-height:30px;padding:4px 10px;border:1px solid var(--osm-line);border-radius:var(--osm-r);background:var(--osm-surface-2);color:var(--osm-ink);font:inherit;font-size:13px;text-align:left;cursor:pointer}',
      '.osm-select-wrap{position:relative}',
      '.osm-select[aria-expanded="true"]{background:var(--osm-surface);border-color:var(--osm-accent)}',
      '.osm-select-value{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.osm-caret{width:6px;height:6px;margin-left:auto;flex:none;border-right:1.5px solid var(--osm-ink-2);border-bottom:1.5px solid var(--osm-ink-2);transform:translateY(-2px) rotate(45deg)}',
      '.osm-menu{position:absolute;z-index:30;top:calc(100% + 4px);left:0;right:0;box-sizing:border-box;margin:0;padding:4px;list-style:none;border:1px solid var(--osm-line);border-radius:12px;background:var(--osm-surface);box-shadow:0 14px 34px rgba(0,0,0,.22);max-height:264px;overflow-y:auto}',
      '.osm-option{display:flex;align-items:center;gap:8px;box-sizing:border-box;width:100%;border:0;border-radius:var(--osm-r);background:transparent;color:var(--osm-ink);font:inherit;font-size:13px;line-height:22px;padding:5px 10px;text-align:left;cursor:pointer}',
      '.osm-option[data-active="true"]{background:var(--osm-surface-2)}',
      '.osm-option[aria-selected="true"]{color:var(--osm-accent);font-weight:500}',
      '.osm-option[aria-selected="true"]::after{content:"✓";margin-left:auto;font-weight:400}',
      // ---- actions -------------------------------------------------------
      '.osm-actions{display:flex;gap:8px;align-items:center;margin-top:2px}',
      '.osm-primary{box-sizing:border-box;min-height:30px;padding:0 16px;border:1px solid var(--osm-accent);border-radius:var(--osm-r);background:var(--osm-accent);color:var(--osm-accent-ink);font:inherit;font-size:13px;cursor:pointer}',
      '.osm-primary:disabled{opacity:.5;cursor:default}',
      '@media (hover:hover){.osm-primary:not(:disabled):hover{filter:brightness(1.06)}}',
      '.osm-ghost{box-sizing:border-box;min-height:30px;padding:0 12px;border:1px solid var(--osm-line);border-radius:var(--osm-r);background:var(--osm-surface-2);color:var(--osm-ink);font:inherit;font-size:13px;cursor:pointer}',
      '@media (hover:hover){.osm-ghost:hover{background:var(--osm-surface-3)}}',
      '.osm-status{color:var(--osm-ink-2);font-size:12px;overflow-wrap:anywhere}',
      '.osm-error{color:#d93a3a;font-size:12px;overflow-wrap:anywhere}',
      'body[data-ds-dark-theme] .osm-error{color:#ff7b7b}',
      // ---- preview pane --------------------------------------------------
      '.osm-pane{display:flex;flex-direction:column;flex:1;min-height:220px;border:1px solid var(--osm-line);border-radius:12px;overflow:hidden;background:var(--osm-surface)}',
      '.osm-pane-head{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid var(--osm-line);background:var(--osm-surface-2);color:var(--osm-ink-2);font-size:12px}',
      '.osm-pane-body{flex:1;min-height:240px;position:relative;overflow:auto;background:var(--osm-surface)}',
      '.osm-pane-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      // Preview expanded to the whole window. Deliberately no toolbar: the point
      // is "this preview, bigger", so the only chrome is a floating close button.
      '.osm-icon-button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:24px;height:24px;padding:0;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--osm-ink-2);cursor:pointer;flex:none}',
      '@media (hover:hover){.osm-icon-button:hover{background:var(--osm-surface-3);color:var(--osm-ink)}}',
      '.osm-icon-button svg{width:14px;height:14px}',
      '.osm-zoom{position:fixed;inset:0;z-index:1200;background:var(--osm-surface);color:var(--osm-ink)}',
      '.osm-zoom-body{position:absolute;inset:0;overflow:auto;background:var(--osm-surface)}',
      '.osm-zoom-body .osm-md{max-width:980px}',
      '.osm-zoom-close{position:absolute;top:14px;right:14px;z-index:2;width:30px;height:30px;border-radius:8px;border:1px solid var(--osm-line);background:var(--osm-surface);color:var(--osm-ink);box-shadow:0 6px 18px rgba(0,0,0,.18)}',
      '@media (hover:hover){.osm-zoom-close:hover{background:var(--osm-surface-2);color:var(--osm-ink)}}',
      '.osm-zoom-close svg{width:15px;height:15px}',
      '.osm-frame{width:100%;height:100%;min-height:420px;border:0;background:#fff}',
      '.osm-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center}',
      '.osm-empty-card{display:flex;flex-direction:column;align-items:center;gap:12px;max-width:360px;padding:30px 28px;border:1px dashed var(--osm-line);border-radius:12px;color:var(--osm-ink-2);font-size:12px;line-height:1.6}',
      '.osm-empty-icon{width:34px;height:34px;opacity:.45}',
      // ---- rendered markdown ---------------------------------------------
      '.osm-md{box-sizing:border-box;padding:18px 22px;max-width:900px;margin:0 auto;color:var(--osm-ink);font-size:14px;line-height:1.7}',
      '.osm-md h1,.osm-md h2,.osm-md h3{margin:1.1em 0 .5em;line-height:1.35}',
      '.osm-md h1{font-size:22px}.osm-md h2{font-size:18px}.osm-md h3{font-size:15px}',
      '.osm-md p{margin:.6em 0}',
      '.osm-md ul,.osm-md ol{margin:.6em 0;padding-left:1.6em}',
      '.osm-md code{font-family:var(--ds-font-family-code,monospace);font-size:.92em;background:var(--osm-surface-2);border-radius:6px;padding:1px 4px}',
      '.osm-md pre{background:var(--osm-surface-2);border-radius:8px;padding:10px 12px;overflow-x:auto}',
      '.osm-md pre code{background:transparent;padding:0}',
      '.osm-md table{border-collapse:collapse;margin:.8em 0}',
      '.osm-md th,.osm-md td{border:1px solid var(--osm-line);padding:5px 9px;text-align:left}',
      '.osm-md blockquote{margin:.7em 0;padding-left:12px;border-left:2px solid var(--osm-line);color:var(--osm-ink-2)}',
      '.osm-md a{color:var(--osm-accent)}',
      '.osm-md hr{border:0;border-top:1px solid var(--osm-line);margin:1.2em 0}',
      // ---- recent jobs ---------------------------------------------------
      '.osm-jobs{display:flex;flex-direction:column;gap:2px;margin-top:4px}',
      '.osm-job{display:flex;align-items:center;gap:8px;box-sizing:border-box;width:100%;border:0;border-radius:var(--osm-r);background:transparent;color:var(--osm-ink-2);font:inherit;font-size:12px;line-height:22px;padding:4px 8px;text-align:left;cursor:pointer}',
      '.osm-job[data-active="true"]{background:var(--osm-surface-3);color:var(--osm-ink)}',
      '@media (hover:hover){.osm-job:hover{background:var(--osm-surface-2)}}',
      '.osm-job-time{margin-left:auto;color:var(--osm-ink-2);font-variant-numeric:tabular-nums}',
      // ---- export dialog -------------------------------------------------
      '.osm-dialog-mask{position:fixed;inset:0;z-index:1300;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.42)}',
      '.osm-dialog{box-sizing:border-box;width:min(520px,calc(100vw - 48px));display:flex;flex-direction:column;gap:10px;padding:18px;border:1px solid var(--osm-line);border-radius:12px;background:var(--osm-surface);box-shadow:0 24px 60px rgba(0,0,0,.32)}',
      '.osm-dialog h3{margin:0;font-size:14px;color:var(--osm-ink)}',
      '.osm-check{display:flex;align-items:center;gap:6px;color:var(--osm-ink-2);font-size:12px;cursor:pointer}',
      '.osm-dialog-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:4px}',
    ].join('\n')

    /** The document glyph used by the empty preview state. */
    const DOC_ICON = h('svg', {
      className: 'osm-empty-icon',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.5,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
    },
    h('path', { d: 'M6 3.5h7.5L18 8v12.5H6z' }),
    h('path', { d: 'M13.5 3.5V8H18' }),
    h('path', { d: 'M9 12.5h6' }),
    h('path', { d: 'M9 15.5h6' }),
    h('path', { d: 'M9 18h3.5' }))

    /** Expand-to-window glyph. */
    const EXPAND_ICON = h('svg', {
      viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
      strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    },
    h('path', { d: 'M9 4H4v5' }),
    h('path', { d: 'M15 4h5v5' }),
    h('path', { d: 'M15 20h5v-5' }),
    h('path', { d: 'M9 20H4v-5' }))

    /** Close glyph for the expanded overlay. */
    const CLOSE_ICON = h('svg', {
      viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
      strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    },
    h('path', { d: 'M6 6l12 12' }),
    h('path', { d: 'M18 6L6 18' }))

    /**
     * Escape text for safe inline HTML.
     * @param {string} value - raw text.
     * @returns {string} escaped text.
     */
    function escapeHtml(value) {
      return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
    }

    /**
     * Keep a link target from becoming script.
     *
     * The source is already HTML-escaped, so this only rejects schemes that
     * execute when clicked. Relative paths and fragments stay usable; anything
     * else falls back to `#`.
     * @param {string} href - escaped link target.
     * @returns {string} an allowed target or `#`.
     */
    function safeHref(href) {
      const value = String(href).trim()
      return /^(https?:|mailto:)/i.test(value) || /^(#|\/|\.\.?\/)/.test(value)
        ? value
        : '#'
    }

    /**
     * Render the small Markdown subset an agent-produced `.md` document uses.
     *
     * Deliberately not a full CommonMark implementation: the pane shows a
     * document the agent just wrote, and the export target is the file itself.
     * @param {string} source - markdown source.
     * @returns {string} HTML.
     */
    function renderMarkdown(source) {
      const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n')
      const out = []
      let list = null
      let fence = null
      let fenceLines = []
      let paragraph = []
      let table = null

      const inline = (text) => escapeHtml(text)
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, text, href) =>
          `<a href="${safeHref(href)}" target="_blank" rel="noopener noreferrer">${text}</a>`)

      const flushParagraph = () => {
        if (paragraph.length === 0) return
        out.push(`<p>${inline(paragraph.join(' '))}</p>`)
        paragraph = []
      }
      const flushList = () => {
        if (list === null) return
        out.push(`<${list.tag}>${list.items.map(item => `<li>${inline(item)}</li>`).join('')}</${list.tag}>`)
        list = null
      }
      const flushTable = () => {
        if (table === null) return
        const head = `<tr>${table.head.map(cell => `<th>${inline(cell)}</th>`).join('')}</tr>`
        const body = table.rows.map(row => `<tr>${row.map(cell => `<td>${inline(cell)}</td>`).join('')}</tr>`).join('')
        out.push(`<table><thead>${head}</thead><tbody>${body}</tbody></table>`)
        table = null
      }
      const flushAll = () => { flushParagraph(); flushList(); flushTable() }

      for (const raw of lines) {
        const line = raw.trimEnd()
        if (fence !== null) {
          if (/^\s*```/.test(line)) {
            out.push(`<pre><code>${escapeHtml(fenceLines.join('\n'))}</code></pre>`)
            fence = null
            fenceLines = []
          } else {
            fenceLines.push(raw)
          }
          continue
        }
        if (/^\s*```/.test(line)) { flushAll(); fence = ''; continue }
        if (line.trim() === '') { flushAll(); continue }
        if (/^\s*\|.*\|\s*$/.test(line)) {
          const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim())
          if (table === null) table = { head: cells, rows: [] }
          else if (!cells.every(cell => /^:?-{2,}:?$/.test(cell))) table.rows.push(cells)
          continue
        }
        flushTable()
        const heading = /^(#{1,3})\s+(.*)$/.exec(line)
        if (heading !== null) {
          flushParagraph(); flushList()
          const level = heading[1].length
          out.push(`<h${level}>${inline(heading[2])}</h${level}>`)
          continue
        }
        if (/^\s*(---|\*\*\*)\s*$/.test(line)) { flushAll(); out.push('<hr>'); continue }
        const bullet = /^\s*[-*+]\s+(.*)$/.exec(line)
        if (bullet !== null) {
          flushParagraph(); flushTable()
          if (list === null || list.tag !== 'ul') { flushList(); list = { tag: 'ul', items: [] } }
          list.items.push(bullet[1])
          continue
        }
        const ordered = /^\s*\d+[.)]\s+(.*)$/.exec(line)
        if (ordered !== null) {
          flushParagraph(); flushTable()
          if (list === null || list.tag !== 'ol') { flushList(); list = { tag: 'ol', items: [] } }
          list.items.push(ordered[1])
          continue
        }
        const quote = /^\s*>\s?(.*)$/.exec(line)
        if (quote !== null) {
          flushParagraph(); flushList()
          out.push(`<blockquote>${inline(quote[1])}</blockquote>`)
          continue
        }
        flushList()
        paragraph.push(line.trim())
      }
      if (fence !== null) out.push(`<pre><code>${escapeHtml(fenceLines.join('\n'))}</code></pre>`)
      flushAll()
      return out.join('\n')
    }

    /**
     * Read a JSON response, surfacing the Host's message on failure.
     *
     * Every call is bounded: a wedged request would otherwise hold the form's
     * only button in its busy state forever.
     */
    async function requestJson(url, options, timeoutMs = 20000) {
      const bounded = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
        ? AbortSignal.timeout(timeoutMs)
        : undefined
      const response = await fetch(url, {
        credentials: 'same-origin',
        cache: 'no-store',
        ...(bounded === undefined ? {} : { signal: bounded }),
        ...options,
      })
      const text = await response.text()
      let body
      try { body = text === '' ? {} : JSON.parse(text) } catch { body = { error: 'bad-json', raw: text.slice(0, 200) } }
      if (!response.ok) {
        const failure = new Error(body?.message ?? body?.error ?? `HTTP ${response.status}`)
        failure.status = response.status
        failure.body = body
        throw failure
      }
      return body
    }

    /** Human byte size. */
    function formatBytes(bytes) {
      if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
      if (bytes < 1024) return `${bytes} B`
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
      return `${(bytes / 1024 / 1024).toFixed(1)} MB`
    }

    /** `HH:mm` for a timestamp, or an empty string. */
    function clockOf(time) {
      if (!Number.isFinite(time) || time <= 0) return ''
      const date = new Date(time)
      return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
    }

    /**
     * A dropdown this plugin draws itself.
     *
     * The native `<select>` popup is painted by the platform: it inherits none
     * of the control's radius and paints the OS highlight colour, so a rounded
     * field opened a square, foreign-coloured list. This listbox is plain markup
     * with the same radius, border and surfaces as every other control, and
     * keeps keyboard support (arrows, Home/End, Enter/Space, Escape).
     * @param {object} props - `value`, option ids, a label resolver, and `onChange`.
     */
    function OfficeSelect(props) {
      const { value, options, labelOf, onChange } = props
      const [open, setOpen] = useState(false)
      const [active, setActive] = useState(-1)
      const rootRef = useRef(null)

      const close = () => {
        setOpen(false)
        setActive(-1)
      }

      useEffect(() => {
        if (!open) return undefined
        const onPointerDown = (event) => {
          if (rootRef.current !== null && !rootRef.current.contains(event.target)) close()
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        return () => document.removeEventListener('pointerdown', onPointerDown, true)
      }, [open])

      const choose = (id) => {
        onChange(id)
        close()
      }

      const onKeyDown = (event) => {
        const index = options.indexOf(value)
        if (event.key === 'Escape') {
          if (open) { event.preventDefault(); close() }
          return
        }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault()
          if (!open) { setOpen(true); setActive(index); return }
          const step = event.key === 'ArrowDown' ? 1 : -1
          setActive(active < 0 ? index : (active + step + options.length) % options.length)
          return
        }
        if ((event.key === 'Home' || event.key === 'End') && open) {
          event.preventDefault()
          setActive(event.key === 'Home' ? 0 : options.length - 1)
          return
        }
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          if (!open) { setOpen(true); setActive(index); return }
          choose(active >= 0 ? options[active] : value)
        }
      }

      return h('div', { className: 'osm-select-wrap', ref: rootRef, onKeyDown },
        h('button', {
          type: 'button',
          className: 'osm-select',
          'aria-haspopup': 'listbox',
          'aria-expanded': open,
          onClick: () => {
            if (open) { close() } else { setOpen(true); setActive(options.indexOf(value)) }
          },
        },
        h('span', { className: 'osm-select-value' }, labelOf(value)),
        h('span', { className: 'osm-caret', 'aria-hidden': true })),
        open
          ? h('div', { className: 'osm-menu', role: 'listbox' },
            options.map((id, index) => h('button', {
              key: id,
              type: 'button',
              role: 'option',
              className: 'osm-option',
              'aria-selected': id === value,
              'data-active': index === active,
              onFocus: () => { setActive(index) },
              onMouseEnter: () => { setActive(index) },
              onClick: () => { choose(id) },
            }, h('span', null, labelOf(id)))))
          : null)
    }

    /**
     * The form + preview + export view.
     * @param {object} props - slot props plus the injected Session seat.
     */
    function OfficeStudioView(props) {
      const { t, officeSessionId, officeSession } = props
      const sessionId = officeSessionId ?? props.sessionId
      const [kind, setKind] = useState('docx')
      const [template, setTemplate] = useState('blank')
      const [title, setTitle] = useState('')
      const [requirement, setRequirement] = useState('')
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const [job, setJob] = useState(null)
      const [jobs, setJobs] = useState([])
      const [markdown, setMarkdown] = useState('')
      const [notice, setNotice] = useState('')
      const [exporting, setExporting] = useState(false)
      const [exportState, setExportState] = useState(null)
      const [exportError, setExportError] = useState('')
      const [expanded, setExpanded] = useState(false)
      const [watching, setWatching] = useState(false)
      const zoomCloseRef = useRef(null)
      const pollRef = useRef(0)
      const requestSeq = useRef(0)
      const jobsRequestSeq = useRef(0)
      const watchAbortRef = useRef(null)
      const previousFocusRef = useRef(null)
      /** Cleared on unmount so an awaited `generate` cannot restart the poll. */
      const mountedRef = useRef(true)

      const tabInfo = typeof props.useTabInfo === 'function' ? props.useTabInfo() : null
      const DocumentPortal = typeof props.useDocumentPortal === 'function' ? props.useDocumentPortal() : null

      /**
       * The Session's effective working directory. DSH keeps the original
       * header cwd separate from the mutable `workingDirectory` projection;
       * the live projection wins, then the list snapshot, then the header.
       */
      const liveDirectory = useMemo(() => {
        try {
          return officeSession?.projections?.faceOf?.('workingDirectory')
        } catch {
          return undefined
        }
      }, [officeSession])
      const subscribeCwd = useMemo(() => (listener) => {
        const disposers = []
        try {
          if (typeof liveDirectory?.subscribe === 'function') {
            const dispose = liveDirectory.subscribe(listener)
            if (typeof dispose === 'function') disposers.push(dispose)
          }
        } catch { /* optional live projection */ }
        try {
          if (typeof props.sessionList?.subscribe === 'function') {
            const dispose = props.sessionList.subscribe(listener)
            if (typeof dispose === 'function') disposers.push(dispose)
          }
        } catch { /* best-effort list subscription */ }
        return () => {
          for (const dispose of disposers) {
            try { dispose() } catch { /* already disposed */ }
          }
        }
      }, [liveDirectory, props.sessionList])
      const readCwd = useMemo(() => () => {
        try {
          const live = liveDirectory?.getSnapshot?.()
          if (typeof live === 'string') return live
          const state = props.sessionList?.getSnapshot?.()
          const fromList = state?.projectionsBySession?.[sessionId]?.values?.workingDirectory
          if (typeof fromList === 'string') return fromList
          const fromRow = state?.byId?.[sessionId]?.projectionValues?.workingDirectory
          if (typeof fromRow === 'string') return fromRow
          return state?.byId?.[sessionId]?.cwd
        } catch {
          return undefined
        }
      }, [liveDirectory, props.sessionList, sessionId])
      const cwd = React.useSyncExternalStore(subscribeCwd, readCwd, readCwd)

      // A job is "fresh" until the user edits the form again.
      const spec = job?.spec ?? null

      /** Cancel any active watcher and its pending timer. */
      const abortWatch = () => {
        if (watchAbortRef.current !== null) {
          watchAbortRef.current.abort()
          watchAbortRef.current = null
        }
        if (pollRef.current !== 0) {
          clearTimeout(pollRef.current)
          pollRef.current = 0
        }
      }

      /** Refresh the recent-job list for this workspace. */
      const loadJobs = async () => {
        if (cwd === undefined) {
          jobsRequestSeq.current += 1
          setJobs([])
          return
        }
        const request = ++jobsRequestSeq.current
        try {
          const body = await requestJson(`/office-studio/jobs?cwd=${encodeURIComponent(cwd)}`)
          if (!mountedRef.current || request !== jobsRequestSeq.current) return
          setJobs(Array.isArray(body.jobs) ? body.jobs : [])
        } catch (failure) {
          if (mountedRef.current && request === jobsRequestSeq.current) setError(t('error.jobsFailed'))
        }
      }

      /** Read one job and, for Markdown, fetch its source for the pane. */
      const loadJob = async (jobId, options = {}) => {
        // The poll can fire while the panel is closing; a late write would land
        // on an unmounted component and revive a stale interval.
        if (!mountedRef.current) return null
        if (cwd === undefined) return null
        const body = await requestJson(`/office-studio/jobs/${jobId}?cwd=${encodeURIComponent(cwd)}`)
        if (!mountedRef.current || (options.token !== undefined && options.token !== requestSeq.current)) return null
        setJob(body)
        const artifact = body.artifacts?.[0]
        if (artifact !== undefined && /\.(md|markdown)$/i.test(artifact.name)) {
          try {
            const timeout = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
              ? AbortSignal.timeout(20000)
              : undefined
            const signal = options.signal !== undefined && timeout !== undefined
              && typeof AbortSignal.any === 'function'
              ? AbortSignal.any([options.signal, timeout])
              : (options.signal ?? timeout)
            const response = await fetch(
              `/office-studio/file?cwd=${encodeURIComponent(cwd)}&jobId=${encodeURIComponent(jobId)}&name=${encodeURIComponent(artifact.name)}`,
              { credentials: 'same-origin', cache: 'no-store', ...(signal === undefined ? {} : { signal }) },
            )
            if (!response.ok) throw new Error('preview failed')
            const length = Number(response.headers.get('content-length'))
            if (Number.isFinite(length) && length > MAX_MARKDOWN_CHARS) {
              if (!mountedRef.current || (options.token !== undefined && options.token !== requestSeq.current)) return null
              setMarkdown('')
              setError(t('error.previewTooLarge'))
              return body
            }
            const text = await response.text()
            if (text.length > MAX_MARKDOWN_CHARS) {
              if (!mountedRef.current || (options.token !== undefined && options.token !== requestSeq.current)) return null
              setMarkdown('')
              setError(t('error.previewTooLarge'))
              return body
            }
            if (!mountedRef.current || (options.token !== undefined && options.token !== requestSeq.current)) return null
            setMarkdown(text)
            setError(current => (current === t('error.previewFailed') || current === t('error.previewTooLarge') ? '' : current))
          } catch {
            if (!mountedRef.current || (options.token !== undefined && options.token !== requestSeq.current)) return null
            if (options.signal?.aborted) return null
            setMarkdown('')
            setError(t('error.previewFailed'))
          }
        } else {
          setMarkdown('')
        }
        return body
      }

      useEffect(() => {
        // A working-directory switch invalidates the job, preview, and poll
        // from the previous directory before the new directory's list loads.
        abortWatch()
        requestSeq.current += 1
        setWatching(false)
        setJob(null)
        setMarkdown('')
        setJobs([])
        setExportState(null)
        setExportError('')
        setNotice('')
        setError('')
        void loadJobs()
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [cwd])

      useEffect(() => {
        setTemplate('blank')
      }, [kind])

      /**
       * Stop any running poll when the view unmounts. The setup side restores
       * the flag so React StrictMode's setup → cleanup → setup cycle works.
       */
      useEffect(() => {
        mountedRef.current = true
        return () => {
          mountedRef.current = false
          requestSeq.current += 1
          abortWatch()
        }
      }, [])

      /**
       * Start polling until the job has an artifact and, for Office kinds, its
       * preview. The agent writes the document first and converts it right
       * after, so stopping on the first artifact would miss the preview; a
       * preview that never arrives ends after `PREVIEW_GRACE_MS`.
       * @param {string} jobId - job to watch.
       * @param {string} jobKind - document kind, which decides whether a preview is expected.
       */
      const watch = (jobId, jobKind) => {
        if (!mountedRef.current) return
        abortWatch()
        setWatching(true)
        const token = ++requestSeq.current
        const controller = new AbortController()
        watchAbortRef.current = controller
        const started = Date.now()
        const needsPreview = jobKind !== 'md'
        let artifactSeenAt = 0
        let lastSignature = ''
        let stableTicks = 0
        let failures = 0
        // One request in flight at a time and one generation token: a fixed
        // interval would stack requests, and a late answer from an old job
        // must never overwrite the current preview.
        const tick = async () => {
          pollRef.current = 0
          if (!mountedRef.current || token !== requestSeq.current) return
          try {
            const body = await loadJob(jobId, { token, signal: controller.signal })
            if (!mountedRef.current || token !== requestSeq.current) return
            if (body !== null) {
              failures = 0
              // The Host expires a job from its original createdAt. Reopening
              // it near the deadline must not restart a fresh local 30min clock.
              if (body.phase === 'expired') {
                setWatching(false)
                return
              }
              const artifact = body.artifacts?.[0]
              const hasTarget = artifact !== undefined
              const signature = hasTarget ? `${artifact.name}:${artifact.size}:${artifact.mtime}` : ''
              if (signature === '') {
                lastSignature = ''
                stableTicks = 0
              } else if (signature === lastSignature) {
                stableTicks += 1
              } else {
                lastSignature = signature
                stableTicks = 1
              }
              const artifactReady = hasTarget && stableTicks >= 2
              const hasPreview = body.preview !== undefined
              const done = artifactReady && (!needsPreview || hasPreview)
              if (hasTarget && artifactSeenAt === 0) artifactSeenAt = Date.now()
              // A slow Office conversion can take longer than a few ticks; keep
              // asking for the preview until the grace window closes instead of
              // dropping it six seconds after the document appears.
              const previewTimedOut = needsPreview && hasTarget && !hasPreview
                && Date.now() - artifactSeenAt > PREVIEW_GRACE_MS
              if (done || previewTimedOut) {
                setWatching(false)
                void loadJobs()
                return
              }
              if (Date.now() - started > PRODUCING_HORIZON_MS) {
                setWatching(false)
                setJob(current => (current?.jobId === jobId ? { ...current, phase: 'expired' } : current))
                setError(t('error.timedOut'))
                return
              }
            }
          } catch {
            if (!mountedRef.current || token !== requestSeq.current) return
            failures += 1
            if (failures >= 3) {
              setWatching(false)
              setJob(current => (current?.jobId === jobId ? { ...current, phase: 'failed' } : current))
              setError(t('error.pollFailed'))
              return
            }
          }
          if (!mountedRef.current || token !== requestSeq.current) return
          const delay = failures === 0 ? POLL_MS : Math.min(POLL_MS * 2 ** failures, 8000)
          pollRef.current = setTimeout(tick, delay)
        }
        pollRef.current = setTimeout(tick, POLL_MS)
      }

      /** Ask the Session's agent to produce the document this form describes. */
      const generate = async () => {
        if (cwd === undefined) {
          setError(t('error.noWorkspace'))
          return
        }
        if (officeSession === undefined) {
          setError(t('error.noSession'))
          return
        }
        abortWatch()
        setWatching(false)
        const generation = ++requestSeq.current
        setBusy(true)
        setError('')
        setNotice('')
        setExportError('')
        setMarkdown('')
        setJob(null)
        try {
          const created = await requestJson('/office-studio/jobs', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ cwd, sessionId, kind, title, template, requirement }),
          })
          if (!mountedRef.current || generation !== requestSeq.current) return
          setJob({ jobId: created.jobId, spec: created.spec, artifacts: [], files: [], phase: 'producing' })
          const text = created.prompt
          const echo = officeSession.beginSubmission({
            mode: 'queue',
            text,
            attachments: [],
            onRetire: (retirement) => {
              if (retirement?.reason === 'failed' && mountedRef.current
                && generation === requestSeq.current) setError(t('error.promptFailed'))
            },
          })
          // The local echo must be retired if the prompt itself throws, or the
          // Chat keeps a pending submission that never settles. The admission
          // round-trip is bounded for the same reason as every other request.
          let result
          const admission = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
            ? AbortSignal.timeout(20000)
            : undefined
          try {
            result = await officeSession.prompt([{ type: 'text', text }], 'queue', admission, echo.requestId)
          } catch (error) {
            echo.abandon()
            throw error
          }
          if (result === undefined || result.ok !== true) {
            echo.abandon()
            throw new Error(result?.error?.message ?? t('error.promptFailed'))
          }
          if (!mountedRef.current || generation !== requestSeq.current) return
          setNotice(t('notice.submitted'))
          watch(created.jobId, created.spec?.kind ?? kind)
        } catch (failure) {
          if (!mountedRef.current || generation !== requestSeq.current) return
          // The job directory exists but nothing will ever fill it: leave the
          // pane empty and let the error explain why, instead of showing a
          // generation that is not running.
          setJob(null)
          setError(failure instanceof Error ? failure.message : String(failure))
        } finally {
          if (mountedRef.current) setBusy(false)
        }
      }

      /** Stop waiting for the current job; the agent may still finish writing. */
      const stopWatching = () => {
        requestSeq.current += 1
        abortWatch()
        setWatching(false)
        setJob(current => (current?.phase === 'producing' ? { ...current, phase: 'cancelled' } : current))
        setNotice(t('notice.stopped'))
      }

      /** Open one earlier job from the recent list. */
      const openJob = async (jobId) => {
        abortWatch()
        setWatching(false)
        const token = ++requestSeq.current
        setMarkdown('')
        setError('')
        setNotice('')
        try {
          const body = await loadJob(jobId, { token })
          if (token !== requestSeq.current) return
          if (body !== null) {
            const kind = body.spec?.kind ?? 'docx'
            const noArtifact = (body.artifacts?.length ?? 0) === 0
            const createdAt = body.spec?.createdAt
            const recent = Number.isFinite(createdAt) && Date.now() - createdAt < PRODUCING_HORIZON_MS
            const noPreview = kind !== 'md' && body.preview === undefined
            if (body.phase === 'producing' || (recent && noArtifact) || (recent && noPreview)) {
              watch(jobId, kind)
            }
          }
        } catch (failure) {
          if (!mountedRef.current || token !== requestSeq.current) return
          setError(failure instanceof Error ? failure.message : String(failure))
        }
      }

      /**
       * Ask where to put the file, then copy it there.
       *
       * The suggested folder uses `/` so the same default works on every
       * platform; the Host creates it when it does not exist yet.
       */
      const startExport = () => {
        const artifact = job?.artifacts?.[0]
        if (artifact === undefined || cwd === undefined || exporting) return
        setExportError('')
        setExportState({
          destDir: `${cwd.replace(/[\\/]+$/, '')}/exports`,
          filename: artifact.name,
          overwrite: false,
        })
      }

      /** Escape closes the export dialog, as it closes every other overlay. */
      useEffect(() => {
        if (exportState === null) return undefined
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            if (exporting) setNotice(t('notice.exportBackground'))
            setExportState(null)
          }
        }
        document.addEventListener('keydown', onKeyDown)
        return () => document.removeEventListener('keydown', onKeyDown)
      }, [exportState, exporting])

      /**
       * The expanded preview covers the window: Escape closes it, the page under
       * it must not scroll, and focus moves to its close button so the keyboard
       * user is inside the overlay.
       */
      useEffect(() => {
        if (!expanded) return undefined
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setExpanded(false)
        }
        document.addEventListener('keydown', onKeyDown)
        const previousOverflow = document.body.style.overflow
        previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
        document.body.style.overflow = 'hidden'
        if (zoomCloseRef.current !== null) zoomCloseRef.current.focus()
        return () => {
          document.removeEventListener('keydown', onKeyDown)
          document.body.style.overflow = previousOverflow
          const previous = previousFocusRef.current
          previousFocusRef.current = null
          if (previous !== null && previous.isConnected === true) previous.focus()
        }
      }, [expanded])

      /** A different job leaves nothing worth keeping expanded. */
      useEffect(() => {
        setExpanded(false)
      }, [job?.jobId])

      const tabVisible = tabInfo === null || tabInfo.tab.visible === true
      useEffect(() => {
        if (!tabVisible) setExpanded(false)
      }, [tabVisible])

      /** Perform the copy the dialog describes. */
      const confirmExport = async () => {
        const artifact = job?.artifacts?.[0]
        if (artifact === undefined || exportState === null) return
        setExporting(true)
        setExportError('')
        setError('')
        setNotice('')
        try {
          const body = await requestJson(`/office-studio/jobs/${job.jobId}/export`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              cwd,
              name: artifact.name,
              destDir: exportState.destDir,
              filename: exportState.filename,
              overwrite: exportState.overwrite,
            }),
          }, 120000)
          setNotice(t('notice.exported', { path: body.path }))
          setExportState(null)
        } catch (failure) {
          const code = failure?.body?.error
          let message
          if (code === 'same-file') {
            message = t('error.sameFile')
          } else if (code === 'destination-not-file') {
            message = t('error.destinationNotFile')
          } else if (failure?.status === 409) {
            message = t('error.exists')
          } else if (failure?.name === 'TimeoutError') {
            message = t('error.exportTimeout')
          } else {
            message = failure instanceof Error ? failure.message : String(failure)
          }
          setExportError(message)
          setError(message)
          setNotice(current => (current === t('notice.exportBackground') ? '' : current))
        } finally {
          setExporting(false)
        }
      }

      const artifact = job?.artifacts?.[0]
      const previewName = job?.preview
      const generating = job?.phase === 'producing' || watching
      const fileUrl = (name) => cwd === undefined || job === null
        ? ''
        : `/office-studio/file?cwd=${encodeURIComponent(cwd)}&jobId=${encodeURIComponent(job.jobId)}&name=${encodeURIComponent(name)}`

      const emptyPane = (() => {
        if (job === null) return t('pane.empty')
        if (job.phase === 'expired') return t('pane.expired')
        if (job.phase === 'failed') return t('pane.failed')
        if (job.phase === 'cancelled') return t('pane.cancelled')
        if (artifact === undefined) return t('pane.producing')
        return t('pane.noPreview')
      })()

      const pane = (() => {
        if (artifact !== undefined && /\.(md|markdown)$/i.test(artifact.name)) {
          return h('div', {
            className: 'osm-md',
            dangerouslySetInnerHTML: { __html: renderMarkdown(markdown) },
          })
        }
        if (previewName !== undefined) {
          return h('iframe', {
            className: 'osm-frame',
            src: fileUrl(previewName),
            title: t('pane.previewTitle'),
          })
        }
        return h('div', { className: 'osm-empty' },
          h('div', { className: 'osm-empty-card' }, DOC_ICON, h('span', null, emptyPane)))
      })()

      /** Only real preview content is worth putting on a full window. */
      const canExpand = artifact !== undefined
        && (previewName !== undefined || /\.(md|markdown)$/i.test(artifact.name))
      const zoomBody = expanded && canExpand
        ? h('div', {
          className: 'osm-zoom',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': t('pane.previewTitle'),
          title: spec?.target ?? t('pane.title'),
        },
        h('div', { className: 'osm-zoom-body' }, pane),
        h('button', {
          type: 'button',
          className: 'osm-icon-button osm-zoom-close',
          ref: zoomCloseRef,
          title: t('pane.close'),
          'aria-label': t('pane.close'),
          onClick: () => { setExpanded(false) },
        }, CLOSE_ICON))
        : null

      return h('div', { className: 'osm-root' },
        h('div', { className: 'osm-head' },
          h('div', { className: 'osm-kinds' },
            KINDS.map(entry => h('button', {
              key: entry.id,
              type: 'button',
              className: 'osm-kind',
              'data-active': kind === entry.id,
              onClick: () => { setKind(entry.id) },
            }, t(entry.labelKey)))),
          h('span', { className: 'osm-hint' }, t(KINDS.find(entry => entry.id === kind)?.hintKey ?? 'kind.docx.hint'))),

        h('div', { className: 'osm-form' },
          h('div', { className: 'osm-form-head' },
            h('h3', { className: 'osm-form-title' }, t('form.title')),
            h('span', { className: 'osm-form-sub' }, t('form.sub'))),
          h('div', { className: 'osm-row' },
            h('label', { className: 'osm-field' },
              h('span', { className: 'osm-label' }, t('field.title')),
              h('input', {
                className: 'osm-input',
                value: title,
                placeholder: t('field.title.placeholder'),
                onChange: event => { setTitle(event.target.value) },
              })),
            h('label', { className: 'osm-field' },
              h('span', { className: 'osm-label' }, t('field.template')),
              h(OfficeSelect, {
                value: template,
                options: TEMPLATES[kind] ?? ['blank'],
                labelOf: id => t(`template.${id}`),
                onChange: id => { setTemplate(id) },
              }))),
          h('label', { className: 'osm-field' },
            h('span', { className: 'osm-label' }, t('field.requirement')),
            h('textarea', {
              className: 'osm-textarea',
              value: requirement,
              placeholder: t('field.requirement.placeholder'),
              onChange: event => { setRequirement(event.target.value) },
            })),
          h('div', { className: 'osm-actions' },
            h('button', {
              type: 'button',
              className: 'osm-primary',
              disabled: busy || generating,
              onClick: () => { void generate() },
            }, busy ? t('action.generating') : t('action.generate')),
            generating
              ? h('button', { type: 'button', className: 'osm-ghost', onClick: stopWatching }, t('action.stopWaiting'))
              : null,
            artifact !== undefined
              ? h('button', { type: 'button', className: 'osm-ghost', disabled: exporting, onClick: startExport }, t('action.export'))
              : null),
          notice === '' ? null : h('div', { className: 'osm-status' }, notice),
          error === '' ? null : h('div', { className: 'osm-error' }, error),
          jobs.length === 0 ? null : h('div', { className: 'osm-jobs' },
            h('span', { className: 'osm-label' }, t('jobs.title')),
            jobs.slice(0, 12).map(record => h('button', {
              key: record.jobId,
              type: 'button',
              className: 'osm-job',
              'data-active': job?.jobId === record.jobId,
              onClick: () => { void openJob(record.jobId) },
            },
            h('span', null, record.spec?.title ?? record.spec?.target ?? record.jobId),
            h('span', { className: 'osm-job-time' }, clockOf(record.spec?.createdAt)))))),

        h('div', { className: 'osm-pane' },
          h('div', { className: 'osm-pane-head' },
            h('span', { className: 'osm-pane-title' }, spec?.target ?? t('pane.title')),
            artifact === undefined ? null : h('span', { className: 'osm-job-time' }, formatBytes(artifact.size)),
            canExpand
              ? h('button', {
                type: 'button',
                className: 'osm-icon-button',
                title: t('pane.expand'),
                'aria-label': t('pane.expand'),
                onClick: () => { setExpanded(true) },
              }, EXPAND_ICON)
              : null),
          h('div', { className: 'osm-pane-body' },
            expanded
              ? h('div', { className: 'osm-empty' },
                h('div', { className: 'osm-empty-card' }, DOC_ICON, h('span', null, t('pane.expandedHint'))))
              : pane)),

        // The expanded preview is portalled so the sidebar's own overflow cannot
        // clip it, and it is the only place the content is rendered while open,
        // so a PDF is never mounted twice.
        zoomBody !== null
          ? (DocumentPortal !== null
            ? h(DocumentPortal, null, zoomBody)
            : createPortal(zoomBody, document.body))
          : null,

        exportState === null ? null : h('div', { className: 'osm-dialog-mask', onClick: () => { if (!exporting) setExportState(null) } },
          h('div', { className: 'osm-dialog', onClick: event => { event.stopPropagation() } },
            h('h3', null, t('export.title')),
            h('label', { className: 'osm-field' },
              h('span', { className: 'osm-label' }, t('export.dir')),
              h('input', {
                className: 'osm-input',
                value: exportState.destDir,
                onChange: event => { setExportState({ ...exportState, destDir: event.target.value }) },
              })),
            h('label', { className: 'osm-field' },
              h('span', { className: 'osm-label' }, t('export.filename')),
              h('input', {
                className: 'osm-input',
                value: exportState.filename,
                onChange: event => { setExportState({ ...exportState, filename: event.target.value }) },
              })),
            h('label', { className: 'osm-check' },
              h('input', {
                type: 'checkbox',
                checked: exportState.overwrite,
                onChange: event => { setExportState({ ...exportState, overwrite: event.target.checked }) },
              }),
              t('export.overwrite')),
            exportError === '' ? null : h('div', { className: 'osm-error', role: 'alert' }, exportError),
            h('div', { className: 'osm-dialog-actions' },
              h('button', { type: 'button', className: 'osm-ghost', disabled: exporting, onClick: () => { setExportState(null) } }, t('export.cancel')),
              h('button', { type: 'button', className: 'osm-primary', disabled: exporting, onClick: () => { void confirmExport() } }, exporting ? t('export.copying') : t('export.confirm'))))))
    }

    const zh = {
      'view.title': '制作文件',
      'tab.title': '制作文件',
      'tab.open': '打开制作文件面板',
      'guide.title': '制作文件',
      'guide.description': '生成 Word / Excel / PPT / Markdown',
      'kind.docx': 'Word 文档',
      'kind.docx.hint': '生成 .docx，适合报告、纪要、合同',
      'kind.xlsx': 'Excel 表格',
      'kind.xlsx.hint': '生成 .xlsx，适合预算、清单、数据表',
      'kind.pptx': 'PPT 演示',
      'kind.pptx.hint': '生成 .pptx，适合汇报、培训',
      'kind.md': 'Markdown',
      'kind.md.hint': '生成 .md，纯文本、可版本管理',
      'field.title': '标题',
      'form.title': '需求',
      'form.sub': '选类型 · 填要求',
      'field.title.placeholder': '例如：第 49 周项目周报',
      'field.template': '模板',
      'field.requirement': '具体要求',
      'field.requirement.placeholder': '写清楚要什么内容、给谁看、多长、重点是什么。留空则按模板生成。',
      'template.blank': '空白（按需求自拟结构）',
      'template.minutes': '会议纪要',
      'template.weekly': '项目周报',
      'template.resume': '个人简历',
      'template.contract': '合同 / 协议',
      'template.budget': '预算表',
      'template.tasks': '任务清单',
      'template.dataset': '数据表',
      'template.review': '项目汇报',
      'template.training': '培训课件',
      'template.notes': '笔记',
      'template.guide': '说明文档',
      'action.generate': '生成',
      'action.generating': '提交中…',
      'action.stopWaiting': '停止等待',
      'action.export': '导出…',
      'pane.title': '预览',
      'pane.empty': '左侧填写需求后点「生成」，文件会先落在工作区的 .dsh-office 目录里',
      'pane.producing': '正在生成，通常需要几十秒…',
      'pane.expired': '超过 30 分钟没有产物，已停止等待；可以重新生成或检查会话。',
      'pane.failed': '读取进度失败，已停止自动刷新；可以重新打开这个任务。',
      'pane.cancelled': '已停止等待；agent 可能仍在后台生成。',
      'pane.noPreview': '已生成，但没有预览文件。可以直接导出。',
      'pane.previewTitle': '文档预览',
      'pane.expand': '最大化预览',
      'pane.close': '关闭最大化预览',
      'pane.expandedHint': '预览已在最大化窗口打开',
      'jobs.title': '最近生成',
      'notice.submitted': '已把需求发给当前会话，正在生成…',
      'notice.exported': '已导出到 {path}',
      'notice.exportBackground': '文件仍在后台复制，完成后会在这里提示结果。',
      'notice.stopped': '已停止等待；如果 agent 之后写完文件，重新打开该任务即可看到。',
      'export.title': '导出文件',
      'export.dir': '目标文件夹',
      'export.filename': '文件名',
      'export.overwrite': '已存在时覆盖',
      'export.cancel': '取消',
      'export.confirm': '导出',
      'export.copying': '复制中…',
      'error.noWorkspace': '当前会话没有工作区目录，无法生成文件',
      'error.noSession': '当前会话尚未就绪',
      'error.promptFailed': '需求没能发送到会话，请重试',
      'error.exists': '目标位置已有同名文件，勾选「已存在时覆盖」或改名',
      'error.jobsFailed': '无法读取最近生成列表',
      'error.timedOut': '等待产物超时，已停止刷新',
      'error.pollFailed': '连续多次无法连接 Host，已停止刷新',
      'error.previewTooLarge': 'Markdown 文件过大，未在面板中预览',
      'error.previewFailed': 'Markdown 内容读取失败，请重新打开该任务重试',
      'error.sameFile': '导出的目标就是源文件自身，已拒绝',
      'error.destinationNotFile': '目标位置不是普通文件，已拒绝覆盖',
      'error.exportTimeout': '导出请求超时，Host 可能仍在复制；请稍后核对目标文件是否生成或更新。',
    }

    const en = {
      'view.title': 'Make a document',
      'tab.title': 'Make a document',
      'tab.open': 'Open the document desk',
      'guide.title': 'Make a document',
      'guide.description': 'Word / Excel / Slides / Markdown',
      'kind.docx': 'Word',
      'kind.docx.hint': 'Produces .docx — reports, minutes, contracts',
      'kind.xlsx': 'Excel',
      'kind.xlsx.hint': 'Produces .xlsx — budgets, checklists, data tables',
      'kind.pptx': 'Slides',
      'kind.pptx.hint': 'Produces .pptx — reviews, training decks',
      'kind.md': 'Markdown',
      'kind.md.hint': 'Produces .md — plain text, version-friendly',
      'field.title': 'Title',
      'form.title': 'Request',
      'form.sub': 'Type · what it must say',
      'field.title.placeholder': 'e.g. Week 49 project report',
      'field.template': 'Template',
      'field.requirement': 'What it must contain',
      'field.requirement.placeholder': 'Say what the document covers, who reads it, how long it is, and what matters most. Leave blank to follow the template.',
      'template.blank': 'Blank (structure from your request)',
      'template.minutes': 'Meeting minutes',
      'template.weekly': 'Weekly report',
      'template.resume': 'Resume',
      'template.contract': 'Contract',
      'template.budget': 'Budget',
      'template.tasks': 'Task list',
      'template.dataset': 'Dataset',
      'template.review': 'Project review',
      'template.training': 'Training deck',
      'template.notes': 'Notes',
      'template.guide': 'Guide',
      'action.generate': 'Generate',
      'action.generating': 'Sending…',
      'action.stopWaiting': 'Stop waiting',
      'action.export': 'Export…',
      'pane.title': 'Preview',
      'pane.empty': 'Describe what you need, then press Generate. The file lands in the workspace’s .dsh-office folder first.',
      'pane.producing': 'Generating — this usually takes under a minute…',
      'pane.expired': 'No output after 30 minutes; stopped waiting. Generate again or check the Session.',
      'pane.failed': 'Could not read progress; stopped refreshing. Reopen this job to try again.',
      'pane.cancelled': 'Stopped waiting; the agent may still be writing in the background.',
      'pane.noPreview': 'Generated without a preview file. You can still export it.',
      'pane.previewTitle': 'Document preview',
      'pane.expand': 'Maximize preview',
      'pane.close': 'Close the maximized preview',
      'pane.expandedHint': 'The preview is open in the maximized window',
      'jobs.title': 'Recent',
      'notice.submitted': 'Sent to this Session — generating now…',
      'notice.exported': 'Exported to {path}',
      'notice.exportBackground': 'The file is still copying in the background; the result will appear here when it finishes.',
      'notice.stopped': 'Stopped waiting; if the agent finishes later, reopen this job to see it.',
      'export.title': 'Export file',
      'export.dir': 'Destination folder',
      'export.filename': 'File name',
      'export.overwrite': 'Overwrite if it exists',
      'export.cancel': 'Cancel',
      'export.confirm': 'Export',
      'export.copying': 'Copying…',
      'error.noWorkspace': 'This Session has no working directory, so a file cannot be created',
      'error.noSession': 'This Session is not ready yet',
      'error.promptFailed': 'The request could not be sent to the Session; try again',
      'error.exists': 'A file with that name already exists — tick “Overwrite” or rename it',
      'error.jobsFailed': 'Could not read the recent jobs list',
      'error.timedOut': 'Timed out waiting for the file; stopped refreshing',
      'error.pollFailed': 'Could not reach the Host repeatedly; stopped refreshing',
      'error.previewTooLarge': 'The Markdown file is too large to preview in the panel',
      'error.previewFailed': 'Could not read the Markdown content; reopen this job to try again',
      'error.sameFile': 'The export destination is the source file itself; refused',
      'error.destinationNotFile': 'The destination exists but is not a regular file; refused',
      'error.exportTimeout': 'The export request timed out; the Host may still be copying. Check the destination file before retrying.',
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'sidebarRightTabs', 'sidebarRight'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)

        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'office-studio: dictionaries')

        const style = document.createElement('style')
        style.dataset.dshPlugin = NS
        style.textContent = CSS
        ctx.effect(() => {
          document.head.append(style)
          return () => { style.remove() }
        }, 'office-studio: styles')

        // The desk is a right-Sidebar tab, not a `conversation.view`. A view tab
        // makes the shell unmount the Chat when it opens, and mounting Chat again
        // rebuilds the whole transcript — seconds on a long Session. The right
        // column leaves the Chat mounted, so opening the desk costs nothing and
        // the conversation stays visible beside it.
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: TAB_ID,
          kind: TAB_KIND,
          title: () => t('tab.title'),
          // Also offered as a card on the column's guide page, so the desk is
          // reachable without hunting for the header button.
          guide: [{
            id: 'desk',
            order: 30,
            title: () => t('guide.title'),
            description: () => t('guide.description'),
          }],
          // Keep the desk mounted while the column is collapsed so a generation
          // that is already running keeps reporting instead of restarting.
          keepMounted: true,
        }), 'office-studio: sidebar tab type')

        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: TAB_ID,
          locale: NS,
          inject: (sessionId) => {
            const binding = ctx.sessions.binding(sessionId)
            return {
              officeSessionId: sessionId,
              officeSession: binding?.session,
              sessionList: ctx.sessions.list,
            }
          },
        }, OfficeStudioView))
        ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab.title',
          key: TAB_ID,
          locale: NS,
        }, function OfficeTabTitle({ t }) {
          return t('tab.title')
        }))

        // The entry point: the conversation header's utilities seat, beside the
        // buttons it visually belongs to. Opens (or reveals) the desk tab.
        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities',
          id: 'office-studio',
          order: 6,
          locale: NS,
          inject: () => ({
            openDesk: () => { ctx.sidebarRight.openTab(TAB_KIND) },
          }),
        }, function OfficeHeaderButton(props) {
          return h('button', {
            type: 'button',
            className: 'osm-header-button',
            title: props.t('tab.open'),
            'aria-label': props.t('tab.open'),
            onClick: () => { props.openDesk() },
          }, DOC_ICON)
        }))
      },
    }
  },
})
