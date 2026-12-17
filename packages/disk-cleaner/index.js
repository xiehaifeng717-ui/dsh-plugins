/**
 * Disk Cleaner — Host half.
 *
 * The browser half is the only caller. This module owns three things:
 *
 *   1. A read-only scan that walks one user-chosen folder, bounds its work by
 *      depth, wall time, directory count, and file count, skips symlinks and
 *      reparse points, and returns the largest files plus per-folder totals.
 *   2. An explicit two-phase operation protocol. A plan can only be built from
 *      file ids that came out of a completed scan; it records the exact path,
 *      size, and mtime of every candidate, expires after PLAN_TTL_MS, and can
 *      run once. Nothing is deleted or moved before the user's second
 *      confirmation in the panel.
 *   3. Guard rails that refuse volume roots, system directories, page/swap/boot
 *      files, and the DSH profile from both plans and execution.
 *
 * It deliberately exposes no agent tool. The agent cannot scan, move, or delete
 * anything through this plugin; both phases are driven by panel clicks.
 *
 * @module @xiehaifeng717-ui/disk-cleaner
 */

import { constants, promises as fsp, realpath as realpathCallback } from 'node:fs'
import { basename, dirname, isAbsolute, join, parse, resolve, sep } from 'node:path'
import { homedir } from 'node:os'
import { randomUUID } from 'node:crypto'
import { promisify } from 'node:util'

/**
 * `fs.realpath` does not expand Windows 8.3 short names; the native variant
 * does. Every path that reaches a protection check goes through this one.
 */
const realpathNative = promisify(realpathCallback.native)

/** Cordis plugin identity used by Loader diagnostics. */
export const name = 'disk-cleaner'

/** Required services: the browser half needs the Host HTTP server. */
export const inject = ['webServer']

/** Route prefix owned by this plugin. */
const ROOT = '/disk-cleaner'

/** A scan is hard-stopped after this long; the panel can cancel sooner. */
const SCAN_LIMIT_MS = 120_000

/** Concurrent directory readers. Kept small so the Host stays responsive. */
const SCAN_CONCURRENCY = 4

/** Defaults and bounds for a scan. */
const DEFAULT_MIN_SIZE = 5 * 1024 * 1024
const DEFAULT_DEPTH = 6
const MAX_DEPTH = 8
const MIN_DEPTH = 1
const MAX_MIN_SIZE = 4 * 1024 * 1024 * 1024
const MAX_DIRS = 60_000
const MAX_FILES = 250_000
const TOP_FILES = 200
const TOP_FOLDERS = 10

/** A single readdir/lstat call must not wedge a scan forever. */
const FS_CALL_TIMEOUT_MS = 15_000

/** Finished scans stay readable for this long, then the sweeper drops them. */
const SCAN_TTL_MS = 15 * 60 * 1000
const MAX_SCANS = 3

/** A plan is the user's second-confirmation target; it cannot be replayed. */
const PLAN_TTL_MS = 2 * 60 * 1000
const MAX_SELECTION = 100

/** One execution runs in the background so a slow move is still observable. */
const EXECUTION_TTL_MS = 15 * 60 * 1000
const MAX_EXECUTIONS = 3
/** One filesystem write must settle within this long, or state becomes unknown. */
const EXEC_OP_TIMEOUT_MS = 60_000

/** Request body bounds. */
const PLAN_BODY_LIMIT = 128 * 1024
const EXECUTE_BODY_LIMIT = 16 * 1024

/** Directory names a walk never enters, at any depth. */
const SKIP_DIR_NAMES = new Set([
  '$recycle.bin',
  'system volume information',
  '$winreagent',
])

/** File names that are never offered for move/delete, wherever they appear. */
const PROTECTED_FILE_NAMES = new Set([
  'pagefile.sys',
  'hiberfil.sys',
  'swapfile.sys',
  'bootmgr',
  'bootnxt',
  'ntldr',
  'boot.ini',
  'bcd',
  'bootstat.dat',
  'ntuser.dat',
  'ntuser.ini',
  'ntuser.dat.log',
  'ntuser.dat.log1',
  'ntuser.dat.log2',
  'usrclass.dat',
  'usrclass.dat.log',
  'usrclass.dat.log1',
  'usrclass.dat.log2',
  'bootmgfw.efi',
  'bootx64.efi',
  'bootia32.efi',
  'bootsect.bak',
])

/** Registry transaction logs and hive sidecars are protected by pattern. */
function isProtectedFileName(name) {
  return PROTECTED_FILE_NAMES.has(name)
    || /^(ntuser|usrclass)\.dat/i.test(name)
    || /\.regtrans-ms$/i.test(name)
    || /\.tm\.blf$/i.test(name)
}

/** Windows path comparison is case-insensitive; other platforms are not. */
const CASE_INSENSITIVE = process.platform === 'win32'

/**
 * Lower-cased, resolved comparison key for a path.
 * @param {string} value - any path.
 * @returns {string} comparison key.
 */
function pathKey(value) {
  const absolute = resolve(value)
  return CASE_INSENSITIVE ? absolute.toLowerCase() : absolute
}

/**
 * Whether one comparison key is a protected directory key or a descendant of
 * it. A drive-root key already ends with a separator; appending another one
 * would turn `c:\` into `c:\\` and match no descendants.
 * @param {string} parent - protected directory key.
 * @param {string} child - candidate path key.
 * @returns {boolean} true when equal or below the protected directory.
 */
function isProtectedDirKey(parent, child) {
  const prefix = parent.endsWith(sep) ? parent : parent + sep
  return child === parent || child.startsWith(prefix)
}

/**
 * Raw protected directories from the Host environment.
 * @returns {string[]} absolute candidate paths.
 */
function protectedDirCandidates() {
  const values = [
    process.env.SystemRoot,
    process.env.windir,
    process.env.ProgramFiles,
    process.env['ProgramFiles(x86)'],
    process.env.ProgramData,
    process.env.DSH_HOME,
    process.env.DSH_PROFILE_DIR,
  ]
  // A profile launched without DSH_HOME still keeps its config in ~/.dsh.
  if (typeof process.env.DSH_HOME !== 'string' || process.env.DSH_HOME === '') {
    values.push(join(homedir(), '.dsh'))
  }
  return values
}

/**
 * Resolve every protected directory through the native resolver so a junction,
 * subst drive, or 8.3 alias cannot hide the real target from the prefix check.
 * Both the configured path and its target are kept; if resolution fails the
 * configured path is still protected.
 * @returns {Promise<void>} resolution when the list is ready.
 */
async function initializeProtectedDirs() {
  const seen = new Set()
  const keys = []
  for (const value of protectedDirCandidates()) {
    if (typeof value !== 'string' || value.trim() === '') continue
    const resolved = resolve(value)
    let real = resolved
    try {
      real = await realpathNative(resolved)
    } catch {
      // Keep the configured path; resolution can fail for a missing directory.
    }
    for (const candidate of [resolved, real]) {
      const key = pathKey(candidate)
      if (seen.has(key)) continue
      seen.add(key)
      keys.push(key)
    }
  }
  PROTECTED_DIRS = keys
}

/** Comparison keys for protected directories; filled once by apply(). */
let PROTECTED_DIRS = []

/** One operation error answered as JSON instead of a generic 500. */
class ApiError extends Error {
  /**
   * @param {number} status - HTTP status.
   * @param {string} code - stable machine code the client localizes.
   * @param {object} [extra] - extra fields such as `conflicts` or `paths`.
   */
  constructor(status, code, extra = {}) {
    super(code)
    this.status = status
    this.code = code
    this.extra = extra
  }
}

/**
 * Throw an API error.
 * @param {number} status - HTTP status.
 * @param {string} code - stable machine code.
 * @param {object} [extra] - extra response fields.
 * @returns {never} never returns.
 */
function fail(status, code, extra) {
  throw new ApiError(status, code, extra)
}

/**
 * Answer one request with JSON.
 * @param {object} res - Host response.
 * @param {number} status - HTTP status.
 * @param {unknown} body - serializable body.
 */
function json(res, status, body) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(body))
}

/**
 * Read and parse a bounded JSON request body.
 * @param {object} req - Host request.
 * @param {number} limit - maximum accepted bytes.
 * @returns {Promise<object>} parsed object (empty for an empty body).
 */
async function readJsonBody(req, limit = PLAN_BODY_LIMIT) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.length
    if (total > limit) fail(413, 'body-too-large')
    chunks.push(chunk)
  }
  if (chunks.length === 0) return {}
  let value
  try {
    value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    fail(400, 'bad-json')
  }
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

/**
 * Windows network namespace paths (`\\server\share`, `\\?\UNC\…`, and the
 * `\\?\` prefix) are refused. A local alias such as `\\localhost\C$\Windows`
 * would otherwise pass the string-based protection below.
 * @param {string} value - path from the panel.
 * @returns {boolean} true when the path is UNC or a device namespace path.
 */
function isUncPath(value) {
  return /^[\\/]{2}/.test(value)
}

/**
 * True when a path contains a directory the scanner never enters.
 * @param {string} key - resolved comparison key.
 * @returns {boolean} true for `$Recycle.Bin`, `System Volume Information`, etc.
 */
function hasSkippedSegment(key) {
  for (const segment of key.split(sep)) {
    if (SKIP_DIR_NAMES.has(segment.toLowerCase())) return true
  }
  return false
}

/**
 * Refuse a source file, or `null` when it is allowed.
 *
 * A file directly under a volume root, anything inside a system/DSH directory,
 * page/swap/boot/registry files, and the contents of skipped system folders are
 * all off limits.
 *
 * @param {string} target - absolute file path.
 * @returns {string | null} machine reason (`volume-root`, `protected-dir`,
 *   `protected-name`) or `null`.
 */
function protectedFileReason(target) {
  const key = pathKey(target)
  const volumeRoot = pathKey(parse(resolve(target)).root)
  if (hasSkippedSegment(key)) return 'protected-dir'
  for (const dir of PROTECTED_DIRS) {
    if (isProtectedDirKey(dir, key)) return 'protected-dir'
  }
  if (isProtectedFileName(basename(key))) return 'protected-name'
  const relativePath = key.slice(volumeRoot.length).replace(/^[\\/]+/, '')
  if (key === volumeRoot) return 'volume-root'
  if (relativePath !== '' && !relativePath.includes(sep)) return 'volume-root'
  return null
}

/**
 * Refuse a move destination directory, or `null` when it is allowed.
 *
 * Unlike a source file, a normal first-level directory such as `D:\Backup` is
 * a valid destination. Only a volume root itself, a protected directory, and a
 * skipped system folder are refused.
 *
 * @param {string} target - absolute directory path.
 * @returns {string | null} machine reason or `null`.
 */
function protectedDestinationReason(target) {
  const key = pathKey(target)
  const volumeRoot = pathKey(parse(resolve(target)).root)
  if (key === volumeRoot) return 'volume-root'
  if (hasSkippedSegment(key)) return 'protected-dir'
  for (const dir of PROTECTED_DIRS) {
    if (isProtectedDirKey(dir, key)) return 'protected-dir'
  }
  return null
}

/**
 * Resolve and validate a caller-provided directory with the native resolver,
 * which expands 8.3 short names and `subst` drives on Windows.
 * @param {unknown} value - absolute directory path.
 * @returns {Promise<string>} canonical directory path.
 */
async function canonicalDir(value) {
  if (typeof value !== 'string' || value.trim() === '') fail(400, 'bad-path')
  const input = value.trim()
  if (isUncPath(input)) fail(400, 'unc-path')
  if (!isAbsolute(input)) fail(400, 'relative-path')
  let real
  try {
    real = await withTimeoutReject(realpathNative(input), FS_CALL_TIMEOUT_MS)
  } catch (error) {
    if (error?.code === 'ENOENT') fail(404, 'not-found')
    if (error?.code === 'ETIMEDOUT') fail(400, 'not-readable')
    fail(400, 'not-readable')
  }
  // A junction or mapped path can resolve into a network namespace; refuse it
  // before any protection check sees a local-looking string.
  if (isUncPath(real)) fail(400, 'unc-path')
  let stats
  try {
    stats = await withTimeoutReject(fsp.stat(real), FS_CALL_TIMEOUT_MS)
  } catch (error) {
    if (error?.code === 'ETIMEDOUT') fail(400, 'not-readable')
    fail(404, 'not-found')
  }
  if (!stats.isDirectory()) fail(400, 'not-a-directory')
  return real
}

/** Marker for a probe that exceeded its deadline (a wedged network drive). */
const TIMED_OUT = Symbol('timed-out')

/** Drive letters whose probe timed out once; not probed again this session. */
const slowDriveLetters = new Set()

/** Short cache so a page mount does not re-probe every volume. */
let volumeCache = { at: 0, value: null }

/** Shell folders change rarely; avoid re-probing OneDrive on every mount. */
let suggestionCache = { at: 0, value: null }

/**
 * Bound one promise without cancelling the underlying operation.
 * @param {Promise<unknown>} promise - operation to bound.
 * @param {number} ms - deadline in milliseconds.
 * @param {unknown} fallback - value used on timeout.
 * @returns {Promise<unknown>} settled value or fallback.
 */
function withTimeout(promise, ms, fallback) {
  return new Promise(resolve => {
    let settled = false
    let timer
    const finish = value => {
      if (settled) return
      settled = true
      if (timer !== undefined) clearTimeout(timer)
      resolve(value)
    }
    timer = setTimeout(() => finish(fallback), ms)
    promise.then(value => finish(value)).catch(() => finish(null))
  })
}

/**
 * Like `withTimeout`, but rejects with the original error, or an `ETIMEDOUT`
 * error when the deadline wins. Used where the caller must tell "missing" from
 * "wedge".
 * @param {Promise<unknown>} promise - operation to bound.
 * @param {number} ms - deadline in milliseconds.
 * @returns {Promise<unknown>} the operation's value or a rejection.
 */
function withTimeoutReject(promise, ms) {
  return new Promise((resolve, reject) => {
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      const error = new Error('timeout')
      error.code = 'ETIMEDOUT'
      reject(error)
    }, ms)
    promise.then(value => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(value)
    }, error => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(error)
    })
  })
}

/**
 * Total and free bytes of a mounted volume.
 * @param {object} stats - `fs.statfs` result.
 * @returns {{ total: number, free: number }} bytes.
 */
function volumeBytes(stats) {
  const blockSize = Number(stats.bsize)
  const total = Number(stats.blocks) * blockSize
  const free = Number(stats.bavail) * blockSize
  return {
    total: Number.isFinite(total) ? total : 0,
    free: Number.isFinite(free) ? free : 0,
  }
}

/**
 * Enumerate mounted volumes. Windows gets one entry per usable drive letter;
 * other platforms get `/`.
 * @returns {Promise<Array<{name: string, path: string, totalBytes: number, freeBytes: number}>>} volumes.
 */
async function listVolumes() {
  if (volumeCache.value !== null && Date.now() - volumeCache.at < 15_000) return volumeCache.value
  if (process.platform !== 'win32') {
    try {
      const stats = await fsp.statfs('/')
      const { total, free } = volumeBytes(stats)
      const value = [{ name: '/', path: '/', totalBytes: total, freeBytes: free }]
      volumeCache = { at: Date.now(), value }
      return value
    } catch {
      return []
    }
  }
  // A: and B: are skipped (floppy hardware); every other letter is probed in
  // parallel with a deadline. A disconnected network drive can otherwise wedge
  // `statfs` for tens of seconds, and probing them one by one blocked the whole
  // response. A letter that times out is remembered and skipped next time.
  const letters = [...'CDEFGHIJKLMNOPQRSTUVWXYZ'].filter(letter => !slowDriveLetters.has(letter))
  const probes = await Promise.all(letters.map(async letter => {
    const path = `${letter}:\\`
    const stats = await withTimeout(fsp.statfs(path), 800, TIMED_OUT)
    if (stats === TIMED_OUT) {
      slowDriveLetters.add(letter)
      return null
    }
    if (stats === null) return null
    const { total, free } = volumeBytes(stats)
    if (total <= 0) return null
    return { name: `${letter}:`, path, totalBytes: total, freeBytes: free }
  }))
  const drives = probes.filter(entry => entry !== null)
  const systemDrive = pathKey(process.env.SystemDrive ? `${process.env.SystemDrive}\\` : 'C:\\')
  drives.sort((left, right) => {
    const leftSystem = pathKey(left.path) === systemDrive
    const rightSystem = pathKey(right.path) === systemDrive
    if (leftSystem !== rightSystem) return leftSystem ? -1 : 1
    return left.name.localeCompare(right.name)
  })
  volumeCache = { at: Date.now(), value: drives }
  return drives
}

/**
 * Windows shell folders in the order the Explorer "This PC" list shows them.
 * A redirected profile may store a folder under OneDrive with a localized
 * name, so both names are probed.
 */
const SHELL_FOLDERS = [
  { id: 'desktop', names: ['Desktop', '桌面'] },
  { id: 'downloads', names: ['Downloads', '下载'] },
  { id: 'documents', names: ['Documents', '文档'] },
  { id: 'pictures', names: ['Pictures', '图片'] },
  { id: 'music', names: ['Music', '音乐'] },
  { id: 'videos', names: ['Videos', '视频'] },
]

/** Per-candidate deadline: a disconnected OneDrive path must not stall /roots. */
const SUGGESTION_PROBE_TIMEOUT_MS = 1500

/**
 * Candidate roots for a shell folder, OneDrive first because Windows may have
 * redirected Documents/Pictures/Desktop there.
 * @returns {string[]} unique absolute roots.
 */
function shellFolderRoots() {
  const values = [
    process.env.OneDrive,
    process.env.OneDriveConsumer,
    process.env.OneDriveCommercial,
    join(homedir(), 'OneDrive'),
    homedir(),
  ]
  const seen = new Set()
  const roots = []
  for (const value of values) {
    if (typeof value !== 'string' || value.trim() === '') continue
    const key = pathKey(value)
    if (seen.has(key)) continue
    seen.add(key)
    roots.push(value)
  }
  return roots
}

/**
 * The six Windows user folders, resolved to their real paths when they exist.
 * Only existing folders are returned; they are suggestions, not an
 * authorization of any kind.
 * @returns {Promise<Array<{id: string, path: string}>>} suggestions.
 */
async function listSuggestions() {
  if (suggestionCache.value !== null && Date.now() - suggestionCache.at < 60_000) {
    return suggestionCache.value
  }
  const roots = shellFolderRoots()
  const probes = []
  for (const folder of SHELL_FOLDERS) {
    for (let rootIndex = 0; rootIndex < roots.length; rootIndex += 1) {
      for (let nameIndex = 0; nameIndex < folder.names.length; nameIndex += 1) {
        const candidate = join(roots[rootIndex], folder.names[nameIndex])
        probes.push((async () => {
          try {
            const real = await withTimeoutReject(fsp.realpath(candidate), SUGGESTION_PROBE_TIMEOUT_MS)
            const stats = await withTimeoutReject(fsp.stat(real), SUGGESTION_PROBE_TIMEOUT_MS)
            if (!stats.isDirectory()) return null
            return { id: folder.id, path: real, rootIndex, nameIndex }
          } catch {
            return null
          }
        })())
      }
    }
  }
  const found = (await Promise.all(probes)).filter(entry => entry !== null)
  found.sort((left, right) => left.rootIndex - right.rootIndex || left.nameIndex - right.nameIndex)
  const result = []
  const used = new Set()
  for (const folder of SHELL_FOLDERS) {
    const candidate = found.find(entry => entry.id === folder.id && !used.has(pathKey(entry.path)))
    if (candidate === undefined) continue
    used.add(pathKey(candidate.path))
    result.push({ id: candidate.id, path: candidate.path })
  }
  suggestionCache = { at: Date.now(), value: result }
  return result
}

/** scan id -> scan record. */
const scans = new Map()

/** plan id -> plan record. */
const plans = new Map()

/** execution id -> background execution record. */
const executions = new Map()

/** Only one file-mutating execution may run at a time. */
let activeExecution = null

/** Only one scan may run; a second start answers with the running id. */
let activeScanId = null

/**
 * Drop the oldest finished scans when the retained set grows past its bound.
 */
function trimScans() {
  if (scans.size <= MAX_SCANS) return
  const finished = [...scans.values()]
    .filter(scan => scan.status !== 'running')
    .sort((left, right) => (left.endedAt ?? 0) - (right.endedAt ?? 0))
  for (const scan of finished) {
    if (scans.size <= MAX_SCANS) break
    scans.delete(scan.id)
  }
}

/**
 * Public view of a scan record.
 * @param {object} scan - stored scan record.
 * @returns {object} JSON-safe status/result.
 */
function scanView(scan) {
  return {
    scanId: scan.id,
    status: scan.status,
    root: scan.root,
    minSize: scan.minSize,
    depth: scan.depth,
    progress: {
      dirs: scan.progress.dirs,
      files: scan.progress.files,
      bytes: scan.progress.bytes,
    },
    startedAt: scan.startedAt,
    endedAt: scan.endedAt,
    ...(scan.status === 'done' ? { result: scan.result } : {}),
    ...(scan.error === undefined ? {} : { error: scan.error }),
  }
}

/**
 * Publish a partial scan's final data.
 * @param {object} scan - stored scan record.
 * @param {object} data - collected counters and candidates.
 */
function finalizeScan(scan, data) {
  const sorted = data.candidates.sort((left, right) => right.size - left.size)
  const files = sorted.slice(0, TOP_FILES).map((file, index) => ({
    id: `f${index}`,
    name: file.name,
    path: file.path,
    size: file.size,
    mtimeMs: file.mtimeMs,
  }))
  const folders = [...data.folderTotals.entries()]
    .map(([name, bytes]) => ({ name, bytes }))
    .sort((left, right) => right.bytes - left.bytes)
    .slice(0, TOP_FOLDERS)
  scan.byId = new Map(files.map(file => [file.id, file]))
  scan.result = {
    root: scan.root,
    files,
    folders,
    summary: {
      filesScanned: data.files,
      bytesScanned: data.bytes,
      dirsScanned: data.dirs,
      skipped: data.skipped,
      errors: data.errors,
      truncated: data.truncated,
      filesMatched: data.matched,
      durationMs: Date.now() - scan.startedAt,
      minSize: scan.minSize,
      depth: scan.depth,
    },
  }
  scan.progress.dirs = data.dirs
  scan.progress.files = data.files
  scan.progress.bytes = data.bytes
  scan.status = scan.cancel === true ? 'cancelled' : 'done'
  scan.endedAt = Date.now()
  if (activeScanId === scan.id) activeScanId = null
  trimScans()
}

/**
 * Walk one folder with bounded concurrency and publish the outcome.
 * @param {object} scan - stored scan record.
 * @returns {Promise<void>} resolves when the scan record is final.
 */
async function runScan(scan) {
  const deadline = Date.now() + SCAN_LIMIT_MS
  const pending = [{ dir: scan.root, depth: 0, top: null }]
  const candidates = []
  const folderTotals = new Map()
  let inflight = 0
  let finished = false
  let stopping = false
  let dirs = 0
  let files = 0
  let bytes = 0
  let matched = 0
  let skipped = 0
  let errors = 0
  let truncated = false
  /** A failure that must surface as a failed scan instead of an empty result. */
  let fatal = null

  /** Publish counters at a cadence the panel's poll can observe. */
  const publish = () => {
    scan.progress.dirs = dirs
    scan.progress.files = files
    scan.progress.bytes = bytes
  }

  /**
   * Read one directory and enqueue its subdirectories.
   * @param {{dir: string, depth: number, top: string | null}} item - queued directory.
   * @returns {Promise<void>} resolves after the directory is processed.
   */
  const processDir = async (item) => {
    if (stopping || scan.cancel) return
    dirs += 1
    publish()
    // A hung SMB/offline volume would otherwise keep this scan "running"
    // forever and block every later scan, including its own cancel.
    const entries = await withTimeout(
      fsp.readdir(item.dir, { withFileTypes: true }),
      FS_CALL_TIMEOUT_MS,
      TIMED_OUT,
    )
    if (entries === TIMED_OUT) {
      errors += 1
      if (item.depth === 0) {
        fatal = 'root-unreadable'
        stopping = true
        pending.length = 0
      }
      return
    }
    if (entries === null) {
      errors += 1
      if (item.depth === 0) {
        fatal = 'root-unreadable'
        stopping = true
        pending.length = 0
      }
      return
    }
    for (const entry of entries) {
      if (stopping || scan.cancel) return
      if (Date.now() > deadline) {
        truncated = true
        stopping = true
        pending.length = 0
        return
      }
      if (entry.isSymbolicLink()) {
        skipped += 1
        continue
      }
      if (entry.isDirectory()) {
        const child = join(item.dir, entry.name)
        if (SKIP_DIR_NAMES.has(entry.name.toLowerCase()) || PROTECTED_DIRS.includes(pathKey(child))) {
          skipped += 1
          continue
        }
        if (item.depth + 1 > scan.depth) {
          skipped += 1
          continue
        }
        pending.push({
          dir: child,
          depth: item.depth + 1,
          top: item.top ?? entry.name,
        })
        continue
      }
      if (!entry.isFile()) {
        skipped += 1
        continue
      }
      const full = join(item.dir, entry.name)
      const stats = await withTimeout(fsp.lstat(full), FS_CALL_TIMEOUT_MS, TIMED_OUT)
      if (stats === TIMED_OUT) {
        errors += 1
        continue
      }
      if (stats === null) {
        errors += 1
        continue
      }
      // A reparse point can arrive as a file Dirent on some Windows versions;
      // lstat is the authority, and it is never followed.
      if (!stats.isFile() || stats.isSymbolicLink()) {
        skipped += 1
        continue
      }
      if (files >= MAX_FILES) {
        truncated = true
        stopping = true
        pending.length = 0
        return
      }
      files += 1
      bytes += stats.size
      if (item.top !== null) {
        folderTotals.set(item.top, (folderTotals.get(item.top) ?? 0) + stats.size)
      }
      if (stats.size >= scan.minSize) {
        matched += 1
        const candidate = { name: entry.name, path: full, size: stats.size, mtimeMs: stats.mtimeMs }
        if (candidates.length < TOP_FILES) {
          candidates.push(candidate)
        } else if (candidate.size > candidates[candidates.length - 1].size) {
          candidates[candidates.length - 1] = candidate
        } else {
          continue
        }
        candidates.sort((left, right) => right.size - left.size)
      }
      if (files % 256 === 0) publish()
    }
  }

  await new Promise(resolveDone => {
    /** Start queued work, stop when cancelled or bounded, then settle once. */
    const pump = () => {
      if (finished) return
      if (!stopping && (scan.cancel || Date.now() > deadline || dirs >= MAX_DIRS)) {
        stopping = true
        if (!scan.cancel) truncated = true
        pending.length = 0
      }
      if (!stopping) {
        while (inflight < SCAN_CONCURRENCY && pending.length > 0) {
          const item = pending.shift()
          inflight += 1
          processDir(item)
            .catch(() => { errors += 1 })
            .finally(() => {
              inflight -= 1
              pump()
            })
        }
      }
      if (inflight === 0 && (stopping || pending.length === 0)) {
        finished = true
        if (fatal !== null) {
          scan.status = 'failed'
          scan.error = fatal
          scan.endedAt = Date.now()
          if (activeScanId === scan.id) activeScanId = null
          resolveDone()
          return
        }
        try {
          finalizeScan(scan, { candidates, folderTotals, dirs, files, bytes, matched, skipped, errors, truncated })
        } catch {
          scan.status = 'failed'
          scan.error = 'scan-failed'
          scan.endedAt = Date.now()
          if (activeScanId === scan.id) activeScanId = null
        }
        resolveDone()
      }
    }
    pump()
  })
}

/**
 * Start one scan, or answer with the scan already running.
 * @param {string} root - canonical directory.
 * @param {number} minSize - minimum file size in bytes.
 * @param {number} depth - maximum directory depth.
 * @returns {object} stored scan record.
 */
function startScan(root, minSize, depth) {
  if (activeScanId !== null) {
    const running = scans.get(activeScanId)
    if (running !== undefined && running.status === 'running') fail(409, 'scan-busy', { scanId: running.id })
    activeScanId = null
  }
  const scan = {
    id: randomUUID(),
    root,
    minSize,
    depth,
    status: 'running',
    cancel: false,
    startedAt: Date.now(),
    endedAt: undefined,
    error: undefined,
    progress: { dirs: 0, files: 0, bytes: 0 },
    result: undefined,
    byId: undefined,
  }
  scans.set(scan.id, scan)
  activeScanId = scan.id
  trimScans()
  void runScan(scan).catch(() => {
    scan.status = 'failed'
    scan.error = 'scan-failed'
    scan.endedAt = Date.now()
    if (activeScanId === scan.id) activeScanId = null
  })
  return scan
}

/**
 * Copy a file to a destination that must not exist, verify the byte count,
 * preserve timestamps, then unlink the source. Used only when `rename` reports
 * that the destination is on another volume.
 * @param {string} source - verified regular file.
 * @param {string} target - destination that does not exist.
 * @param {import('node:fs').Stats} expected - source stats captured before the move.
 * @returns {Promise<void>} resolves after the source is gone.
 */
async function crossVolumeMove(source, target, expected) {
  await withTimeoutReject(fsp.copyFile(source, target, constants.COPYFILE_EXCL), EXEC_OP_TIMEOUT_MS)
  try {
    const copied = await withTimeoutReject(fsp.lstat(target), EXEC_OP_TIMEOUT_MS)
    const sourceAfter = await withTimeoutReject(fsp.lstat(source), EXEC_OP_TIMEOUT_MS)
    if (!copied.isFile() || copied.size !== expected.size
      || !sourceAfter.isFile() || sourceAfter.size !== expected.size
      || Math.abs(sourceAfter.mtimeMs - expected.mtimeMs) > 1) {
      const error = new Error('copy-verify-failed')
      error.code = 'copy-verify-failed'
      throw error
    }
    await withTimeoutReject(fsp.utimes(target, expected.atime, expected.mtime), EXEC_OP_TIMEOUT_MS)
  } catch (error) {
    try {
      await withTimeoutReject(fsp.unlink(target), EXEC_OP_TIMEOUT_MS)
    } catch {
      // The partial copy is already gone or was never created.
    }
    throw error
  }
  try {
    await withTimeoutReject(fsp.unlink(source), EXEC_OP_TIMEOUT_MS)
  } catch (error) {
    // The verified target is kept: the source may already be gone, or the
    // removal timed out, so deleting the target could lose the only copy.
    if (error?.code === 'ENOENT') return
    throw error
  }
}

/**
 * Map a filesystem error to a stable reason the client can localize.
 * @param {NodeJS.ErrnoException} error - thrown by fs.
 * @returns {string} reason code.
 */
function fsReason(error) {
  if (error?.code === 'ENOENT') return 'missing'
  if (error?.code === 'EACCES' || error?.code === 'EPERM') return 'permission-denied'
  if (error?.code === 'EBUSY') return 'busy'
  if (error?.code === 'EEXIST' || error?.code === 'ENOTEMPTY') return 'target-exists'
  if (error?.code === 'EXDEV') return 'cross-volume'
  return 'failed'
}

/**
 * Build the executable plan for the current selection.
 * @param {object} scan - completed scan record.
 * @param {object} body - request body.
 * @returns {Promise<object>} plan summary for the confirmation step.
 */
async function buildPlan(scan, body) {
  const ids = Array.isArray(body.ids) ? body.ids : []
  if (ids.length === 0 || ids.length > MAX_SELECTION) fail(400, 'selection-invalid')
  const unique = new Set(ids.map(value => String(value)))
  if (unique.size !== ids.length) fail(400, 'selection-invalid')
  if (scan.byId === undefined) fail(409, 'scan-not-ready')

  const selected = []
  for (const id of unique) {
    const file = scan.byId.get(id)
    if (file === undefined) fail(400, 'selection-invalid')
    selected.push(file)
  }

  const action = body.action
  if (action !== 'delete' && action !== 'move') fail(400, 'action-invalid')

  let destination = null
  if (action === 'move') {
    destination = await canonicalDir(body.destination)
    const reason = protectedDestinationReason(destination)
    if (reason !== null) fail(409, 'destination-protected', { reason })
    const targets = new Set()
    const conflicts = []
    for (const file of selected) {
      const target = join(destination, file.name)
      const key = pathKey(target)
      if (targets.has(key)) {
        conflicts.push(file.name)
        continue
      }
      targets.add(key)
      try {
        await withTimeoutReject(fsp.lstat(target), FS_CALL_TIMEOUT_MS)
        conflicts.push(file.name)
      } catch (error) {
        if (error?.code !== 'ENOENT') conflicts.push(file.name)
      }
    }
    if (conflicts.length > 0) fail(409, 'destination-conflict', { conflicts: conflicts.slice(0, 20) })
  }

  const blocked = []
  const changed = []
  const verified = []
  for (const file of selected) {
    // Resolve the parent again: a directory swapped for a junction after the
    // scan must not redirect the operation into a protected location.
    let realParent
    try {
      realParent = await canonicalDir(dirname(file.path))
    } catch {
      changed.push(file.path)
      continue
    }
    const realPath = join(realParent, basename(file.path))
    if (protectedFileReason(realPath) !== null) {
      blocked.push(realPath)
      continue
    }
    let stats
    try {
      stats = await withTimeoutReject(fsp.lstat(realPath), FS_CALL_TIMEOUT_MS)
    } catch {
      changed.push(file.path)
      continue
    }
    if (
      !stats.isFile()
      || stats.isSymbolicLink()
      || stats.size !== file.size
      || Math.abs(stats.mtimeMs - file.mtimeMs) > 1
    ) {
      changed.push(file.path)
      continue
    }
    verified.push({
      name: basename(realPath),
      path: realPath,
      size: stats.size,
      mtimeMs: stats.mtimeMs,
    })
  }
  if (blocked.length > 0) fail(409, 'protected', { paths: blocked.slice(0, 20) })
  if (changed.length > 0) fail(409, 'file-changed', { paths: changed.slice(0, 20) })

  const plan = {
    id: randomUUID(),
    action,
    files: verified,
    destination,
    totalBytes: verified.reduce((total, file) => total + file.size, 0),
    createdAt: Date.now(),
    expiresAt: Date.now() + PLAN_TTL_MS,
    used: false,
  }
  plans.set(plan.id, plan)
  return {
    planId: plan.id,
    action: plan.action,
    files: verified.map(file => ({ name: file.name, path: file.path, size: file.size })),
    totalBytes: plan.totalBytes,
    destination: plan.destination,
    expiresAt: plan.expiresAt,
  }
}

/** Link failures that mean "copy instead" rather than "the operation failed". */
const LINK_FALLBACK = new Set(['EXDEV', 'EPERM', 'EACCES', 'ENOSYS', 'EOPNOTSUPP', 'ENOTSUP', 'EMLINK'])

/**
 * Move one file without ever overwriting the destination.
 *
 * `fs.rename` replaces an existing target on Windows, so a re-check followed by
 * rename still has a race. A hard link is atomic and refuses an existing
 * target; after it succeeds, the source name is removed. Filesystems without
 * hard links (network shares, some removable media) fall back to an exclusive
 * copy plus verification.
 *
 * @param {string} source - verified regular file.
 * @param {string} target - destination that must not exist.
 * @param {import('node:fs').Stats} expected - source stats.
 * @returns {Promise<void>} resolves after the source name is gone.
 */
async function moveFile(source, target, expected) {
  try {
    await withTimeoutReject(fsp.link(source, target), EXEC_OP_TIMEOUT_MS)
  } catch (error) {
    if (error?.code === 'EEXIST') throw error
    if (!LINK_FALLBACK.has(error?.code)) throw error
    await crossVolumeMove(source, target, expected)
    return
  }
  try {
    await withTimeoutReject(fsp.unlink(source), EXEC_OP_TIMEOUT_MS)
  } catch (error) {
    if (error?.code === 'ENOENT') return
    // After this unlink has settled with an ordinary error, remove the second
    // name only if lstat proves the source is still there. A timed-out unlink
    // is different: the underlying operation cannot be cancelled and may finish
    // after the probe, so deleting the target could leave neither name.
    let sourceStillExists = false
    if (error?.code !== 'ETIMEDOUT') {
      try {
        await withTimeoutReject(fsp.lstat(source), FS_CALL_TIMEOUT_MS)
        sourceStillExists = true
      } catch (probe) {
        // ENOENT and an inconclusive timeout/error both leave the target in place.
      }
    }
    if (sourceStillExists) {
      try {
        await withTimeoutReject(fsp.unlink(target), EXEC_OP_TIMEOUT_MS)
      } catch {
        // Both names remain; the result reports the failure either way.
      }
    }
    throw error
  }
}

/** Drop the oldest finished executions beyond the retained bound. */
function trimExecutions() {
  if (executions.size <= MAX_EXECUTIONS) return
  const finished = [...executions.values()]
    .filter(execution => execution.status !== 'running')
    .sort((left, right) => (left.endedAt ?? 0) - (right.endedAt ?? 0))
  for (const execution of finished) {
    if (executions.size <= MAX_EXECUTIONS) break
    executions.delete(execution.id)
  }
}

/**
 * Create a background execution record for an approved plan.
 * @param {object} plan - stored plan record.
 * @returns {object} execution record.
 */
function createExecution(plan) {
  const execution = {
    id: randomUUID(),
    planId: plan.id,
    action: plan.action,
    destination: plan.destination,
    total: plan.files.length,
    processed: 0,
    succeeded: 0,
    failed: 0,
    freedBytes: 0,
    movedBytes: 0,
    results: [],
    status: 'running',
    error: undefined,
    cancel: false,
    startedAt: Date.now(),
    endedAt: undefined,
  }
  executions.set(execution.id, execution)
  trimExecutions()
  return execution
}

/**
 * Public view of an execution record. Per-file results are withheld while the
 * operation is running so the poll stays small.
 * @param {object} execution - stored execution record.
 * @returns {object} JSON-safe view.
 */
function executionView(execution) {
  return {
    executionId: execution.id,
    status: execution.status,
    action: execution.action,
    destination: execution.destination,
    total: execution.total,
    processed: execution.processed,
    succeeded: execution.succeeded,
    failed: execution.failed,
    freedBytes: execution.freedBytes,
    movedBytes: execution.movedBytes,
    startedAt: execution.startedAt,
    endedAt: execution.endedAt,
    ...(execution.error === undefined ? {} : { error: execution.error }),
    ...(execution.status === 'running' ? {} : { results: execution.results }),
  }
}

/**
 * Execute one approved plan. Per-file failures are recorded, not thrown, so a
 * single protected/locked file does not hide the rest of the outcome.
 * @param {object} plan - stored plan record.
 * @param {object} execution - progress record the panel polls.
 * @returns {Promise<void>} resolves when the record is final.
 */
async function executePlan(plan, execution) {
  // Consume the plan before the first await: two concurrent requests carrying
  // the same planId must not both run it.
  plan.used = true

  // Re-resolve the destination right before writing. A directory replaced by a
  // junction/short-name alias after planning must not redirect the move into a
  // protected location.
  let destination = plan.destination
  if (plan.action === 'move') {
    if (destination === null) {
      execution.status = 'failed'
      execution.error = 'destination-required'
      execution.endedAt = Date.now()
      plans.delete(plan.id)
      return
    }
    let real
    try {
      real = await canonicalDir(destination)
    } catch (error) {
      execution.status = 'failed'
      execution.error = error?.code === 'ETIMEDOUT' ? 'destination-changed' : (error?.code ?? 'destination-changed')
      execution.endedAt = Date.now()
      plans.delete(plan.id)
      return
    }
    if (pathKey(real) !== pathKey(destination) || protectedDestinationReason(real) !== null) {
      execution.status = 'failed'
      execution.error = 'destination-changed'
      execution.endedAt = Date.now()
      plans.delete(plan.id)
      return
    }
    destination = real
    execution.destination = real
  }

  /**
   * Record one file's outcome and advance the progress counters.
   * @param {string} path - source path.
   * @param {boolean} ok - whether the file was processed.
   * @param {string} [reason] - machine reason when it was not.
   */
  const record = (path, ok, reason) => {
    execution.results.push(reason === undefined ? { path, ok } : { path, ok, error: reason })
    execution.processed += 1
    if (ok) execution.succeeded += 1
    else execution.failed += 1
  }

  for (const file of plan.files) {
    if (execution.cancel) {
      execution.status = 'failed'
      execution.error = 'cancelled'
      execution.endedAt = Date.now()
      plans.delete(plan.id)
      return
    }
    // Re-resolve the parent and require the same real path the plan verified.
    let realParent
    try {
      realParent = await canonicalDir(dirname(file.path))
    } catch (error) {
      const reason = error?.code === 'ETIMEDOUT'
        ? 'busy'
        : error?.code === 'not-found'
          ? 'missing'
          : error?.code === 'unc-path'
            ? 'protected'
            : error?.code === 'not-readable'
              ? 'permission-denied'
              : fsReason(error)
      record(file.path, false, reason)
      continue
    }
    const realPath = join(realParent, basename(file.path))
    if (pathKey(realPath) !== pathKey(file.path)) {
      record(file.path, false, 'changed')
      continue
    }
    if (protectedFileReason(realPath) !== null) {
      record(file.path, false, 'protected')
      continue
    }
    let stats
    try {
      stats = await withTimeoutReject(fsp.lstat(realPath), FS_CALL_TIMEOUT_MS)
    } catch (error) {
      record(file.path, false, fsReason(error))
      continue
    }
    if (
      !stats.isFile()
      || stats.isSymbolicLink()
      || stats.size !== file.size
      || Math.abs(stats.mtimeMs - file.mtimeMs) > 1
    ) {
      record(file.path, false, 'changed')
      continue
    }
    try {
      if (plan.action === 'delete') {
        await withTimeoutReject(fsp.unlink(realPath), EXEC_OP_TIMEOUT_MS)
        execution.freedBytes += stats.nlink > 1 ? 0 : stats.size
      } else {
        let currentDestination
        try {
          currentDestination = await canonicalDir(destination)
        } catch {
          record(file.path, false, 'destination-changed')
          continue
        }
        if (pathKey(currentDestination) !== pathKey(plan.destination)
          || protectedDestinationReason(currentDestination) !== null) {
          record(file.path, false, 'destination-changed')
          continue
        }
        const target = join(currentDestination, basename(realPath))
        try {
          await withTimeoutReject(fsp.lstat(target), FS_CALL_TIMEOUT_MS)
          record(file.path, false, 'target-exists')
          continue
        } catch (error) {
          if (error?.code !== 'ENOENT') {
            record(file.path, false, error?.code === 'ETIMEDOUT' ? 'busy' : fsReason(error))
            continue
          }
        }
        await moveFile(realPath, target, stats)
        execution.movedBytes += stats.size
      }
      record(file.path, true)
    } catch (error) {
      if (error?.code === 'ETIMEDOUT') {
        record(file.path, false, 'state-unknown')
        execution.status = 'failed'
        execution.error = 'state-unknown'
        execution.endedAt = Date.now()
        plans.delete(plan.id)
        return
      }
      record(file.path, false, fsReason(error))
    }
  }

  execution.status = 'done'
  execution.endedAt = Date.now()
  plans.delete(plan.id)
}

/**
 * Start one execution and record an unexpected top-level failure.
 * @param {object} plan - stored plan record.
 * @param {object} execution - progress record.
 * @returns {Promise<void>} resolves when the execution settles.
 */
async function runExecution(plan, execution) {
  try {
    await executePlan(plan, execution)
  } catch {
    execution.status = 'failed'
    execution.error = 'execution-failed'
    execution.endedAt = Date.now()
    plans.delete(plan.id)
  } finally {
    if (activeExecution === execution) activeExecution = null
  }
}

/**
 * One listing for the panel's inline folder picker.
 * @param {string} value - absolute directory.
 * @returns {Promise<object>} path, parent, and child directories.
 */
async function listDirectory(value) {
  const dir = await canonicalDir(value)
  const volumeRoot = parse(dir).root
  const parent = pathKey(dir) === pathKey(volumeRoot) ? null : resolve(dir, '..')
  let entries = []
  try {
    entries = await withTimeoutReject(fsp.readdir(dir, { withFileTypes: true }), FS_CALL_TIMEOUT_MS)
  } catch (error) {
    if (error?.code === 'ETIMEDOUT') fail(400, 'not-readable')
    fail(400, error?.code === 'EACCES' || error?.code === 'EPERM' ? 'not-readable' : 'list-failed')
  }
  const dirs = []
  const deadline = Date.now() + 15_000
  for (const entry of entries.slice(0, 5000)) {
    if (dirs.length >= 500 || Date.now() > deadline) break
    if (entry.isFile() || entry.isSymbolicLink()) continue
    const full = join(dir, entry.name)
    let stats
    try {
      stats = await withTimeoutReject(fsp.lstat(full), FS_CALL_TIMEOUT_MS)
    } catch {
      continue
    }
    if (!stats.isDirectory() || stats.isSymbolicLink()) continue
    dirs.push({ name: entry.name, path: full })
  }
  dirs.sort((left, right) => left.name.localeCompare(right.name, undefined, { numeric: true }))
  return { path: dir, parent, dirs }
}

/**
 * Register the plugin's HTTP surface.
 * @param {object} ctx - Host plugin context.
 */
export async function apply(ctx) {
  await initializeProtectedDirs()
  // Timers and in-memory authority are plugin-owned: unloading the row or the
  // profile removes them, so a disabled plugin cannot be driven at all.
  ctx.effect(() => {
    const timer = setInterval(() => {
      const now = Date.now()
      for (const [id, scan] of scans) {
        if (scan.status === 'running') continue
        if (now - (scan.endedAt ?? now) > SCAN_TTL_MS) scans.delete(id)
      }
      for (const [id, plan] of plans) {
        if (plan.used) {
          // Keep the used plan while its background execution is running so a
          // lost /execute response can still be retried with the same plan id.
          const execution = typeof plan.executionId === 'string'
            ? executions.get(plan.executionId)
            : undefined
          if (execution === undefined || execution.status !== 'running') plans.delete(id)
          continue
        }
        if (now > plan.expiresAt) plans.delete(id)
      }
      for (const [id, execution] of executions) {
        if (execution.status === 'running') continue
        if (now - (execution.endedAt ?? now) > EXECUTION_TTL_MS) executions.delete(id)
      }
    }, 60_000)
    return () => { clearInterval(timer) }
  }, 'disk-cleaner: sweep')

  ctx.effect(() => () => {
    // Stop any walk that is still running before dropping its record.
    for (const scan of scans.values()) scan.cancel = true
    for (const execution of executions.values()) execution.cancel = true
    scans.clear()
    plans.clear()
    executions.clear()
    activeScanId = null
    activeExecution = null
    volumeCache = { at: 0, value: null }
    suggestionCache = { at: 0, value: null }
    slowDriveLetters.clear()
  }, 'disk-cleaner: in-memory authority')

  ctx.inject(['webServer'], scope => {
    scope.effect(() => scope.webServer.register({
      kind: 'prefix',
      path: ROOT,
      handler: async (req, res) => {
        const url = new URL(String(req.url ?? '/'), 'http://localhost')
        const route = url.pathname.slice(ROOT.length) || '/'
        try {
          if (req.method === 'GET' && route === '/health') {
            json(res, 200, {
              ok: true,
              platform: process.platform,
              scanLimitMs: SCAN_LIMIT_MS,
              planTtlMs: PLAN_TTL_MS,
              maxSelection: MAX_SELECTION,
            })
            return
          }

          if (req.method === 'GET' && route === '/roots') {
            json(res, 200, {
              platform: process.platform,
              drives: await listVolumes(),
              suggestions: await listSuggestions(),
            })
            return
          }

          if (req.method === 'POST' && route === '/list') {
            const body = await readJsonBody(req, EXECUTE_BODY_LIMIT)
            json(res, 200, await listDirectory(body.path))
            return
          }

          if (req.method === 'POST' && route === '/scan') {
            const body = await readJsonBody(req, EXECUTE_BODY_LIMIT)
            const root = await canonicalDir(body.path)
            if (hasSkippedSegment(pathKey(root))) fail(409, 'protected-root')
            // Scanning is read-only: a drive root (C:\, D:\, E:\) must be scannable.
            // Do not reuse protectedDestinationReason here — it rejects every
            // volume root and would make the whole drive-scan entry unusable.
            // Protected files are refused later, when a plan or execution
            // actually touches them.
            const requestedMin = typeof body.minSize === 'number' && Number.isFinite(body.minSize)
              ? Math.round(body.minSize)
              : DEFAULT_MIN_SIZE
            const minSize = Math.min(MAX_MIN_SIZE, Math.max(0, requestedMin))
            const requestedDepth = typeof body.depth === 'number' && Number.isFinite(body.depth)
              ? Math.round(body.depth)
              : DEFAULT_DEPTH
            const depth = Math.min(MAX_DEPTH, Math.max(MIN_DEPTH, requestedDepth))
            const scan = startScan(root, minSize, depth)
            json(res, 200, {
              scanId: scan.id,
              root: scan.root,
              minSize: scan.minSize,
              depth: scan.depth,
              startedAt: scan.startedAt,
            })
            return
          }

          if (req.method === 'GET' && /^\/scan\/[0-9a-f-]{36}$/.test(route)) {
            const id = route.slice('/scan/'.length)
            const scan = scans.get(id)
            if (scan === undefined) fail(404, 'scan-not-found')
            json(res, 200, scanView(scan))
            return
          }

          if (req.method === 'GET' && route === '/scan/active') {
            const running = activeScanId === null ? undefined : scans.get(activeScanId)
            json(res, 200, running !== undefined && running.status === 'running' ? scanView(running) : { scanId: null })
            return
          }

          if (req.method === 'POST' && /^\/scan\/[0-9a-f-]{36}\/cancel$/.test(route)) {
            const id = route.slice('/scan/'.length, -'/cancel'.length)
            const scan = scans.get(id)
            if (scan === undefined) fail(404, 'scan-not-found')
            scan.cancel = true
            json(res, 200, { scanId: scan.id, status: scan.status })
            return
          }

          if (req.method === 'POST' && route === '/plan') {
            const body = await readJsonBody(req, PLAN_BODY_LIMIT)
            const scan = scans.get(typeof body.scanId === 'string' ? body.scanId : '')
            if (scan === undefined) fail(404, 'scan-not-found')
            if (scan.status !== 'done') fail(409, 'scan-not-ready')
            json(res, 200, await buildPlan(scan, body))
            return
          }

          if (req.method === 'POST' && /^\/plan\/[0-9a-f-]{36}\/cancel$/.test(route)) {
            const id = route.slice('/plan/'.length, -'/cancel'.length)
            plans.delete(id)
            json(res, 200, { planId: id, cancelled: true })
            return
          }

          if (req.method === 'POST' && route === '/execute') {
            const body = await readJsonBody(req, EXECUTE_BODY_LIMIT)
            if (body.acknowledge !== true) fail(400, 'acknowledge-required')
            const id = typeof body.planId === 'string' ? body.planId : ''
            const plan = plans.get(id)
            if (plan === undefined) {
              // The plan is removed once it settles, but its execution record
              // remains briefly. A retry after a lost response must still find
              // that terminal record instead of claiming the plan never existed.
              const existing = [...executions.values()].find(execution => execution.planId === id)
              if (existing === undefined) fail(404, 'plan-not-found')
              json(res, 202, {
                executionId: existing.id,
                action: existing.action,
                total: existing.total,
              })
              return
            }
            if (plan.used) {
              const existing = typeof plan.executionId === 'string' ? executions.get(plan.executionId) : undefined
              if (existing === undefined) fail(404, 'plan-not-found')
              json(res, 202, {
                executionId: existing.id,
                action: existing.action,
                total: existing.total,
              })
              return
            }
            if (Date.now() > plan.expiresAt) {
              plans.delete(id)
              fail(410, 'plan-expired')
            }
            if (activeExecution !== null) fail(409, 'execution-busy')
            plan.used = true
            const execution = createExecution(plan)
            plan.executionId = execution.id
            activeExecution = execution
            json(res, 202, {
              executionId: execution.id,
              action: execution.action,
              total: execution.total,
            })
            // The browser polls `/execute/:id`; a slow move must not turn a
            // successful operation into a client-side timeout.
            void runExecution(plan, execution)
            return
          }

          if (req.method === 'GET' && /^\/execute\/[0-9a-f-]{36}$/.test(route)) {
            const id = route.slice('/execute/'.length)
            const execution = executions.get(id)
            if (execution === undefined) fail(404, 'execution-not-found')
            json(res, 200, executionView(execution))
            return
          }

          if (req.method === 'POST' && /^\/execute\/[0-9a-f-]{36}\/cancel$/.test(route)) {
            const id = route.slice('/execute/'.length, -'/cancel'.length)
            const execution = executions.get(id)
            if (execution === undefined) fail(404, 'execution-not-found')
            execution.cancel = true
            json(res, 200, { executionId: execution.id, status: execution.status, cancelRequested: true })
            return
          }

          fail(404, 'not-found')
        } catch (error) {
          if (error instanceof ApiError) {
            json(res, error.status, { error: error.code, ...error.extra })
            return
          }
          // Do not echo an unexpected exception: its text can carry internal
          // paths or underlying filesystem details.
          json(res, 500, { error: 'internal' })
        }
      },
    }), 'disk-cleaner: routes')
  })
}
