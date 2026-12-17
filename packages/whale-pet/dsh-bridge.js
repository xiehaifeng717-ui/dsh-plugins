/**
 * DSH -> desktop-pet bridge for whale-pet.
 *
 * The pure tracker in this file folds live DSH session/agent events into two
 * small presentation records: a live work-state bubble and a higher-priority
 * notification (waiting approval/question, completed, error, ...). The bridge
 * publishes that snapshot to a local JSON file read by the WPF helper and
 * exposes a short-lived "focus this session" command to the web client.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const WAITING_ALERT_KINDS = new Set(['waiting-approval', 'waiting-question'])

function isWaitingAlert(alert) {
  return !!alert && WAITING_ALERT_KINDS.has(alert.kind)
}

function truncate(text, limit = 18) {
  const value = String(text ?? '').replace(/\s+/g, ' ').trim()
  if (value.length <= limit) return value
  return value.slice(0, Math.max(1, limit - 1)) + '…'
}

const TOOL_LABELS = [
  [/^(read|read_file|file_read|view)/i, '翻翻文件…'],
  [/^(edit|write|patch|apply_patch|str_replace|replace|create)/i, '改点东西…'],
  [/^(grep|glob|search|list|find)/i, '找找线索…'],
  [/^(bash|powershell|pwsh|terminal|exec|shell|command|run)/i, '跑一下命令…'],
  [/^(web|fetch|http|browser|webfetch|websearch)/i, '上网查查…'],
  [/^(todo|plan)/i, '理一理计划…'],
  [/^(subagent|workflow|agent)/i, '叫小伙伴一起想…'],
  [/^(present|deliver)/i, '整理一下成果…'],
  [/^(ask_user_question)/i, '有个问题想问你…'],
]

export function toolBubbleText(name) {
  const raw = String(name ?? '').trim()
  if (!raw) return '正在忙…'
  for (const [pattern, text] of TOOL_LABELS) {
    if (pattern.test(raw)) return text
  }
  return `正在用 ${truncate(raw, 16)}…`
}

/**
 * Pure state fold for live top-level DSH sessions. It has no Cordis
 * dependency so it can be unit-tested with synthetic events and a fake clock.
 */
export class PetStatusTracker {
  constructor(options = {}) {
    this.now = options.now ?? (() => Date.now())
    this.sessions = new Map()
    this.nextBubbleId = 1
    this.nextAlertId = 1
  }

  ensure(id, title = '') {
    let session = this.sessions.get(id)
    if (!session) {
      session = {
        id,
        title: '',
        running: false,
        updatedAt: this.now(),
        pendingApprovals: new Map(),
        questionCalls: new Set(),
        pendingQuestionCount: 0,
        stateBubble: null,
        alert: null,
      }
      this.sessions.set(id, session)
    }
    if (title) session.title = String(title)
    return session
  }

  hasSession(id) {
    return this.sessions.has(id)
  }

  setTitle(id, title) {
    if (!title) return
    const session = this.ensure(id)
    session.title = String(title)
    session.updatedAt = this.now()
  }

  forget(id) {
    this.sessions.delete(id)
  }

  remove(id) {
    this.sessions.delete(id)
  }

  startAgent(id, options = {}) {
    const session = this.ensure(id, options.title ?? '')
    const now = this.now()
    session.running = options.status === 'running'
    session.updatedAt = now
    if (session.running && !session.alert) {
      this.setStateBubble(session, 'thinking', '让我想想…', 'working', now + 4200)
    }
  }

  setRunning(id, status, title = '') {
    const session = this.ensure(id, title)
    const now = this.now()
    const wasRunning = session.running
    session.running = status === 'running'
    session.updatedAt = now
    if (session.running && !wasRunning && !session.alert) {
      this.setStateBubble(session, 'thinking', '让我想想…', 'working', now + 4200)
    }
  }

  handleAgentError(id, title = '') {
    const session = this.ensure(id, title)
    const now = this.now()
    session.updatedAt = now
    session.stateBubble = null
    this.setAlert(session, 'error')
  }

  setStateBubble(session, key, text, tone, expiresAt) {
    session.stateBubble = {
      id: this.nextBubbleId++,
      key,
      text,
      tone,
      createdAt: this.now(),
      expiresAt,
    }
    session.updatedAt = this.now()
  }

  clearStateBubble(session) {
    if (session.stateBubble) {
      session.stateBubble = null
      session.updatedAt = this.now()
    }
  }

  setAlert(session, kind, options = {}) {
    session.alert = {
      id: this.nextAlertId++,
      kind,
      toolName: options.toolName ?? '',
      createdAt: this.now(),
      // Waiting alerts stay until the matching decided/answer event; the
      // completion/error alerts are visible for a bounded celebration period.
      expiresAt: WAITING_ALERT_KINDS.has(kind) ? null : this.now() + (kind === 'done' ? 7000 : kind === 'error' ? 12000 : kind === 'interrupted' ? 10000 : 11000),
    }
    if (WAITING_ALERT_KINDS.has(kind)) session.stateBubble = null
    session.updatedAt = this.now()
  }

  /**
   * Pick the highest-priority waiting reason from the independent approval
   * and question trackers. Parallel tool calls can produce both at once, and
   * approvals can settle out of order, so the alert must be derived from what
   * is still pending rather than from the most recent event alone.
   */
  refreshWaitingState(session) {
    const now = this.now()
    const approvals = Array.from(session.pendingApprovals.values())
    const approvalTool = approvals.length ? approvals[approvals.length - 1] : ''
    const hasQuestion = session.questionCalls.size > 0 || session.pendingQuestionCount > 0
    const wanted = approvals.length ? 'waiting-approval' : hasQuestion ? 'waiting-question' : ''

    if (wanted) {
      const sameApproval = wanted === 'waiting-approval' && session.alert?.kind === 'waiting-approval'
        && session.alert.toolName === approvalTool
      const sameQuestion = wanted === 'waiting-question' && session.alert?.kind === 'waiting-question'
      if (!sameApproval && !sameQuestion) {
        this.setAlert(session, wanted, wanted === 'waiting-approval' ? { toolName: approvalTool } : {})
      } else {
        session.updatedAt = now
      }
      return
    }

    if (session.alert && isWaitingAlert(session.alert)) {
      session.alert = null
      if (session.running) this.setStateBubble(session, 'thinking', '收到，继续干活…', 'working', now + 3500)
      else session.updatedAt = now
    }
  }

  clearAlert(session) {
    if (!session.alert) return
    session.alert = null
    session.updatedAt = this.now()
  }

  /**
   * Fold one session/event. Unknown/extension event types are ignored.
   * `title` is optional and only refreshes the cached session title.
   */
  handleSessionEvent(id, event, title = '') {
    if (!event || typeof event.type !== 'string') return
    const session = this.ensure(id, title)
    if (title) session.title = String(title)
    const now = this.now()
    const data = event.data ?? {}
    session.updatedAt = now

    switch (event.type) {
      case 'session/title':
        if (typeof data.title === 'string' && data.title) session.title = data.title
        return

      case 'turn/start': {
        session.running = true
        if (session.alert && !isWaitingAlert(session.alert)) session.alert = null
        this.setStateBubble(session, 'thinking', '开工啦，让我想想…', 'working', now + 4200)
        return
      }

      case 'assistant/message': {
        const blocks = Array.isArray(data.message?.content) ? data.message.content : []
        const callsTool = blocks.some(block => block && block.type === 'tool-call')
        const text = callsTool ? '想好了，动手试试…' : '组织一下回答…'
        if (!isWaitingAlert(session.alert)) this.setStateBubble(session, 'thinking', text, 'working', now + 3600)
        return
      }

      case 'assistant/attempt':
        if (!isWaitingAlert(session.alert)) this.setStateBubble(session, 'thinking', '刚才没想通，再试一次…', 'working', now + 3600)
        return

      case 'step/start':
        if (!session.stateBubble && !session.alert && session.running) {
          this.setStateBubble(session, 'thinking', '继续想想…', 'working', now + 3600)
        }
        return

      case 'tool/call': {
        const name = String(data.name ?? '')
        const callId = String(data.callId ?? '')
        if (name === 'ask_user_question') {
          if (callId) session.questionCalls.add(callId)
          this.refreshWaitingState(session)
          return
        }
        if (!isWaitingAlert(session.alert)) {
          this.setStateBubble(session, 'tool', toolBubbleText(name), 'working', now + 4500)
        }
        return
      }

      case 'tool/result': {
        const callId = String(data.message?.toolCallId ?? data.message?.source?.callId ?? '')
        if (callId) session.questionCalls.delete(callId)
        this.refreshWaitingState(session)
        const failed = data.message?.isError === true || !!data.error
        if (!isWaitingAlert(session.alert)) {
          if (failed) {
            this.setStateBubble(session, 'tool-error', '工具报错了，我来看看…', 'warning', now + 4200)
          } else {
            this.setStateBubble(session, 'thinking', '工具跑完了，我继续…', 'working', now + 3200)
          }
        }
        return
      }

      case 'approval/asked': {
        const approvalId = String(data.id ?? '')
        if (approvalId) session.pendingApprovals.set(approvalId, String(data.toolName ?? ''))
        this.refreshWaitingState(session)
        return
      }

      case 'approval/decided': {
        const approvalId = String(data.id ?? '')
        if (approvalId) session.pendingApprovals.delete(approvalId)
        this.refreshWaitingState(session)
        return
      }

      case 'turn/end': {
        const kind = data.reason?.kind ?? 'unknown'
        const wasWaiting = isWaitingAlert(session.alert)
        session.running = false
        session.questionCalls.clear()
        session.pendingApprovals.clear()
        session.pendingQuestionCount = 0
        if (wasWaiting) session.alert = null
        session.stateBubble = null
        switch (kind) {
          case 'completed':
            this.setAlert(session, 'done')
            break
          case 'error':
            this.setAlert(session, 'error')
            break
          case 'blocked':
            this.setAlert(session, 'blocked')
            break
          case 'max-tokens':
            this.setAlert(session, 'limit')
            break
          case 'interrupted':
            this.setAlert(session, 'interrupted')
            break
          case 'aborted':
            if (data.reason?.reason?.kind === 'user') {
              this.setStateBubble(session, 'info', '好，停下了。', 'info', now + 2800)
            }
            break
          default:
            break
        }
        return
      }

      default:
        return
    }
  }

  /**
   * Reconcile with the built-in `userQuestions` projection. `count` is the
   * number of active timed questions; blocking ask_user_question calls are
   * tracked through questionCalls instead.
   */
  setQuestionCount(id, count, title = '') {
    const session = this.ensure(id, title)
    session.pendingQuestionCount = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0
    this.refreshWaitingState(session)
  }

  _prune(session, now) {
    if (session.stateBubble && session.stateBubble.expiresAt !== null && session.stateBubble.expiresAt <= now) {
      session.stateBubble = null
    }
    if (session.alert && session.alert.expiresAt !== null && session.alert.expiresAt <= now) {
      session.alert = null
    }
  }

  _alertText(session) {
    const alert = session.alert
    const title = truncate(session.title, 18)
    if (!alert) return ''
    switch (alert.kind) {
      case 'waiting-approval':
        return alert.toolName ? `在等你批准：${truncate(alert.toolName, 18)}` : '有个操作在等你批准～'
      case 'waiting-question':
        return '有个问题等你回答～'
      case 'done':
        return title ? `「${title}」搞定啦～` : '搞定啦～'
      case 'error':
        return title ? `「${title}」出错了，去看看…` : '呜，出错了，去看看…'
      case 'blocked':
        return title ? `「${title}」卡住了，需要你处理…` : '卡住了，需要你处理一下…'
      case 'limit':
        return '话说到上限了，要不要继续？'
      case 'interrupted':
        return '刚才断了一下，进度还在…'
      default:
        return '有新的状态，点我看看。'
    }
  }

  _alertTone(alert) {
    if (!alert) return 'info'
    if (WAITING_ALERT_KINDS.has(alert.kind)) return 'waiting'
    if (alert.kind === 'done') return 'done'
    if (alert.kind === 'error') return 'error'
    if (alert.kind === 'blocked' || alert.kind === 'limit' || alert.kind === 'interrupted') return 'warning'
    return 'info'
  }

  /**
   * Build the wire snapshot consumed by the WPF helper. The shape only changes
   * when a visible record changes/expires, so the bridge can compare JSON and
   * avoid writing the file every tick.
   */
  getSnapshot() {
    const now = this.now()
    for (const session of this.sessions.values()) this._prune(session, now)

    const sessions = Array.from(this.sessions.values())
    const runningCount = sessions.filter(session => session.running).length
    const waitingCount = sessions.filter(session => isWaitingAlert(session.alert)).length
    const waitingAlerts = sessions.filter(session => isWaitingAlert(session.alert))
    const otherAlerts = sessions.filter(session => session.alert && !isWaitingAlert(session.alert))
    const alertSession = (waitingAlerts.length ? waitingAlerts : otherAlerts)
      .slice()
      .sort((a, b) => (b.alert.createdAt - a.alert.createdAt))[0]

    const stateSession = sessions
      .filter(session => session.stateBubble)
      .sort((a, b) => b.stateBubble.createdAt - a.stateBubble.createdAt)[0]

    const infoSuffix = (runningCount > 1 || waitingCount > 1)
      ? `（${runningCount} 个会话在跑${waitingCount > 1 ? `，${waitingCount} 项待确认` : ''}）`
      : ''

    let alert = null
    if (alertSession) {
      const record = alertSession.alert
      alert = {
        key: `alert:${record.id}:${runningCount}:${waitingCount}`,
        kind: record.kind,
        text: this._alertText(alertSession) + infoSuffix,
        tone: this._alertTone(record),
        ttlMs: record.expiresAt === null ? 0 : Math.max(0, record.expiresAt - record.createdAt),
        clickable: true,
        sessionId: alertSession.id,
        title: alertSession.title,
      }
    }

    let stateBubble = null
    if (stateSession) {
      const record = stateSession.stateBubble
      stateBubble = {
        key: `state:${record.id}:${runningCount}:${waitingCount}`,
        text: record.text + infoSuffix,
        tone: record.tone,
        ttlMs: Math.max(0, record.expiresAt - record.createdAt),
        clickable: false,
        sessionId: stateSession.id,
        title: stateSession.title,
      }
    }

    return {
      available: true,
      version: 1,
      runningCount,
      waitingCount,
      sessionCount: sessions.length,
      stateBubble,
      alert,
    }
  }
}

function atomicWriteJson(path, value) {
  mkdirSync(dirname(path), { recursive: true })
  const text = JSON.stringify(value)
  const tmp = `${path}.${process.pid}.tmp`
  writeFileSync(tmp, text, 'utf8')
  try {
    renameSync(tmp, path)
  } catch {
    // On Windows a reader may hold the previous file open for a moment.
    writeFileSync(path, text, 'utf8')
    try { unlinkSync(tmp) } catch { /* already gone */ }
  }
}

const FOCUS_REQUEST_POLL_MS = 300
const STATUS_HEARTBEAT_MS = 300

/**
 * Wire the pure tracker to the running DSH Host. All listeners and timers are
 * disposed together; the returned object exposes the current focus command.
 */
export function createDshBridge(ctx, options) {
  const statusPath = options.statusPath
  const focusRequestPath = options.focusRequestPath
  const now = options.now ?? (() => Date.now())
  const tracker = new PetStatusTracker({ now })
  const startedAt = now()
  const offs = []
  let revision = 0
  let lastShape = ''
  let timer = null
  let disposed = false
  let lastFocusRequestId = ''
  let focusSeq = 0
  let focusCommand = null

  function getService(name) {
    try { return typeof ctx.get === 'function' ? ctx.get(name) : undefined } catch { return undefined }
  }

  function isTopLevel(session) {
    return !!session && session.header?.origin !== 'subagent'
  }

  function titleOf(session) {
    if (!session) return ''
    try {
      const service = getService('sessionTitle')
      if (service && typeof service.get === 'function') {
        const snap = service.get(session)
        if (snap && typeof snap.title === 'string' && snap.title) return snap.title
      }
    } catch { /* optional service */ }
    try {
      const projections = getService('sessionProjections')
      if (projections && typeof projections.getProjections === 'function') {
        const snap = projections.getProjections(session, ['title'])
        const title = snap?.values?.title
        if (typeof title === 'string' && title) return title
      }
    } catch { /* projection key may be unavailable */ }
    return ''
  }

  function questionCountOf(session) {
    try {
      const projections = getService('sessionProjections')
      if (!projections || typeof projections.getProjections !== 'function') return 0
      const snap = projections.getProjections(session, ['userQuestions'])
      const active = snap?.values?.userQuestions?.active
      return Array.isArray(active) ? active.length : 0
    } catch { return 0 }
  }

  function syncQuestions(session, id, title) {
    tracker.setQuestionCount(id, questionCountOf(session), title)
  }

  function on(name, handler) {
    try {
      const dispose = ctx.on(name, (a, b) => {
        if (disposed) return
        try { handler(a, b) } catch { /* observers must never break DSH */ }
      })
      if (typeof dispose === 'function') offs.push(dispose)
    } catch { /* event may not exist in this DSH build */ }
  }

  on('agent/created', (payload) => {
    const agent = payload?.agent
    if (!agent || !isTopLevel(agent.session)) return
    const title = titleOf(agent.session)
    tracker.startAgent(agent.id, { title, status: agent.status })
  })

  on('agent/status', (payload) => {
    const agent = payload?.agent
    if (!agent || !isTopLevel(agent.session)) return
    tracker.setRunning(agent.id, payload.status, titleOf(agent.session))
  })

  on('agent/error', (payload) => {
    const agent = payload?.agent
    if (!agent || !isTopLevel(agent.session)) return
    tracker.handleAgentError(agent.id, titleOf(agent.session))
  })

  on('agent/disposed', (payload) => {
    const agent = payload?.agent ?? payload
    if (!agent || typeof agent.id !== 'string') return
    tracker.remove(agent.id)
  })

  on('session/disposed', (session) => {
    if (!session || typeof session.id !== 'string') return
    tracker.remove(session.id)
  })

  on('session/event', (session, event) => {
    if (!session || typeof session.id !== 'string' || !isTopLevel(session) || !event) return
    const title = titleOf(session)
    tracker.handleSessionEvent(session.id, event, title)
    if (event.type === 'tool/call' || event.type === 'tool/result' || event.type === 'tool/ptc-dispatch'
      || event.type === 'user/message' || event.type === 'approval/decided') {
      syncQuestions(session, session.id, title)
    }
  })

  // Bootstrap currently live top-level agents. They may have been created
  // before this plugin was loaded/reloaded.
  try {
    const agents = getService('agents')
    if (agents && typeof agents.list === 'function') {
      for (const agent of agents.list()) {
        if (!agent || !isTopLevel(agent.session)) continue
        const title = titleOf(agent.session)
        tracker.startAgent(agent.id, { title, status: agent.status })
        // A timed question can still be alive after the agent's public status
        // left "running"; restore projection state for every live agent.
        syncQuestions(agent.session, agent.id, title)
      }
    }
  } catch { /* optional bootstrap */ }

  function flushStatus() {
    const content = tracker.getSnapshot()
    const shape = JSON.stringify(content)
    if (shape === lastShape) return
    const nextRevision = revision + 1
    try {
      atomicWriteJson(statusPath, {
        ...content,
        revision: nextRevision,
        generatedAt: now(),
      })
      // Only remember a successful publication. A transient lock/rename
      // failure should be retried on the next heartbeat instead of silently
      // marking an unwritten snapshot as delivered.
      lastShape = shape
      revision = nextRevision
    } catch { /* writing local status is best-effort; retry next tick */ }
  }

  function pollFocusRequest() {
    if (!focusRequestPath) return
    try {
      if (!existsSync(focusRequestPath)) return
      const raw = readFileSync(focusRequestPath, 'utf8')
      if (!raw) return
      const request = JSON.parse(raw)
      const requestId = typeof request?.requestId === 'string' ? request.requestId : ''
      const sessionId = typeof request?.sessionId === 'string' ? request.sessionId : ''
      if (!requestId || requestId === lastFocusRequestId) {
        try { unlinkSync(focusRequestPath) } catch { /* already consumed */ }
        return
      }
      const at = Number(request.at)
      if (!Number.isFinite(at) || Math.abs(now() - at) > 30000
        || !sessionId || sessionId.length > 200 || /[\s\u0000-\u001f]/.test(sessionId)) {
        // Stale or malformed requests would otherwise be re-read every 300ms.
        try { unlinkSync(focusRequestPath) } catch { /* already consumed */ }
        return
      }
      lastFocusRequestId = requestId
      focusSeq += 1
      focusCommand = {
        id: `${startedAt}:${focusSeq}`,
        sessionId,
        at: now(),
      }
      try { unlinkSync(focusRequestPath) } catch { /* may already be gone */ }
    } catch { /* half-written or absent request file */ }
  }

  timer = setInterval(() => {
    if (disposed) return
    pollFocusRequest()
    flushStatus()
  }, STATUS_HEARTBEAT_MS)
  flushStatus()

  return {
    tracker,
    getFocusCommand() {
      if (!focusCommand) return null
      if (now() - focusCommand.at > 15000) {
        focusCommand = null
        return null
      }
      return { ...focusCommand }
    },
    dispose() {
      disposed = true
      if (timer !== null) { clearInterval(timer); timer = null }
      for (const dispose of offs.splice(0)) {
        try { dispose() } catch { /* already disposed */ }
      }
    },
  }
}
