# 手机自动审查开关 / Phone Auto review switch

中文 · v0.1.2

给 AI-HUB 手机扩展页用的「自动审查」一键开关。

它在电脑上调用 DSH 内置的 Auto review 权限预设，在手机上提供一个按钮：点一下把**某一条当前已打开的对话**切到「自动审查」，再点一下退出。自动审查本身仍由电脑上的 DSH 和已启用的 `@deepseek-ai/dsh-experimental-auto-review` 执行。

## 前置：AI-HUB 移动端插件（先装这个）

本包只提供「自动审查开关」的手机扩展页和电脑端宿主动作，不包含手机配对或远程连接。要用手机操作，请先安装并配对下面这套移动端插件 / App：

- **电脑端插件**：`dsh-mobile-plugin`（AI-HUB 移动端插件）
  - GitHub：[WNLUO/dsh-mobile-plugin](https://github.com/WNLUO/dsh-mobile-plugin)
  - npm：[dsh-mobile-plugin](https://www.npmjs.com/package/dsh-mobile-plugin)
  - 安装：DSH → **设置 → 插件** → 搜索 `dsh-mobile-plugin` 安装并启用；然后打开 **设置 → 移动端 → 打开配置页面** 生成配对二维码
- **手机端 App**：AI-HUB（DSH 手机 App）
  - 安卓：[ai-hub.wnluo.com/android](https://ai-hub.wnluo.com/android/)
  - iOS：[ai-hub.wnluo.com/ios](https://ai-hub.wnluo.com/ios)
  - 鸿蒙内测：[下载最新版](https://app.wnluo.com/api/public/harmony/download-latest)
  - 配对：手机打开 AI-HUB → **添加设备** → 扫描电脑上的配对二维码
- **电脑端内置功能**：还需要在 DSH 插件页确认内置的 `@deepseek-ai/dsh-experimental-auto-review`（通常显示为「自动授权审查」）已启用，否则开关会提示自动审查不可用。

只使用桌面端 DSH 时不需要安装本插件和移动端插件。

## 安装本插件

仓库安装标识：

```text
github:xiehaifeng717-ui/dsh-plugins#path:/packages/dsh-mobile-auto-review
```

在电脑 DSH 的 **设置 → 插件 → 添加插件** 里粘贴上面的标识，安装并启用即可；也可以命令行安装：

```bash
dsh plugin --profile desktop add "github:xiehaifeng717-ui/dsh-plugins#path:/packages/dsh-mobile-auto-review"
```

## 手机上怎么用

1. 先确认电脑上的 DSH 正在运行，内置「自动授权审查」插件和 `dsh-mobile-plugin` 都已启用。
2. 在 AI-HUB 里进入 **设置 → 扩展 →「可安装」**，下拉刷新，找到 **自动审查开关** 并安装。
3. 打开它。可以从扩展页打开；如果界面右栏出现「自动审查」，也可以从那里进入。
4. 如果是从对话里的扩展卡进入，页面会直接显示那条对话；否则页面会列出电脑上当前载入的对话，选择要操作的那一条。
5. 点 **开启自动审查**。按钮会变成「关闭自动审查」，当前权限显示为「自动审查」。

注意：

- 只对所选的那一条**正在电脑上打开的**对话生效；新对话不会自动继承，需要在手机上再点一次。
- 列表只列出电脑上当前载入、且已有聊天内容的对话；还没发过消息的空对话会隐藏，不再显示成「未命名对话」。从空对话本身进来时仍可操作它的开关。
- 开启后每次工具调用都会额外请求一次当前模型做复核，可能误判，也会额外消耗 token。被拒绝的调用会转成审批卡。
- 关闭时会尽量恢复开启前的权限；如果电脑端插件重启过、记不得之前是什么，就恢复为电脑上配置的默认权限。
- 手机只是开关，审查和工具执行都在电脑上。电脑关机、DSH 没运行或没有连上电脑时用不了。
- 电脑上的 DSH 重启后会自动等移动端插件就绪再重新注册两个动作，不需要再手动关闭/开启本插件。
- 页面不会自己联网、不会读取文件或凭据；它只通过 AI-HUB 的扩展 bridge 调下面两个电脑侧动作。

## 电脑侧动作

扩展 slug：`xiehaifeng717-ui.dsh-mobile-auto-review.auto-review`。

| 动作 | 参数 | 作用 |
| --- | --- | --- |
| `listSessions` | `{}` 或 `{ sessionId }` | 返回当前已载入的根对话、各自权限和 `auto` 是否可用 |
| `setAutoReview` | `{ sessionId, enabled }` | 把一条已载入的对话切到 `auto`，或恢复为开启前的预设（未知时为默认预设） |

只有该扩展的页面能通过宿主的 `dshMobileHostActions` 白名单调用它们。宿主仍然按 `dsh-mobile-plugin` 原有的设备权限与动作白名单校验。

## 开发与自检

在 `packages/dsh-mobile-auto-review` 目录运行：

```powershell
node test/auto-review-switch.test.mjs
```

测试用假的权限与会话服务验证开关状态机：开启、关闭、恢复原权限、没有 Auto 集成时的报错、指定对话不存在时的报错。
