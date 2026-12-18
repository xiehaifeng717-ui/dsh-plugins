# Token 峰谷计费插件 2.5.0 · 安装说明

一个 DSH profile 插件：在输入框下方的「Token 用量」弹窗里，按**每次请求实际使用的模型**和**请求完成时的峰谷时段**换算成人民币，并用一个小开关切换到美元。它会**替换**内置的用量胶囊（id `usage`，priority 更低），所以看起来仍是一个胶囊，只是弹窗里多了费用列和「峰时 / 谷时」拆分。

- 测试环境：DSH Desktop 0.3.0-rc.2（前端同版本）；不声明 `engines.dsh`，后续 DSH 升级不会被版本门禁拦下
- 依赖：DSH 客户端提供 `conversation.composer.dock` 槽位；Host 侧有 `sessionProjections` 服务。新投影缺失时会退回旧 `tokenUsage` 的单时段估算
- 峰时：北京时间周一至周五 09:00–12:00、14:00–18:00；其余时段（含周末）为谷时。已内置 2025–2026 年中国法定节假日
- 单价（每百万 token，峰价 = 谷价 × 2）：
  - `deepseek-flash`：谷价 命中 ¥0.02 / 未缓存 ¥1 / 输出 ¥4；峰价 ¥0.04 / ¥2 / ¥8；美元 $0.003 / $0.15 / $0.6，峰价翻倍
  - `deepseek-v4-pro`：谷价 命中 ¥0.15 / 未缓存 ¥4.5 / 输出 ¥13.5；峰价 ¥0.3 / ¥9 / ¥27；美元 $0.022 / $0.66 / $1.98，峰价翻倍
- 功能：输入框胶囊的模型/峰谷计价弹窗 + 侧栏会话花费徽标（悬停会话行显示完整说明）；未内置价目模型按 `deepseek-flash` 估算并明确提示
- 子代理：`origin: 'subagent'` 的子代理（含多层）递归计入所属父会话，普通 fork 与 side 对话保持独立
- 数据：Host 新增 `usageBilling` 会话投影，逐条折叠 `assistant/message` 与 `assistant/attempt` 的 usage、完成时间和请求模型；客户端只读投影并用自己的价目表算钱。本包同时附带手机扩展页（`extensions/billing2/`），通过 `GET /api/usage-billing/summary` 读取同一套子树汇总。不联网、不新增模型请求

## 安装（两种方式任选）

### 方式 A：在 DSH 界面里装

1. 把压缩包解压到任意目录，得到 `usage-billing` 文件夹。
2. 打开 DSH → **设置 → 插件** → 右上角 **添加插件** → **从本地目录安装**。
3. 选择解压出来的 `usage-billing` 文件夹（不是压缩包）。
4. 安装完成后确认插件已启用；插件管理器会重载该 bundle，客户端刷新页面即可看到。

### 方式 B：让 DSH 自己装（交给 agent）

解压后，直接对 DSH 说：

> 把 `<解压目录>\usage-billing` 这个本地目录作为 bundle 安装到当前 profile，然后确认它已启用。

DSH 会调用 `plugin_manager` 的 `install_bundle`，目标填这个**目录的绝对路径**。安装后确认插件已启用；如果提示需要重启，按 DSH 的提示处理。

## 手机扩展页（可选，需先装 AI-HUB 移动端插件）

本包 `extensions/billing2/` 里的「峰谷计费」是给 **AI-HUB 手机 App** 用的扩展页，本身不能独立连接电脑。要用手机查看费用，请先安装并配对配套的移动端插件：

- **电脑端插件**：`dsh-mobile-plugin`（AI-HUB 移动端插件）
  - GitHub：[https://github.com/WNLUO/dsh-mobile-plugin](https://github.com/WNLUO/dsh-mobile-plugin)
  - npm：[https://www.npmjs.com/package/dsh-mobile-plugin](https://www.npmjs.com/package/dsh-mobile-plugin)
- **手机端 App**：AI-HUB
  - 安卓：[https://ai-hub.wnluo.com/android/](https://ai-hub.wnluo.com/android/)
  - iOS：[https://ai-hub.wnluo.com/ios](https://ai-hub.wnluo.com/ios)
  - 鸿蒙内测：[https://app.wnluo.com/api/public/harmony/download-latest](https://app.wnluo.com/api/public/harmony/download-latest)

步骤：

1. 在电脑的 DSH 里打开 **设置 → 插件**，搜索并安装 `dsh-mobile-plugin`，确认已启用。
2. 打开 **设置 → 移动端 → 打开配置页面**，生成配对二维码。
3. 在手机安装 AI-HUB App，打开后点 **添加设备**，扫描电脑上的二维码完成配对。
4. 回到本插件的安装：确认 `usage-billing` 已在电脑的 DSH 里启用。
5. 手机上打开 AI-HUB → **设置 → 扩展 →「可安装」** 下拉刷新，安装 **峰谷计费**，然后从右侧栏入口打开。

只使用桌面端的 Token 用量弹窗和侧栏花费徽标时，不需要安装移动端插件。

## 使用

- 位置：对话输入框下方、上下文占用百分比左侧的 token 胶囊（例如 `5.5M tok · 缓存命中 99%`）。
- 点开弹窗：标题行是总 token 与总费用；`未缓存输入`、`缓存读取`、`输出` 各行显示自己的费用；`缓存命中` 只显示百分比。
- 底部「峰时 ¥x · 谷时 ¥y」是跨时段会话的拆分；悬停总费用可看到参与计价的模型。
- 会话列表每行显示预计花费；悬停会话行时，悬停卡片显示完整说明。
- 费用右侧的 `¥/$` 开关切换整列货币。

## 改单价

编辑 `usage-billing/client.js` 顶部的 `PRICES`（结构：模型 → 货币 → `peak` / `offPeak` → 命中/未缓存/输出，单位是每百万 token），保存后重新加载页面/插件即可。

## 卸载

设置 → 插件 → 找到「Token 峰谷计费」→ 移除/停用。停用后恢复 DSH 内置的用量弹窗。

## 注意

- 这是 **profile 级**插件：装好后对这台 DSH 的所有 agent / 会话生效，不是只绑定某一个 agent preset。
- 计费按请求完成时间归属；流式输出过程中费用只在每次请求结束后更新，这与实际计费口径一致。
- 法定节假日表覆盖 2025–2026 年；新一年度的安排需要在 `index.js` 与 `client.js` 的 `CHINA_HOLIDAYS` 中补充。
- 如果 DSH 版本低于 0.3.0-rc.2，`usageBilling` 投影或槽位可能不匹配；安装前建议先确认版本。
