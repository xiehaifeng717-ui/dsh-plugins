# 磁盘清理 / Disk cleaner

在 DSH **右侧栏**里扫描大文件，然后移动或永久删除你勾选并再次确认的文件。面板完全透明、只使用 DSH 主题令牌；没有额外窗口，也没有任何 agent 工具。

## 中文

### 位置

- 在会话右上角的工具区点磁盘图标，或在右侧栏的引导页点「清理磁盘空间」。
- 插件是一个**右侧栏页签**，不会像视图页签那样把对话卸载；打开/关闭都不影响当前会话。
- 面板背景透明，颜色全部来自 `--dsw-alias-*` 主题令牌，壁纸/玻璃主题不会被覆盖。

### 使用流程

1. 选择扫描位置：磁盘，或「扫描位置」下面的**用户文件夹**（桌面 / 下载 / 文档 / 图片 / 音乐 / 视频，每一行显示真实路径），也可以用「浏览」逐级选目录。OneDrive 重定向过的文件夹会优先显示 OneDrive 中的实际位置。
2. 选最小文件大小（1 / 5 / 20 / 100 MB），点「开始扫描」。扫描只读取文件名、大小与修改时间，不读取文件内容，可随时停止；关闭面板后 Host 会继续扫描，重新打开面板会自动接管正在运行的扫描。
3. 结果按大小列出最多 200 个大文件，并汇总一级子目录占用。一次最多勾选 100 个。
4. 首次操作前，点顶部「允许」，阅读授权说明并允许**本次面板会话**的修改权限。关闭页签或刷新页面后重置。
5. 点「移动…」选择目标文件夹，或点「永久删除」。
6. 在确认页核对文件、目标与大小，勾选确认，再点执行。同一时间只允许一个文件操作在后台执行，面板显示进度并可「停止后续文件」；完成后逐项报告成功/失败原因。慢速操作不会因为前端超时被误报为失败；连接中断时会保留执行 ID 持续重连。

### 安全边界（重要）

- **扫描是只读的，盘符根目录可扫描**：`C:\`、`D:\`、`E:\` 等盘符都可以作为扫描位置；从盘符根目录扫描时会跳过 Windows、Program Files、ProgramData、`$DSH_HOME`、当前 profile 和 `$Recycle.Bin` / `System Volume Information` 等目录。受保护文件只在移动/删除的计划与执行阶段逐项拒绝，不会因为它们而阻止扫盘。
- **两段式授权**：扫描结果只包含 Host 生成的 file id；操作计划只能由这些 id 组成。受保护目录在插件启动时先用 `realpath.native` 规范化为真实路径；执行前还会重新解析文件父路径（8.3 短名、junction、subst 都会被展开），并重新核对每个文件的路径、大小与修改时间。
- **一次性计划**：计划 2 分钟内有效、只能执行一次；手动放弃确认会立刻作废。关闭页签或刷新时，未执行的计划最迟 2 分钟后过期。
- **授权仅限当前面板**：关闭页签或刷新页面即失效；每个操作仍要单独确认。
- **硬性拒绝**：磁盘根目录中的文件、Windows/Program Files/ProgramData、`$DSH_HOME`、当前 profile 目录、`$Recycle.Bin` / `System Volume Information` 等系统保留目录，以及 `pagefile.sys` / `hiberfil.sys` / `swapfile.sys` / `bootmgfw.efi` 等启动文件和用户注册表 hive 及其事务日志（`NTUSER.DAT*`、`UsrClass.dat*`、`*.regtrans-ms`、`*.TM.blf` 等）。移动目标也不能落在这些目录。
- **拒绝网络命名空间路径**：`\\server\share`、`\\?\` 等 UNC/设备路径直接拒绝；盘符路径会用系统原生 realpath 展开别名后再做保护判断。
- **不跟随链接**：扫描跳过符号链接与 reparse point；符号链接目录不会出现在选择器里。
- **删除是永久的**：不进入回收站。规划阶段发现任意目标同名会整批拒绝；执行期间才出现的同名文件会跳过并报告。
- **只处理文件**：本版本不递归删除目录；目录大小仅作参考。
- **不暴露工具**：插件不注册任何 agent 工具；agent 无法通过插件获得操作入口。但如果 agent 本身拥有终端/网络能力，它仍可能直接请求本机 HTTP 路由，这属于 DSH 的既有信任边界（见下一条）。
- **信任边界**：「允许」开关与确认页是防误触的 UI 层，不是对抗同源脚本的安全边界。HTTP 路由只服务本机 DSH 页面并受 DSH 同源鉴权保护，但同一页面里的其他脚本仍可绕过面板直接构造请求；插件不提供跨源接口。
- **不做后台动作**：没有定时清理、没有启动时扫描、没有上传。插件重启后内存中的计划、扫描结果与执行记录全部丢弃。

### 限制

- 扫描默认深度 6 层、最长 2 分钟、最多 6 万个目录 / 25 万个文件，超出会标记“结果可能不完整”。单次 readdir/lstat 超过 15 秒按读取失败处理；根目录读不到会直接报错，而不是显示空结果。
- 仅列出达到所选门槛的全局最大的 200 个文件；一次最多处理 100 个；目录汇总按一级子目录计算并显示前 10 个。
- 受 Windows 文件锁、权限和跨磁盘移动影响，单个文件可能失败；失败不会回滚已成功的项目。
- 同盘移动使用“硬链接 + 删除源名”：硬链接创建原子且不覆盖，但两步之间中断可能短暂留下两个名字；不支持硬链接时使用“复制 → 校验大小与源修改时间 → 删除源文件”，并保留修改时间。单个写操作超过 60 秒会停止后续文件并报告状态未知。执行记录保留 15 分钟。
- 如果用一个盘符映射到受保护的本地位置（例如管理员把 `Z:` 映射到 `\\localhost\C$`），它仍会按盘符路径处理；这类管理员别名不在字符串保护范围内。UNC 路径本身会被拒绝。

### 安装 / 停用

安装标识：

```
github:xiehaifeng717-ui/dsh-plugins#path:/packages/disk-cleaner
```

本地开发：`dsh plugin --profile desktop add "link:<绝对路径>"`。

停用插件即从右侧栏与会话工具区移除入口；Host 路由、内存中的扫描与计划随插件卸载一起清理。

---

## English

Scan for large files in a **right-sidebar** tab, then move or permanently delete only the files you tick and confirm. The panel is transparent and uses DSH theme tokens only; there is no extra window and no agent tool.

### Where

- Click the disk icon in the Session header utilities, or open the right column's guide and pick **Free up disk space**.
- It is a right-Sidebar tab, not a conversation view, so the Chat stays mounted.
- The panel background is transparent and every colour is a `--dsw-alias-*` token, so a wallpaper/glass theme is never painted over.

### Flow

1. Pick a location: a volume, or a **User folders** row below the scan location (Desktop / Downloads / Documents / Pictures / Music / Videos, each showing its real path), or **Browse** through folders. Folders redirected by OneDrive resolve to their OneDrive location when present.
2. Choose a minimum size (1 / 5 / 20 / 100 MB) and start the scan. It reads names, sizes, and modification times only, never file contents; it can be stopped. Closing the panel leaves the Host scan running, and reopening the panel re-adopts it.
3. Results list up to 200 large files and aggregate first-level folders. Select at most 100 at a time.
4. Before the first operation, click **Allow**, read the grant, and allow file changes for **this panel session**. Closing the tab or reloading the page resets it.
5. Choose **Move…** and a destination, or **Delete permanently**.
6. On the confirmation page, review the files, destination, and total, tick the acknowledgement, then run it. Only one file operation runs at a time; the panel shows progress and offers "Stop after this file". Per-file results are reported at the end, and lost connections keep the execution id while retrying.

### Safety model

- **Scanning is read-only and drive roots are scannable**: `C:\`, `D:\`, `E:\` and other drive letters can be used as scan locations. When scanning from a drive root the walker skips Windows, Program Files, ProgramData, `$DSH_HOME`, the current profile, `$Recycle.Bin`, and `System Volume Information`. Protected files are refused later, one by one, when a move/delete plan or execution touches them; they never block a disk scan.
- **Two phases**: scan results carry Host-generated file ids; a plan can only contain those ids. Protected directories are normalized with `realpath.native` at plugin startup; before execution the Host re-resolves each file's parent path (8.3 short names, junctions, and `subst` are expanded) and re-checks every path, size, and modification time.
- **One-off plans**: valid for 2 minutes, executable once; backing out discards the plan immediately. If you close the tab or reload, an unexecuted plan expires after 2 minutes.
- **Page-scoped permission**: resets on reload; every operation still needs its own confirmation.
- **Hard refusals**: volume-root files, Windows / Program Files / ProgramData, `$DSH_HOME`, the current profile directory, `$Recycle.Bin` / `System Volume Information`, `pagefile.sys` / `hiberfil.sys` / `swapfile.sys` / `bootmgfw.efi` and other boot files, and user registry hives plus transaction logs (`NTUSER.DAT*`, `UsrClass.dat*`, `*.regtrans-ms`, `*.TM.blf`, etc.). Move destinations in those directories are refused too.
- **Network namespaces refused**: `\\server\share`, `\\?\`, and other UNC/device paths are rejected; drive paths are expanded with the native resolver before the protection check.
- **No link following**: symlinks and reparse points are skipped; symlinked folders are not listed.
- **Permanent delete**: no Recycle Bin. If any destination name exists at plan time, the whole move is refused; a name that appears during execution is skipped and reported.
- **Files only**: this version does not recursively delete folders; folder totals are informational.
- **No agent tool**: the plugin registers none, so the agent gets no operation entry point from it. An agent that already has shell/network access could still call the local HTTP routes; that is the existing DSH trust boundary described below.
- **Trust boundary**: the Allow switch and confirmation page are anti-mistake UI, not a security boundary against same-origin scripts. The HTTP routes serve the local DSH page only and require DSH's same-origin authentication, but other scripts in that page can bypass the panel and construct requests directly; the plugin exposes no cross-origin interface.
- **No background work**: no scheduled cleanup, no startup scan, no uploads. In-memory scans, plans, and execution records are dropped when the plugin reloads.

### Limits

- Depth 6, 2 minutes, 60k folders / 250k files per scan; exceeding a bound marks the result as possibly incomplete. A single readdir/lstat is bounded at 15 seconds; an unreadable scan root fails the scan instead of showing an empty result.
- Only the globally largest 200 files at or above the threshold are returned; at most 100 per operation; folder totals cover the top 10 first-level subfolders.
- Windows locks, permissions, and cross-volume moves can make individual files fail; successful items are not rolled back.
- Same-volume moves use a hard link plus source-name removal: creating the link is atomic and never overwrites, but a crash between the two steps can briefly leave both names. Unsupported filesystems fall back to copy, size/source-mtime verification, source removal, and timestamp preservation. A write taking over 60 seconds stops the remaining files and reports an unknown state. Execution records are retained for 15 minutes.
- A drive letter mapped to a protected local location (for example an administrator mapping `Z:` to `\\localhost\C$`) is still treated as a drive path; such administrator aliases are outside the string-based protection. UNC paths themselves are refused.

### Install / disable

Install spec:

```
github:xiehaifeng717-ui/dsh-plugins#path:/packages/disk-cleaner
```

Local development: `dsh plugin --profile desktop add "link:<absolute path>"`.

Disabling the plugin removes the right-column tab and header entry; its route and in-memory scans/plans are disposed with the plugin.
