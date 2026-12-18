# 日历与 Token 活动 / Calendar and Token activity

[English](#english) | 中文

## 中文

### 日历

在对话输入框下方、缓存命中率右侧加一个小日历图标。点开它会显示 **2025–2050** 的公历月历，可以翻月、翻年，或跳回今天。

- **点选日期**：点任意一天后，底部「今天」右侧显示它相对今天的天数（例如 `4 天后`、`1 天前`）；选中今天或点「今天」会清空读数，只留下一个「今天」按钮。选中的日期有一个细蓝环。
- **显示 Token 消耗**：日历顶部新增一个开关，默认关闭。打开后，每天的数字正下方会显示当天的 Token 用量（按当前界面语言紧凑显示），字号很小；账户读数完整时仅今天取账户与本机的较大值，历史日以账户为准，账户不可用才回退本机，切换月份时同步更新。
- **不加其他功能**：没有日程、提醒、节假日、农历；点选只显示相对天数，不保存任何数据。只显示公历。
- **位置**：输入框下方统计行里，`缓存命中` 右侧、上下文圆环左侧的一个 14px 日历图标。
- **范围**：2025 年 1 月到 2050 年 12 月；到达边界后对应的翻页按钮会禁用。
- **样式**：沿用 DSH 桌面端的菜单底色、圆角、阴影和文字层级；今天用淡蓝色圆点标出。

### Token 活动

左侧栏在「自动化任务」和「更多」之间新增 **Token 活动** 入口，打开是一页**最近 365 天**的每日 Token 热力图。

- **时间窗口**：从去年今天到今天的滚动 365 天（北京时间日期），不按自然年切换；页面右上角显示具体起止日期。
- **数据范围**：优先显示 **DeepSeek 平台账户的全量用量**，包含账号在其他设备、其他 API Key 上的消耗；未登录或平台不可用时回退到本机全部历史会话（含对话里的子代理会话）。
- **统计条**：累计 Token、活跃天数、单日峰值、最长连续；数量按万/亿显示（例如 `9656万 Token`、`1.3亿 Token`）。
- **热力图**：周一起始的滚动网格，日期格最小 13px（窄窗口可横向滚动，不再压成细条），小圆角矩形；颜色是**连续渐变**而不是分位分档：深度 = (当天 / 窗口最高) 的 0.6 次幂，所以 `1.2亿`、`5.1亿`、`7.1亿` 分别约 34%、82%、100%，不会再挤成同一种颜色。颜色从浅蓝 `#dbeafe` 平滑过渡到饱和深蓝 `#1e40af`（oklab 混合），低用量仍是浅蓝，最高处更深；今天有一圈描边。图例五格从空到深蓝。
- **提示**：悬停或键盘聚焦格子显示深色气泡 `年-月-日` + 紧凑 Token 数；方向键可在格子间移动；移开或失焦即消失。
- **账户数据**：Host 侧通过当前 DeepSeek 账户的 Platform 会话令牌读取 `usage/by_api_key/amount?start&end&tz=28800` 北京时区日桶（`PROMPT_TOKEN`、`PROMPT_CACHE_HIT_TOKEN`、`PROMPT_CACHE_MISS_TOKEN`、`RESPONSE_TOKEN`），暴露为 `/dsh-calendar/account-usage` 同源路由；令牌留在 Host，不进入客户端，也不写日志。请求带 `redirect: 'error'`，只对网络错误与 429/5xx 重试一次；401/403/40002/40003 会通知账户服务清除失效 grant。365 天拆成 13 个 30 天请求；某段失败返回 `partial` 与 `missingChunks`，页面会提示统计可能偏低，这种不完整结果只缓存 1 分钟。页面打开时拉取一次；**停留期间每分钟轻量重查一次（账号切换/登出可及时发现），每 10 分钟强制刷新一次**；失败时保留上次成功数据 60 秒并标记为 stale。
- **本机回退**：`tokenActivity` 会话投影逐条折叠 `assistant/message` / `assistant/attempt`，作为 Session 摘要随侧栏列表到达；Fork/种子继承的历史事件会跳过。Host 另把本机所有存活或持久化会话（含各级子代理）各自的投影汇总为每日总量，每个会话只计一次；不依赖客户端列表是否加载或显示子会话。冷会话启动时在后台**只读**打开缺缓存或缓存落后的会话并补 checkpoint，不占写句柄、不改写日志。
- **子代理范围**：只汇总有本机会话的子代理；外部执行后端（`mode: 'external'`）没有本地事件与用量。账户全量数据仍以 DeepSeek Platform 的账号统计为准。
- **尚未做**：每天/每周/累计的切换、农历、节假日、日程。

### 安装

把 `dsh-calendar` 目录作为本地 bundle 安装到当前 profile（设置 → 插件 → 从本地目录安装），或让 DSH 用 `plugin_manager` 安装。Host 侧新增了投影和账户用量路由，更新后由插件管理器重载插件行；打开 Token 活动页会自动拉取账户全量用量（首次约几秒，完整结果缓存 10 分钟），无需手动刷新页面。

### 卸载

插件管理里停用或移除即可。

## English

### Calendar

Adds a small calendar glyph below the composer, to the right of the cache-hit reading. It opens a **2025–2050** Gregorian month view with month/year navigation and a Today jump.

- **Pick a day**: clicking a date shows its distance from today at the right of the footer (`4 days later`, `1 day ago`); picking today or clicking Today clears the reading and leaves a single Today button. The selected date gets a thin blue ring.
- **Show token usage**: a switch at the top of the calendar, off by default. When on, each day number gets a tiny compact token amount directly underneath (formatted in the active UI language). When the account read is complete only today takes the larger of account and local readings; historical days use the account, and local Sessions are used only as a fallback.
- **Display only otherwise**: no events, reminders, holidays, lunar dates, or storage. Selecting a date only changes the relative-day reading.
- **Where**: in the composer stats row, between the cache-hit reading and the context ring.
- **Range**: January 2025 through December 2050; navigation clamps at both ends.
- **Style**: the desktop menu surface, radius, elevation, and label tiers; today is a soft blue dot.

### Token activity

A **Token activity** entry sits in the sidebar between Automations and More. It opens a **rolling last 365 days** daily token heatmap.

- **Window**: the last 365 days, ending today, not a calendar year; the exact range is shown at the top right.
- **Scope**: account-wide DeepSeek Platform usage first, covering other devices and API keys; falls back to local Sessions when signed out or offline, including subagent Sessions inside a conversation.
- **Stats**: total tokens, active days, peak day, and longest streak; counts use 万/亿-style compact units (for example `9656万 Token`, `1.3亿 Token`).
- **Heatmap**: a Monday-first rolling grid whose cells are at least 13px wide (the card scrolls horizontally on narrow widths instead of crushing them), small rounded rectangles. The color is a **continuous gradient**, not a quantile bucket: depth = (day / window peak) ^ 0.6, so `1.2亿`, `5.1亿`, and `7.1亿` land at roughly 34%, 82%, and 100% instead of sharing one top color. The blend runs from light blue `#dbeafe` to saturated deep blue `#1e40af` in oklab, so low-usage cells stay blue and only the peak gets very dark; today is ringed. The five-swatch legend runs from empty to deep blue.
- **Tooltip**: hovering or keyboard-focusing a cell shows a dark bubble with `YYYY-MM-DD` and compact tokens; arrow keys move between cells; moving away or blurring hides it.
- **Account data**: the Host reads the signed-in account's Platform `usage/by_api_key/amount?start&end&tz=28800` Beijing-day buckets (`PROMPT_TOKEN`, `PROMPT_CACHE_HIT_TOKEN`, `PROMPT_CACHE_MISS_TOKEN`, `RESPONSE_TOKEN`) and serves `/dsh-calendar/account-usage` as a same-origin route. The grant stays Host-side, never enters the client, and is never logged. Requests use `redirect: 'error'`; transient network/429/5xx failures retry once, while 401/403/40002/40003 notify the account service to clear the rejected grant. The 365-day window is read as 13 thirty-day chunks; a failed chunk returns `partial` with `missingChunks`, warns that totals may be low, and is cached for one minute. The page reads once when it opens, re-checks lightly every minute (so account switches/sign-outs are noticed), force-refreshes every ten minutes, and keeps the last good payload for 60 seconds marked stale on failure.
- **Local fallback**: the `tokenActivity` Session projection folds `assistant/message` / `assistant/attempt` usage into daily totals and rides the Session summary; inherited fork/seed history is skipped. The Host also sums the own projection of every live or stored local Session — including subagent Sessions at every depth — into one daily total, counting each Session once and never depending on whether the client list loaded or displays a child. Cold sessions are warmed into the projection cache **read-only** in the background (no write handle, no log rewrite).
- **Subagent scope**: only local Sessions can contribute; external backends (`mode: 'external'`) have no local events or usage. Account-wide data still follows DeepSeek Platform's account totals.
- **Not yet**: daily/weekly/cumulative toggle, lunar dates, holidays, or events.

Install the `dsh-calendar` directory as a local bundle (Settings → Plugins → Add plugin from local directory) or let DSH install it through `plugin_manager`. The Host now adds a projection and an account usage route, so reload the plugin row after updating; opening the Token activity page reads account-wide usage automatically (a few seconds on the first read, then cached for ten minutes).
