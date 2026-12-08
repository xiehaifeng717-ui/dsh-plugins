/**
 * Office Studio — Host half.
 *
 * Owns the on-disk shape of one document job and the HTTP surface the browser
 * half talks to. It deliberately does NOT author documents: the Session's agent
 * writes them with the Office skills, and the job directory is the contract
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

import { promises as fsp } from 'node:fs'
import { basename, extname, isAbsolute, join, resolve, sep } from 'node:path'

/** Cordis plugin identity used by Loader diagnostics. */
export const name = 'office-studio'

/** Required services: routes need the Host HTTP server. */
export const inject = ['webServer']

/** Route prefix owned by this plugin. */
const ROOT = '/office-studio'

/** Job directories live in this hidden folder inside the Session workspace. */
const JOB_ROOT = '.dsh-office'

/** Document kinds the tab can create. PDF is an export format, not a kind. */
const KINDS = new Set(['docx', 'xlsx', 'pptx', 'md'])

/** File extensions the agent may produce for one kind. */
const KIND_EXTENSIONS = {
  docx: ['docx', 'doc'],
  xlsx: ['xlsx', 'xls'],
  pptx: ['pptx', 'ppt'],
  md: ['md', 'markdown'],
}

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
    throw new Error('workspace path must be absolute')
  }
  const directory = resolve(value)
  const stats = await fsp.stat(directory)
  if (!stats.isDirectory()) throw new Error('workspace path is not a directory')
  return directory
}

/**
 * Build the job directory for one workspace.
 * @param {string} workspace - resolved workspace root.
 * @param {string} jobId - validated job id.
 * @returns {string} absolute job directory.
 */
function jobDirOf(workspace, jobId) {
  return join(workspace, JOB_ROOT, jobId)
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
  if (typeof name !== 'string' || name === '') throw new Error('file name is required')
  if (name !== basename(name) || name.startsWith('.') || name.includes(sep) || name.includes('/')) {
    throw new Error('file name must be a bare name')
  }
  return name
}

/** A job id that sorts by creation time and stays unique within a millisecond. */
function newJobId() {
  const now = new Date()
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  const salt = Math.random().toString(16).slice(2, 8).padEnd(6, '0')
  return `${stamp}-${salt}`
}

/**
 * A file name that is safe on Windows, derived from the user's title.
 * @param {string} title - requested title, may be empty.
 * @param {string} kind - document kind, which supplies the extension.
 * @returns {string} a candidate file name.
 */
function fileNameFor(title, kind) {
  const cleaned = String(title ?? '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
  const stem = cleaned === '' ? '未命名文档' : cleaned
  return `${stem}.${kind}`
}

/**
 * Instructions the Session's agent follows to produce one job.
 *
 * Kept Host-side so the wording can change without a client reload, and because
 * the prompt is the single place that couples this plugin to the Office skills.
 * @param {object} spec - the job specification.
 * @param {string} spec.relativeDir - job directory relative to the workspace.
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
    `请用 Office 技能在当前工作区生成一份文档，不要提问，直接完成。`,
    ``,
    `- 需求文件：${spec.relativeDir}/spec.json（可读取其中的完整要求）`,
    `- 输出位置：${spec.relativeDir}/out/${spec.target}`,
    `- 文档类型：${spec.kind}`,
    `- 标题：${spec.title}`,
    spec.template === 'blank' ? '' : `- 参照模板：${spec.template}（按该模板的组织方式排版）`,
    spec.requirement.trim() === '' ? '' : `- 用户要求：${spec.requirement.trim()}`,
    ``,
    `要求：`,
    `1. 先把文件写到上面的输出路径（目录若不存在请创建），文件名保持不变。`,
    needsPreview
      ? `2. 写完后用 office_convert 把它转成 PDF，并把转换得到的那份临时文件复制为 ${spec.relativeDir}/out/preview.pdf —— 右侧预览区依赖这个文件。`
      : `2. Markdown 不需要额外转换，写完即可。`,
    `3. 只创建这一个文档，不要顺手改动工作区里的其他文件。`,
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
  const directory = jobDirOf(workspace, jobId)
  let spec = null
  try {
    spec = JSON.parse(await fsp.readFile(join(directory, 'spec.json'), 'utf8'))
  } catch {
    spec = null
  }
  const files = []
  let outEntries = []
  try {
    outEntries = await fsp.readdir(join(directory, 'out'), { withFileTypes: true })
  } catch {
    outEntries = []
  }
  for (const entry of outEntries) {
    if (!entry.isFile()) continue
    const full = join(directory, 'out', entry.name)
    let size = 0
    let mtime = 0
    try {
      const stats = await fsp.stat(full)
      size = stats.size
      mtime = stats.mtimeMs
    } catch {
      continue
    }
    files.push({ name: entry.name, size, mtime })
  }
  files.sort((left, right) => left.name.localeCompare(right.name))
  const preview = files.some(file => file.name.toLowerCase() === 'preview.pdf')
    ? 'preview.pdf'
    : undefined
  const artifacts = files.filter(file => file.name.toLowerCase() !== 'preview.pdf')
  return {
    jobId,
    spec,
    files,
    artifacts,
    preview,
    // "producing" covers the window where the agent is still writing: no
    // artifact yet, and the spec is younger than the abandonment horizon.
    phase: artifacts.length > 0 ? 'ready' : (spec === null ? 'unknown' : 'producing'),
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
    if (total > limit) throw new Error('request body too large')
    chunks.push(chunk)
  }
  if (chunks.length === 0) return {}
  const text = Buffer.concat(chunks).toString('utf8')
  const value = JSON.parse(text)
  return value !== null && typeof value === 'object' ? value : {}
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
            const base = join(workspace, JOB_ROOT)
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
            if (!KINDS.has(body.kind)) throw new Error('unsupported document kind')
            const jobId = newJobId()
            const directory = jobDirOf(workspace, jobId)
            await fsp.mkdir(join(directory, 'out'), { recursive: true })
            const target = fileNameFor(body.title, body.kind)
            const spec = {
              jobId,
              sessionId: typeof body.sessionId === 'string' ? body.sessionId : null,
              kind: body.kind,
              title: typeof body.title === 'string' ? body.title : '',
              template: typeof body.template === 'string' ? body.template : 'blank',
              requirement: typeof body.requirement === 'string' ? body.requirement : '',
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
                relativeDir: `${JOB_ROOT}/${jobId}`,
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
            const source = join(jobDirOf(workspace, jobId), 'out', name)
            const stats = await fsp.stat(source)
            if (!stats.isFile()) throw new Error('artifact is not a file')
            const destinationDir = await workspaceOf(body.destDir)
            const destinationName = fileNameOf(body.filename)
            const destination = join(destinationDir, destinationName)
            if (body.overwrite !== true) {
              try {
                await fsp.access(destination)
                json(res, 409, { error: 'exists', path: destination })
                return
              } catch {
                // Absent: fall through to the copy.
              }
            }
            await fsp.copyFile(source, destination)
            json(res, 200, { path: destination, bytes: stats.size })
            return
          }

          if (req.method === 'GET' && route === '/file') {
            const workspace = await workspaceOf(url.searchParams.get('cwd'))
            const jobId = jobIdOf(url.searchParams.get('jobId'))
            const name = fileNameOf(url.searchParams.get('name'))
            const full = join(jobDirOf(workspace, jobId), 'out', name)
            const bytes = await fsp.readFile(full)
            const extension = extname(name).slice(1).toLowerCase()
            res.statusCode = 200
            res.setHeader('content-type', CONTENT_TYPES[extension] ?? 'application/octet-stream')
            res.setHeader('content-length', String(bytes.length))
            res.setHeader('cache-control', 'no-store')
            // Inline so the pane can embed the PDF viewer instead of downloading.
            res.setHeader('content-disposition', `inline; filename="${encodeURIComponent(name)}"`)
            if (req.method === 'HEAD') {
              res.end()
              return
            }
            res.end(bytes)
            return
          }

          json(res, 404, { error: 'not-found', route })
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          json(res, 400, { error: 'bad-request', message })
        }
      },
    }), 'office-studio: routes')
  })
}
