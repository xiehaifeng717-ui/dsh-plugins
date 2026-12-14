/**
 * Office Studio — Host half.
 *
 * Owns the on-disk shape of one document job and the HTTP surface the browser
 * half talks to. It deliberately does NOT author documents: the Session's agent
 * writes them with the office skill, and the job directory is the contract
 * between the two halves.
 *
 * Layout of one job (under the Session's working directory):
 *
 *   <cwd>/.dsh-office/<jobId>/spec.json     what the user asked for
 *   <cwd>/.dsh-office/<jobId>/out/<file>    what the agent produced
 *   <cwd>/.dsh-office/<jobId>/out/preview.pdf  optional preview for Office files
 *
 * Nothing is ever written outside `<cwd>/.dsh-office/` until the user exports,
 * and export only copies one existing file into a directory the caller names.
 *
 * @module @xiehaifeng717-ui/office-studio
 */

import { constants, createReadStream, promises as fsp, realpath as realpathCallback } from 'node:fs'
import { basename, extname, isAbsolute, join, resolve, sep } from 'node:path'
import { randomBytes } from 'node:crypto'
import { pipeline } from 'node:stream/promises'
import { promisify } from 'node:util'

/** Cordis plugin identity used by Loader diagnostics. */
export const name = 'office-studio'

/** Required services: routes need the Host HTTP server. */
export const inject = ['webServer']

/** Route prefix owned by this plugin. */
const ROOT = '/office-studio'

/** Native realpath expands 8.3 short names and subst drives on Windows. */
const realpathNative = promisify(realpathCallback.native)

/** Job directories live in this hidden folder inside the Session workspace. */
const JOB_ROOT = '.dsh-office'

/** A job with no target file for this long is no longer "producing". */
const ABANDON_MS = 30 * 60 * 1000

/** Document kinds the tab can create. PDF is an export format, not a kind. */
const KINDS = new Set(['docx', 'xlsx', 'pptx', 'md'])

/** File extensions the agent may produce for one kind. */
const KIND_EXTENSIONS = {
  docx: ['docx', 'doc'],
  xlsx: ['xlsx', 'xls'],
  pptx: ['pptx', 'ppt'],
  md: ['md', 'markdown'],
}

/** Windows path comparison is case-insensitive; other platforms are not. */
const CASE_INSENSITIVE = process.platform === 'win32'

/** Content types for the preview routes. */
const CONTENT_TYPES = {
  pdf: 'application/pdf',
  md: 'text/markdown; charset=utf-8',
  markdown: 'text/markdown; charset=utf-8',
  txt: 'text/plain; charset=utf-8',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  doc: 'application/msword',
  xls: 'application/vnd.ms-excel',
  ppt: 'application/vnd.ms-powerpoint',
}

/** A job id is generated here, never taken from a caller unchecked. */
const JOB_ID = /^[0-9]{8}-[0-9a-f]{6}$/

/**
 * Refuse a job id that this plugin would not generate itself.
 * @param {string} value - candidate id from the query string.
 * @returns {string} the id.
 * @throws {Error} when the id is not one of ours.
 */
function jobIdOf(value) {
  if (typeof value !== 'string' || !JOB_ID.test(value)) throw new Error('invalid job id')
  return value
}

/** Windows UNC and device-namespace paths are refused. */
function isUncPath(value) {
  return /^[\\/]{2}/.test(value)
}

/** Case-normalized absolute comparison key. */
function pathKey(value) {
  const absolute = resolve(value)
  return CASE_INSENSITIVE ? absolute.toLowerCase() : absolute
}

/** Whether `child` is `parent` or a descendant of it. */
function isWithin(parent, child) {
  const base = pathKey(parent)
  const target = pathKey(child)
  return target === base || target.startsWith(base.endsWith(sep) ? base : base + sep)
}

/** Error carrying the HTTP status and stable code the route handler answers. */
function httpError(status, code, message) {
  const error = new Error(message)
  error.status = status
  error.code = code
  return error
}

/** Clamp one optional string field to a sane length. */
function limitedString(value, max) {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

/**
 * Resolve the workspace root the caller named.
 *
 * The browser sends the Session's `cwd`, so this is a validation boundary: it
 * must be absolute and already exist as a directory. It is intentionally not
 * restricted to a sandbox root — a DSH Session may legitimately run anywhere —
 * but nothing outside `<cwd>/.dsh-office/` is ever written before a user-chosen
 * export.
 * @param {string} value - candidate absolute directory.
 * @returns {Promise<string>} the resolved directory.
 * @throws {Error} when the path is missing, relative, or not a directory.
 */
async function workspaceOf(value) {
  if (typeof value !== 'string' || value === '' || !isAbsolute(value)) {
    throw httpError(400, 'bad-path', 'workspace path must be absolute')
  }
  if (isUncPath(value)) throw httpError(400, 'unc-path', 'UNC and device paths are not supported')
  let directory
  try {
    directory = await realpathNative(resolve(value))
  } catch {
    throw httpError(404, 'not-found', 'workspace path does not exist')
  }
  if (isUncPath(directory)) throw httpError(400, 'unc-path', 'UNC and device paths are not supported')
  const stats = await fsp.stat(directory)
  if (!stats.isDirectory()) throw httpError(400, 'bad-path', 'workspace path is not a directory')
  return directory
}

/**
 * Resolve a destination directory, creating it when missing.
 *
 * Export is the one place the user names a directory that may not exist yet —
 * the default `exports/` folder is created on first use. Unlike
 * {@link workspaceOf} this accepts a path that is not there yet, but it still
 * requires an absolute path and refuses to descend through a file.
 * @param {string} value - candidate absolute directory.
 * @returns {Promise<string>} the resolved, existing directory.
 * @throws {Error} when the path is relative or a parent component is a file.
 */
async function ensureDirectory(value) {
  if (typeof value !== 'string' || value === '' || !isAbsolute(value)) {
    throw httpError(400, 'bad-path', 'destination path must be absolute')
  }
  if (isUncPath(value)) throw httpError(400, 'unc-path', 'UNC and device paths are not supported')
  const directory = resolve(value)
  let stats
  try {
    stats = await fsp.lstat(directory)
  } catch {
    stats = undefined
  }
  if (stats !== undefined && !stats.isDirectory() && !stats.isSymbolicLink()) {
    throw httpError(400, 'bad-path', 'destination is not a directory')
  }
  if (stats === undefined) await fsp.mkdir(directory, { recursive: true })
  const real = await realpathNative(directory)
  if (isUncPath(real)) throw httpError(400, 'unc-path', 'UNC and device paths are not supported')
  return real
}

/**
 * Resolve the hidden job root, rejecting a symlinked or aliased job directory.
 * @param {string} workspace - canonical workspace root.
 * @param {boolean} create - create the root when missing.
 * @returns {Promise<string>} canonical job root.
 */
async function resolveJobRoot(workspace, create = false) {
  const root = join(workspace, JOB_ROOT)
  let stats
  try {
    stats = await fsp.lstat(root)
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
    if (!create) return root
    try {
      await fsp.mkdir(root)
    } catch (mkdirError) {
      if (mkdirError?.code !== 'EEXIST') throw mkdirError
    }
    stats = await fsp.lstat(root)
  }
  if (!stats.isDirectory() || stats.isSymbolicLink()) {
    throw httpError(409, 'invalid-job-dir', 'invalid job directory')
  }
  const real = await realpathNative(root)
  if (pathKey(real) !== pathKey(root)) throw httpError(409, 'invalid-job-dir', 'invalid job directory')
  return root
}

/**
 * Resolve one validated job directory inside `.dsh-office`.
 * @param {string} workspace - resolved workspace root.
 * @param {string} jobId - validated job id.
 * @returns {string} absolute job directory.
 */
async function jobDirOf(workspace, jobId) {
  const root = await resolveJobRoot(workspace, false)
  const directory = join(root, jobId)
  let stats
  try {
    stats = await fsp.lstat(directory)
  } catch {
    throw httpError(404, 'job-not-found', 'job not found')
  }
  if (!stats.isDirectory() || stats.isSymbolicLink()) {
    throw httpError(409, 'invalid-job-dir', 'invalid job directory')
  }
  const real = await realpathNative(directory)
  if (pathKey(real) !== pathKey(directory)) throw httpError(409, 'invalid-job-dir', 'invalid job directory')
  return directory
}

/**
 * Create one uniquely named job directory and its out/ folder.
 * @param {string} workspace - canonical workspace root.
 * @returns {Promise<{jobId: string, directory: string}>} new job identity.
 */
async function createJobDirectory(workspace) {
  const root = await resolveJobRoot(workspace, true)
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const jobId = newJobId()
    const directory = join(root, jobId)
    try {
      await fsp.mkdir(directory)
      await fsp.mkdir(join(directory, 'out'))
      return { jobId, directory }
    } catch (error) {
      if (error?.code !== 'EEXIST') throw error
    }
  }
  throw httpError(500, 'job-create-failed', 'could not create job directory')
}

/**
 * Resolve one artifact file, refusing symlinks and escapes from `out/`.
 * @param {string} workspace - canonical workspace root.
 * @param {string} jobId - validated job id.
 * @param {string} name - validated bare file name.
 * @returns {Promise<{full: string, stats: object}>} canonical file and stats.
 */
async function artifactOf(workspace, jobId, name) {
  const directory = await jobDirOf(workspace, jobId)
  const out = join(directory, 'out')
  let outStats
  try {
    outStats = await fsp.lstat(out)
  } catch {
    throw httpError(404, 'artifact-not-found', 'artifact not found')
  }
  if (!outStats.isDirectory() || outStats.isSymbolicLink()) {
    throw httpError(409, 'invalid-artifact', 'invalid artifact directory')
  }
  const realOut = await realpathNative(out)
  if (pathKey(realOut) !== pathKey(out)) throw httpError(409, 'invalid-artifact', 'invalid artifact directory')
  const full = join(realOut, name)
  let stats
  try {
    stats = await fsp.lstat(full)
  } catch {
    throw httpError(404, 'artifact-not-found', 'artifact not found')
  }
  if (!stats.isFile() || stats.isSymbolicLink()) {
    throw httpError(409, 'invalid-artifact', 'artifact is not a regular file')
  }
  const real = await realpathNative(full)
  if (!isWithin(realOut, real)) throw httpError(409, 'invalid-artifact', 'artifact escapes its directory')
  return { full: real, stats }
}

/**
 * Resolve one job-relative name inside its `out/` folder.
 *
 * Only bare file names are accepted: no separators, no `..`, no drive letters.
 * @param {string} name - candidate file name.
 * @returns {string} the bare name.
 * @throws {Error} when the name is not a bare file name.
 */
function fileNameOf(name) {
  if (typeof name !== 'string' || name === '') throw httpError(400, 'bad-filename', 'file name is required')
  if (name !== basename(name) || name.startsWith('.') || name.includes(sep) || name.includes('/')
    || name.includes('\\')) {
    throw httpError(400, 'bad-filename', 'file name must be a bare name')
  }
  if (/[<>:"|?*\u0000-\u001f]/.test(name) || /[. ]$/.test(name) || name.length > 120) {
    throw httpError(400, 'bad-filename', 'file name is not valid on Windows')
  }
  if (RESERVED_STEM.test(name.split('.')[0])) {
    throw httpError(400, 'bad-filename', 'file name is a reserved Windows device name')
  }
  return name
}

/** A job id that sorts by creation time and stays unique within a millisecond. */
function newJobId() {
  const now = new Date()
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  const salt = randomBytes(3).toString('hex')
  return `${stamp}-${salt}`
}

/** Windows device names a file may not be called, with or without an extension. */
const RESERVED_STEM = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i

/**
 * A file name that is safe on Windows, derived from the user's title.
 *
 * Windows refuses a name whose stem ends in a dot or a space, and reserves a few
 * device names; both would make the agent's write fail with a confusing error,
 * so they are repaired here instead.
 * @param {string} title - requested title, may be empty.
 * @param {string} kind - document kind, which supplies the extension.
 * @returns {string} a candidate file name.
 */
function fileNameFor(title, kind) {
  const cleaned = Array.from(String(title ?? '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()).slice(0, 60).join('')
    // A stem that ends in a dot or space is rejected by Windows once the
    // extension is appended before it, e.g. "报告 .docx".
    .replace(/[. ]+$/g, '')
    .trim()
  const stem = cleaned === '' ? '未命名文档' : cleaned
  return `${RESERVED_STEM.test(stem.split('.')[0]) ? `${stem}_` : stem}.${kind}`
}

/**
 * Instructions the Session's agent follows to produce one job.
 *
 * Kept Host-side so the wording can change without a client reload, and because
 * the prompt is the single place that couples this plugin to the office skill.
 * Paths are absolute: the agent's working directory is normally the same
 * workspace, but a Session whose `cwd` differs would otherwise write the file
 * somewhere this plugin never reads.
 * @param {object} spec - the job specification.
 * @param {string} spec.workspace - absolute workspace root.
 * @param {string} spec.specPath - absolute `spec.json` path.
 * @param {string} spec.outDir - absolute `out/` directory.
 * @param {string} spec.target - output file name inside `out/`.
 * @param {string} spec.kind - document kind.
 * @param {string} spec.title - requested title.
 * @param {string} spec.template - template id, may be `blank`.
 * @param {string} spec.requirement - the user's own wording.
 * @returns {string} the prompt body.
 */
function promptFor(spec) {
  const needsPreview = spec.kind !== 'md'
  const lines = [
    `请使用 office 技能生成一份文档，不要提问，直接完成。`,
    ``,
    !needsPreview
      ? `- 目标：一份 Markdown 文件`
      : `- 先加载技能：office（document_convert / document_render 在该技能激活后才可用；本机若没有该技能，改用 Python 的 python-docx / openpyxl / python-pptx 直接生成同样格式的文件）`,
    `- 工作区：${spec.workspace}`,
    `- 需求文件：${spec.specPath}（可读取其中的完整要求）`,
    `- 输出目录：${spec.outDir}`,
    `- 输出文件：${spec.target}（路径 ${join(spec.outDir, spec.target)}）`,
    `- 文档类型：${spec.kind}`,
    `- 标题：${spec.title}`,
    spec.template === 'blank' ? '' : `- 参照模板：${spec.template}（按该模板的组织方式排版）`,
    spec.requirement.trim() === '' ? '' : `- 用户要求：${spec.requirement.trim()}`,
    ``,
    `要求：`,
    `1. 先把文件写到上面的输出路径（目录若不存在请创建），文件名保持不变。`,
    needsPreview
      ? `2. 写完后用 document_convert 把它转成 PDF，并把转换得到的那份临时文件复制为 ${join(spec.outDir, 'preview.pdf')} —— 预览区依赖这个文件。转换不可用时跳过这一步，并在结果里说明。`
      : `2. Markdown 不需要额外转换，写完即可。`,
    `3. 只创建这一个文档，不要改动工作区里的其他文件。`,
    `4. 完成后用一句话说明生成结果和文件路径。`,
  ]
  return lines.filter(line => line !== '').join('\n')
}

/**
 * Read one job directory into the wire shape the browser half consumes.
 * @param {string} workspace - workspace root.
 * @param {string} jobId - job id.
 * @returns {Promise<object>} job record, or a minimal record when it is gone.
 */
async function readJob(workspace, jobId) {
  const directory = await jobDirOf(workspace, jobId)
  let spec = null
  try {
    spec = JSON.parse(await fsp.readFile(join(directory, 'spec.json'), 'utf8'))
  } catch {
    spec = null
  }
  const files = []
  let outEntries = []
  const outDir = join(directory, 'out')
  try {
    const outStats = await fsp.lstat(outDir)
    if (outStats.isDirectory() && !outStats.isSymbolicLink()) {
      outEntries = await fsp.readdir(outDir, { withFileTypes: true })
    }
  } catch {
    outEntries = []
  }
  for (const entry of outEntries) {
    if (!entry.isFile()) continue
    const full = join(directory, 'out', entry.name)
    let size = 0
    let mtime = 0
    try {
      const stats = await fsp.lstat(full)
      size = stats.size
      mtime = stats.mtimeMs
    } catch {
      continue
    }
    files.push({ name: entry.name, size, mtime })
  }
  files.sort((left, right) => left.name.localeCompare(right.name))
  const previewFile = files.find(file => file.name.toLowerCase() === 'preview.pdf')
  const target = typeof spec?.target === 'string' ? spec.target : undefined
  // Only the requested target is a deliverable. Scratch files the agent may
  // leave behind are listed for diagnostics but never become artifacts.
  const targetFile = target === undefined
    ? undefined
    : files.find(file => file.name.toLowerCase() === target.toLowerCase())
  const artifacts = targetFile === undefined ? [] : [targetFile]
  const expired = spec !== null && typeof spec?.createdAt === 'number'
    && Date.now() - spec.createdAt > ABANDON_MS
  return {
    jobId,
    spec,
    files,
    artifacts,
    // Return the stored name (not a normalized one) so the preview URL fetches
    // the file that is actually on disk.
    preview: previewFile?.name,
    phase: artifacts.length > 0 ? 'ready' : (spec === null ? 'unknown' : expired ? 'expired' : 'producing'),
    dir: directory,
  }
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
 * @returns {Promise<object>} the parsed body.
 */
async function readJsonBody(req, limit = 256 * 1024) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.length
    if (total > limit) throw httpError(413, 'body-too-large', 'request body too large')
    chunks.push(chunk)
  }
  if (chunks.length === 0) return {}
  const text = Buffer.concat(chunks).toString('utf8')
  let value
  try {
    value = JSON.parse(text)
  } catch {
    throw httpError(400, 'bad-json', 'request body is not valid JSON')
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw httpError(400, 'bad-json', 'request body must be an object')
  }
  return value
}

/**
 * Register the plugin's HTTP surface.
 * @param {object} ctx - Host plugin context.
 */
export function apply(ctx) {
  ctx.inject(['webServer'], (scope) => {
    /**
     * One route table: a prefix route, because every endpoint lives below
     * `/office-studio`. The Web server matches a prefix route on the exact path
     * or on `prefix/…`, and every handler answers JSON except the raw file
     * route, which streams bytes for the preview pane.
     */
    scope.effect(() => scope.webServer.register({
      kind: 'prefix',
      path: ROOT,
      handler: async (req, res) => {
        const url = new URL(String(req.url ?? '/'), 'http://localhost')
        const route = url.pathname.slice(ROOT.length) || '/'
        try {
          if (req.method === 'GET' && route === '/health') {
            json(res, 200, { ok: true, jobRoot: JOB_ROOT, kinds: [...KINDS] })
            return
          }

          if (req.method === 'GET' && route === '/jobs') {
            const workspace = await workspaceOf(url.searchParams.get('cwd'))
            const base = await resolveJobRoot(workspace, false)
            let entries = []
            try {
              entries = await fsp.readdir(base, { withFileTypes: true })
            } catch {
              entries = []
            }
            const ids = entries
              .filter(entry => entry.isDirectory() && JOB_ID.test(entry.name))
              .map(entry => entry.name)
              .sort()
              .reverse()
              .slice(0, 40)
            const jobs = []
            for (const id of ids) jobs.push(await readJob(workspace, id))
            json(res, 200, { jobs })
            return
          }

          if (req.method === 'POST' && route === '/jobs') {
            const body = await readJsonBody(req)
            const workspace = await workspaceOf(body.cwd)
            if (!KINDS.has(body.kind)) throw httpError(400, 'bad-kind', 'unsupported document kind')
            const { jobId, directory } = await createJobDirectory(workspace)
            // A workspace is usually a Git repository, and drafts would then show
            // up as untracked files on every generation. A self-ignoring folder
            // keeps them out of `git status` without touching the user's
            // .gitignore; existing files are left alone.
            const ignoreFile = join(workspace, JOB_ROOT, '.gitignore')
            try {
              await fsp.access(ignoreFile)
            } catch {
              await fsp.writeFile(ignoreFile, '*\n', 'utf8')
            }
            const title = limitedString(body.title, 200)
            const target = fileNameFor(title, body.kind)
            const spec = {
              jobId,
              sessionId: typeof body.sessionId === 'string' ? limitedString(body.sessionId, 200) : null,
              kind: body.kind,
              title,
              template: typeof body.template === 'string' ? limitedString(body.template, 500) : 'blank',
              requirement: limitedString(body.requirement, 20000),
              target,
              createdAt: Date.now(),
            }
            await fsp.writeFile(join(directory, 'spec.json'), `${JSON.stringify(spec, null, 2)}\n`, 'utf8')
            json(res, 200, {
              jobId,
              dir: directory,
              target,
              spec,
              prompt: promptFor({
                workspace,
                specPath: join(directory, 'spec.json'),
                outDir: join(directory, 'out'),
                target,
                kind: spec.kind,
                title: spec.title,
                template: spec.template,
                requirement: spec.requirement,
              }),
            })
            return
          }

          if (req.method === 'GET' && /^\/jobs\/[^/]+$/.test(route)) {
            const workspace = await workspaceOf(url.searchParams.get('cwd'))
            const jobId = jobIdOf(route.slice('/jobs/'.length))
            json(res, 200, await readJob(workspace, jobId))
            return
          }

          if (req.method === 'POST' && /^\/jobs\/[^/]+\/export$/.test(route)) {
            const jobId = jobIdOf(route.slice('/jobs/'.length, -'/export'.length))
            const body = await readJsonBody(req)
            const workspace = await workspaceOf(body.cwd)
            const name = fileNameOf(body.name)
            const destinationName = fileNameOf(body.filename)
            const artifact = await artifactOf(workspace, jobId, name)
            const destinationDir = await ensureDirectory(body.destDir)
            const destination = join(destinationDir, destinationName)
            if (pathKey(destination) === pathKey(artifact.full)) {
              json(res, 409, { error: 'same-file', path: destination })
              return
            }
            let existing
            try {
              existing = await fsp.lstat(destination)
            } catch (error) {
              if (error?.code !== 'ENOENT') throw error
            }
            if (existing !== undefined) {
              if (existing.isSymbolicLink() || !existing.isFile()) {
                json(res, 409, { error: 'destination-not-file', path: destination })
                return
              }
              if (body.overwrite !== true) {
                json(res, 409, { error: 'exists', path: destination })
                return
              }
            }
            try {
              await fsp.copyFile(
                artifact.full,
                destination,
                body.overwrite === true ? 0 : constants.COPYFILE_EXCL,
              )
            } catch (error) {
              if (error?.code === 'EEXIST') {
                json(res, 409, { error: 'exists', path: destination })
                return
              }
              throw error
            }
            json(res, 200, { path: destination, bytes: artifact.stats.size })
            return
          }

          if (req.method === 'GET' || req.method === 'HEAD') {
            if (route !== '/file') {
              json(res, 405, { error: 'method-not-allowed', route })
              return
            }
            const workspace = await workspaceOf(url.searchParams.get('cwd'))
            const jobId = jobIdOf(url.searchParams.get('jobId'))
            const name = fileNameOf(url.searchParams.get('name'))
            const artifact = await artifactOf(workspace, jobId, name)
            const stats = artifact.stats
            const extension = extname(name).slice(1).toLowerCase()
            res.statusCode = 200
            res.setHeader('content-type', CONTENT_TYPES[extension] ?? 'application/octet-stream')
            res.setHeader('content-length', String(stats.size))
            res.setHeader('cache-control', 'no-store')
            res.setHeader('x-content-type-options', 'nosniff')
            // Inline so the pane can embed the PDF viewer instead of downloading.
            // `filename*` carries the real name (the titles are usually Chinese);
            // the quoted form stays as an ASCII-only fallback.
            res.setHeader(
              'content-disposition',
              `inline; filename="document.${extension}"; filename*=UTF-8''${encodeURIComponent(name)}`,
            )
            if (req.method === 'HEAD') {
              res.end()
              return
            }
            // Stream: a converted slide deck or workbook can be tens of megabytes,
            // and pipeline destroys the read stream when the client disconnects.
            try {
              await pipeline(createReadStream(artifact.full), res)
            } catch {
              // The client closed the preview; nothing else to send.
            }
            return
          }

          json(res, 404, { error: 'not-found', route })
        } catch (error) {
          const status = Number.isInteger(error?.status)
            ? error.status
            : (error?.code === 'ENOENT' ? 404 : 400)
          const code = typeof error?.code === 'string' ? error.code : (status === 404 ? 'not-found' : 'bad-request')
          const message = error instanceof Error ? error.message : String(error)
          json(res, status, { error: code, message })
        }
      },
    }), 'office-studio: routes')
  })
}
