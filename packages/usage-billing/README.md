# Token 峰谷计费 / Peak/off-peak token billing

[English](#english) | 中文 · v2.1.0

## 中文

在输入框下方的「Token 用量」弹窗里，按**每次请求实际使用的模型**和**请求完成时的峰谷时段**估算人民币或美元费用。

- **位置**：对话输入框下方、上下文圆环左侧的 token 合计胶囊（例如 `5.5M tok · 缓存命中 99%`）。点开的是原来的「Token 用量」弹窗，现在多了一列费用。
- **标题行**：`Token 用量` 右侧依次是整段会话的 token 总数、总费用，以及 `¥/$` 开关；金额直接跟在 token 数后面，没有等号。
- **明细行**：`未缓存输入`、`缓存读取`（以及存在时的 `缓存写入`）、`输出` 各显示自己的费用；`缓存命中` 只显示百分比。
- **峰谷拆分**：弹窗底部显示「峰时 ¥x · 谷时 ¥y」，方便核对跨时段会话。
- **侧栏会话费用**：会话列表每一行的时间后面显示该会话的预计花费（例如 `¥0.42`），不用点开就能看出哪段对话最贵；鼠标悬停可看完整提示。数据来自同一个投影的列表摘要，不额外发任何请求。日志早于该投影的旧会话没有缓存，显示为空（不显示 ¥0）。
- **冷会话预热**：启动时一次性把缓存里没有 `usageBilling`（或版本较旧）的会话日志各读一遍补进缓存，所以历史会话不用先点开也会有金额；后续启动只补缺的行。
- **分叉不重复计费**：从某个会话 fork 出来的子会话会重放父会话的前缀，这些事件属于父会话的账，`init` 按继承条数跳过，子会话只算自己新增的请求。
- **峰时**：北京时间周一至周五 09:00–12:00、14:00–18:00；其余时段（含周末）为谷时。**法定节假日暂未排除**，按工作日计算。
- **按请求归属**：每次模型调用按**完成时间**归入峰/谷，按该请求的**实际模型**计价；同一会话切模型或跨 12:00 / 14:00 / 18:00 都会分别计算。
- **单价**（每百万 token，峰价 = 谷价 × 2）：
  - `deepseek-flash`：谷价 命中 ¥0.02 / 未缓存 ¥1 / 输出 ¥4；峰价 ¥0.04 / ¥2 / ¥8。美元 $0.003 / $0.15 / $0.6，峰价翻倍。
  - `deepseek-v4-pro`：谷价 命中 ¥0.15 / 未缓存 ¥4.5 / 输出 ¥13.5；峰价 ¥0.3 / ¥9 / ¥27。美元 $0.022 / $0.66 / $1.98，峰价翻倍。
- **数据**：Host 侧新增 `usageBilling` 会话投影，逐条折叠 `assistant/message` 的 usage 与请求头模型；该投影**参与会话摘要**（未声明 `summary: false`），所以侧栏每行都能廉价拿到它，客户端用自己的价目表算钱，不发送任何数据、不新增模型请求。
- **升级提示**：2.0 的投影在 Host 半边，升级后需要重启一次 DSH（或让插件行重新加载）才会出现；客户端可热更新。
- **修改单价**：编辑 `client.js` 顶部的 `PRICES`（按模型 → 货币 → 峰/谷）。
- **停用**：插件管理里停用即恢复内置弹窗。

## English

Estimates RMB or USD cost in the composer's **Token usage** dialog from the model each request actually used and the peak/off-peak window its completion fell in.

- **Where**: the total-token pill below the message box, left of the context ring (for example `5.5M tok · Cache hit 99%`). It opens the familiar Token usage dialog with a cost column.
- **Heading**: session token total, total cost, and the `¥/$` switch; the amount follows the token count with no equals sign.
- **Rows**: Uncached input, Cached input (and Cache write when present), and Output each show their cost; Cache hit keeps only its percentage.
- **Peak/off-peak split**: the dialog footer shows `Peak ¥x · Off-peak ¥y` so a session that crosses a boundary is auditable.
- **Sidebar Session cost**: every Session-list row shows its estimated spend after the time label (for example `¥0.42`), so the most expensive conversation is visible without opening anything; hover for the full hint. The figure rides the same projection's list summary and adds no request. Sessions whose log predates the projection have no cached state and stay blank rather than showing ¥0.
- **Cold-Session warming**: one startup pass folds every stored log that has no `usageBilling` row (or an older one) into the projection cache, so history shows an amount without being opened first; later starts only fill the gaps.
- **Forks are not double-billed**: a forked Session replays its parent's prefix, and those attempts belong to the parent. `init` records the inherited count and the fold skips exactly that many events, so the child pays only for its own requests.
- **Peak**: Beijing time Mon–Fri 09:00–12:00 and 14:00–18:00; everything else, including weekends, is off-peak. Chinese statutory holidays are **not excluded yet**, so a weekday holiday is priced as peak.
- **Attribution**: each model call is classified by its completion time and priced with the model that actually served it; switching models or crossing 12:00 / 14:00 / 18:00 is priced per request.
- **Prices** (per 1M tokens, peak = 2 × off-peak):
  - `deepseek-flash`: off-peak cache hit ¥0.02 / uncached ¥1 / output ¥4; peak ¥0.04 / ¥2 / ¥8. USD $0.003 / $0.15 / $0.6, doubled at peak.
  - `deepseek-v4-pro`: off-peak ¥0.15 / ¥4.5 / ¥13.5; peak ¥0.3 / ¥9 / ¥27. USD $0.022 / $0.66 / $1.98, doubled at peak.
- **Data**: a new Host-side `usageBilling` session projection folds each `assistant/message` usage with its completion time and request model; the client only reads that view and applies its price tables. No data leaves the browser and no model requests are added.
- **Upgrade note**: the v2 projection lives in the Host half, so DSH must restart once (or the plugin row must reload) before it appears; the client can hot-reload.
- **Change prices**: edit `PRICES` at the top of `client.js` (model → currency → peak/off-peak).
- **Disable**: turn the plugin off in the plugin manager to restore the built-in dialog.
