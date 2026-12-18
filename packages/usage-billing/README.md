# Token 峰谷计费 / Peak/off-peak token billing

[English](#english) | 中文 · v2.1.2

## 中文

在输入框下方的「Token 用量」弹窗里，按**每次请求实际使用的模型**和**请求完成时的峰谷时段**估算人民币或美元费用。

- **位置**：对话输入框下方、上下文圆环左侧的 token 合计胶囊（例如 `5.5M tok · 缓存命中 99%`）。点开的是原来的「Token 用量」弹窗，现在多了一列费用。
- **标题行**：`Token 用量` 右侧依次是整段会话的 token 总数、总费用，以及 `¥/$` 开关；金额直接跟在 token 数后面，没有等号。
- **明细行**：`未缓存输入`、`缓存读取`（以及存在时的 `缓存写入`）、`输出` 各显示自己的费用；`缓存命中` 只显示百分比。
- **峰谷拆分**：弹窗底部显示「峰时 ¥x · 谷时 ¥y」，方便核对跨时段会话。
- **侧栏会话费用**：会话列表每一行的时间后面显示该会话的预计花费（例如 `¥0.42`），不用点开就能看出哪段对话最贵；悬停会话行时，悬停卡片会显示完整说明。基础金额来自同一个投影的列表摘要，子代理汇总由插件自己的同源接口补充；不请求模型、不上传数据。日志早于该投影的旧会话没有缓存，显示为空（不显示 ¥0）。
- **冷会话预热**：启动时在后台**只读**打开缓存里没有 `usageBilling`（或落后于日志、版本较旧）的会话并补 checkpoint，所以历史会话不用先点开也会有金额；不会占用写句柄，也不会改写会话日志。后续启动只补缺失或落后的行。
- **分叉不重复计费**：从某个会话 fork 出来的子会话会重放父会话的前缀，这些事件属于父会话的账，`init` 按继承条数跳过，子会话只算自己新增的请求。
- **子代理计入父会话**：`origin: 'subagent'` 的子代理会话（包括多层）会递归计入其父对话，以及父对话的侧栏费用和 Token 用量弹窗；子代理投影同样跳过继承前缀，不会把父会话历史重复计费。普通 fork 和 side 对话仍作为独立会话，不并入父会话。
- **统计范围**：只汇总有本机会话与 `usageBilling` 投影的子代理；外部执行后端（`mode: 'external'`）没有本地用量，不计入本机估算。
- **峰时**：北京时间周一至周五 09:00–12:00、14:00–18:00；其余时段（含周末）为谷时。已内置 2025–2026 年中国法定节假日；新一年度的安排需要更新代码里的 `CHINA_HOLIDAYS`。
- **未知模型**：未内置价目的模型按 `deepseek-flash` 估算，弹窗和侧栏悬停卡片会明确提示，不会假装使用了该模型自己的单价。
- **按请求归属**：每次模型调用按**完成时间**归入峰/谷，按该请求的**实际模型**计价；同一会话切模型或跨 12:00 / 14:00 / 18:00 都会分别计算。
- **单价**（每百万 token，峰价 = 谷价 × 2）：
  - `deepseek-flash`：谷价 命中 ¥0.02 / 未缓存 ¥1 / 输出 ¥4；峰价 ¥0.04 / ¥2 / ¥8。美元 $0.003 / $0.15 / $0.6，峰价翻倍。
  - `deepseek-v4-pro`：谷价 命中 ¥0.15 / 未缓存 ¥4.5 / 输出 ¥13.5；峰价 ¥0.3 / ¥9 / ¥27。美元 $0.022 / $0.66 / $1.98，峰价翻倍。
- **数据**：Host 侧 `usageBilling` 会话投影逐条折叠 `assistant/message` 与 `assistant/attempt` 的 usage（模型取自消息来源或请求头）；该投影参与会话摘要，客户端用自己的价目表算钱。子代理按 DSH 的 `subagent` 父链在 Host 侧汇总，结果只在本机同源传输，不上传、不新增模型请求。
- **升级提示**：插件不声明 `engines.dsh`；修改后由插件管理器重载生效，无需手工重启 DSH。
- **修改单价**：编辑 `client.js` 顶部的 `PRICES`（按模型 → 货币 → 峰/谷）。
- **停用**：插件管理里停用即恢复内置弹窗。

## English

Estimates RMB or USD cost in the composer's **Token usage** dialog from the model each request actually used and the peak/off-peak window its completion fell in.

- **Where**: the total-token pill below the message box, left of the context ring (for example `5.5M tok · Cache hit 99%`). It opens the familiar Token usage dialog with a cost column.
- **Heading**: session token total, total cost, and the `¥/$` switch; the amount follows the token count with no equals sign.
- **Rows**: Uncached input, Cached input (and Cache write when present), and Output each show their cost; Cache hit keeps only its percentage.
- **Peak/off-peak split**: the dialog footer shows `Peak ¥x · Off-peak ¥y` so a session that crosses a boundary is auditable.
- **Sidebar Session cost**: every Session-list row shows its estimated spend after the time label (for example `¥0.42`), so the most expensive conversation is visible without opening anything; the row's hover card shows the full hint. The base figure rides the projection's list summary, and the plugin's own same-origin endpoint adds subagent spend; no model requests are sent and nothing is uploaded. Sessions whose log predates the projection have no cached state and stay blank rather than showing ¥0.
- **Cold-Session warming**: a startup pass **read-only** opens stored Sessions that have no `usageBilling` row (or a stale/older one) and writes the checkpoint, so history shows an amount without being opened first; it takes no write handle and does not rewrite Session logs. Later starts only fill missing or stale rows.
- **Forks are not double-billed**: a forked Session replays its parent's prefix, and those attempts belong to the parent. `init` records the inherited count and the fold skips exactly that many events, so the child pays only for its own requests.
- **Subagents are included in the parent**: Sessions with `origin: 'subagent'` (at any depth) contribute to their parent conversation's sidebar cost and token usage dialog. Their projection also skips the inherited prefix, so parent history is not billed twice. Ordinary forks and side chats remain independent.
- **Scope**: only subagents with a local Session and `usageBilling` projection are aggregated; external backends (`mode: 'external'`) have no local usage and are not part of this estimate.
- **Peak**: Beijing time Mon–Fri 09:00–12:00 and 14:00–18:00; everything else, including weekends, is off-peak. Published 2025–2026 Chinese statutory holidays are excluded; update `CHINA_HOLIDAYS` for a new year.
- **Unknown models**: models without a built-in price are estimated with `deepseek-flash`, and the dialog and sidebar hover card say so instead of claiming the model's own rates.
- **Attribution**: each model call is classified by its completion time and priced with the model that actually served it; switching models or crossing 12:00 / 14:00 / 18:00 is priced per request.
- **Prices** (per 1M tokens, peak = 2 × off-peak):
  - `deepseek-flash`: off-peak cache hit ¥0.02 / uncached ¥1 / output ¥4; peak ¥0.04 / ¥2 / ¥8. USD $0.003 / $0.15 / $0.6, doubled at peak.
  - `deepseek-v4-pro`: off-peak ¥0.15 / ¥4.5 / ¥13.5; peak ¥0.3 / ¥9 / ¥27. USD $0.022 / $0.66 / $1.98, doubled at peak.
- **Data**: the Host-side `usageBilling` session projection folds each `assistant/message` and `assistant/attempt` usage (model from the message source or request header); the client applies its price tables. Subagents are aggregated on the Host along DSH `subagent` parent links and transferred only over the local same-origin endpoint; nothing is uploaded and no model requests are added.
- **Upgrade note**: the plugin declares no `engines.dsh`; reload it through the plugin manager after a change—no manual DSH restart is required.
- **Change prices**: edit `PRICES` at the top of `client.js` (model → currency → peak/off-peak).
- **Disable**: turn the plugin off in the plugin manager to restore the built-in dialog.
