# 大肥鱼桌宠（whale-pet）

一个在 Windows 桌面上显示大肥鱼（鲸鱼娘）的 DSH 插件。当前是 **0.5.2**，重点是第三轮 B 组：让桌宠用状态气泡和任务提醒实时呈现 DSH 的各种状态。

## 当前功能

- **桌面置顶桌宠**：由 Host 半侧启动一个小型 WPF 透明置顶窗口，脱离 DSH 页面，独立存在。
- **尺寸与边界**：中档展示图 102 × 136 DIP；拖动全程有边界判定，单屏限制在工作区内，多屏限制在虚拟桌面内。
- **三视图切换 + 拖动转身**：左右拖动时按拖动方向显示侧面，松手恢复拖动前朝向；双击按正面 → 侧面 → 背面 → 正面循环，不触发单击气泡。「外观」中可关闭「拖动时转向」。
- **尺寸档位 / 滚轮缩放**：小（0.75×）/ 中（1×）/ 大（1.4×）；设置「外观」里选中，或在桌宠上按住 `Ctrl` 滚轮切换。缩放保持底部中心锚点并夹回屏幕边界。
- **本地台词**：单击随机台词、连点回应、拖动开始/结束、复位、按时段问候、空闲主动碎碎念。「互动」中可关闭主动碎碎念。全部本地，不联网、不调用模型。
- **DSH 实时状态（B 组）**：
  - **工作状态气泡**：思考中、调用工具（按工具类型显示翻文件/改东西/跑命令/查资料等）、工具出错重试、用户消息等状态都会出现在桌宠头顶。
  - **等待确认**：需要你批准某个操作（`approval/asked`）或回答问题（`ask_user_question`，包括 timed 问题）时，桌宠显示醒目的等待提醒，并保持到你批准/回答或任务结束。
  - **任务完成 / 出错 / 卡住 / 达到输出上限 / 中断**：对应状态用不同颜色和文案提醒；完成与出错类提醒显示约 7–12 秒，等待类提醒保持到状态解除。
  - **点击提醒回到会话**：提醒气泡可点击；点击后宿主读取短期的 focus 请求，恢复并前置 DSH 窗口，再通过公开的 `uiWorkspace.openSession(sessionId)` 切到对应会话。普通工作状态气泡和本地台词气泡仍可穿透鼠标。
  - **多会话提示**：同时跟踪多个顶层 DSH 会话；优先显示最近有状态更新的会话，多会话运行时附带「N 个会话在跑 / M 项待确认」。子代理（subagent）不抢主会话气泡。这里没有读取 DSH 页面的焦点，所以「最近活动」不等于当前正在看的会话。
  - **完全本机**：只读 DSH 的会话/代理事件与内置投影，不额外调用模型、不联网、不写会话日志。
- **全屏自动隐藏**：前台应用覆盖整个显示器（全屏视频、游戏、演示）时自动隐藏桌宠，结束全屏后恢复；「DSH 联动」里可关闭。
- **系统托盘图标**：左键显示/隐藏桌宠，右键有「显示 / 隐藏大肥鱼」「回到右下角」「打开设置」「退出桌宠」。
- **设置**：独立 WPF 面板与 DSH 设置左侧「大肥鱼桌宠」共享状态。DSH 联动页包含「工作状态提示」「任务提醒」「全屏时自动隐藏」三个开关；原来的 DSH 联动占位已变成真实设置。
- **右键菜单**：深色圆角面板：回到右下角、锁定位置、待机微动效、再说一句、设置…、关于大肥鱼…、退出桌宠。
- **关于与署名**：上善无形、ZipZipPipe、1190fasheqi/dafeiyu-pet、CC BY-NC-SA 4.0、代码 MIT 与声明；可点击的作者/来源/许可链接和「复制署名」按钮。

## DSH 状态桥数据

Host 将实时快照写入 `$DSH_HOME\whale-pet\status.json`（默认 `C:\Users\<用户名>\.dsh\whale-pet\status.json`），WPF 约每 280ms 读取一次，只有 revision 变化才应用：

```json
{
  "version": 1,
  "revision": 12,
  "available": true,
  "runningCount": 1,
  "waitingCount": 0,
  "sessionCount": 2,
  "stateBubble": {
    "key": "state:8:1:0",
    "text": "跑一下命令…",
    "tone": "working",
    "ttlMs": 4500,
    "clickable": false,
    "sessionId": "…",
    "title": "…"
  },
  "alert": null
}
```

`alert` 是更高优先级的通知，例如 `waiting-approval`、`waiting-question`、`done`、`error`、`blocked`、`limit`、`interrupted`。点击可交互的提醒气泡会写入同目录的 `focus-request.json`；Host 读取后让 DSH 网页客户端的同一插件轮询 `/whale-pet/commands` 并调用公开客户端服务打开对应会话。该 focus 命令约 15 秒后过期。

共享设置文件 `window-state.json` 当前 version 4，新增 `dshStatusEnabled / dshNotifyEnabled / autoHideFullscreen`；前端设置接口 `/whale-pet/settings` 同样接受这三个布尔字段。旧的 version 2/3 状态文件缺字段时全部默认开启。

## 当前不包含

AI 对话、人格系统、长期记忆、语音、屏幕感知、真实帧动画；设置中仍标记「即将推出」的项目（自动散步、番茄钟与提醒、勿扰 / 安静时段）尚未实现。桌面宠物只在 Windows 上运行（Windows PowerShell 5.1 + WPF）。

- 独立设置面板与右键菜单按当前深色主题的 DSH 样式制作；浅色主题暂不自动切换。托盘右键菜单使用系统托盘原生样式。
- 独立 WPF 设置面板、托盘菜单和桌宠气泡目前只有中文文案；DSH 原生设置页支持中英切换。
- 全屏检测只看前台窗口是否覆盖其所在显示器；若应用只占满工作区（未覆盖任务栏）不会被判定为全屏。

## 目录

```text
whale-pet/
├─ package.json
├─ cordis.patch.yml
├─ dsh-bridge.js                    # DSH 会话/代理事件 → 桌宠状态快照；focus 命令
├─ index.js                         # 启动/清理桌宠窗口、设置 API、状态桥与 /whale-pet/commands
├─ client.js                        # DSH 设置页 section；轮询 focus 命令并调用 openSession
├─ runtime/whale-pet-window.ps1     # WPF 桌宠窗口：交互、气泡、三视图、缩放、状态与全屏隐藏
├─ runtime/whale-pet-settings.ps1   # WPF 独立设置面板
├─ runtime/whale-pet-tray.ps1       # 系统托盘图标与菜单
├─ locale/                          # 中英文插件标题与描述
├─ icon.svg                         # 原创插件图标
└─ assets/character/                # 形象图片、许可与署名
```

## 许可与署名

- 插件代码：MIT。
- 角色形象素材：来自 [1190fasheqi/dafeiyu-pet](https://github.com/1190fasheqi/dafeiyu-pet)，仓库声明 MIT；角色原作 **上善无形**、DeepSeek 女仆鲸鱼娘二次设计 **ZipZipPipe**，角色形象按 **CC BY-NC-SA 4.0** 署名、非商业、相同方式共享。
- 完整来源、署名和许可见 `assets/character/ATTRIBUTION.md`；上游 MIT 许可文本见 `assets/character/LICENSE-dafeiyu-pet.txt`。
- 本项目是非官方同人作品，与 DeepSeek 无关联；不售卖、不带货、不接广告、不以任何形式牟利。
