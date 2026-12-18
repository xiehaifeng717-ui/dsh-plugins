# DSH Plugins

我的 DeepSeek Harness（DSH）插件仓库，统一管理、统一发布。

> 所有插件都只通过 GitHub 分发，不发布到 npm。

## 插件列表

| 插件 | 版本 | 功能 | 安装标识 |
|---|---|---|---|
| [office-studio](packages/office-studio) | 0.2.2 | 会话**右侧栏**的文档制作台：填需求 → 当前会话的 agent 用 office 技能生成 Word/Excel/PowerPoint/Markdown → 内嵌预览 → 导出时选路径 | `github:xiehaifeng717-ui/dsh-plugins#path:/packages/office-studio` |
| [usage-billing](packages/usage-billing) | 2.5.0 | 输入框 Token 用量弹窗的峰谷计价（RMB / USD）、侧栏每个会话的花费徽标，以及手机端峰谷计费扩展页（手机查看需先安装配套的 [AI-HUB 移动端插件](#手机端配套插件ai-hub)） | `github:xiehaifeng717-ui/dsh-plugins#path:/packages/usage-billing` |
| [dsh-mobile-auto-review](packages/dsh-mobile-auto-review) | 0.1.2 | 给 AI-HUB 手机扩展页的「自动审查」一键开关：切换某条已打开对话的内置 Auto review 权限，自动审查仍由电脑上的 DSH 执行（需先安装配套的 [AI-HUB 移动端插件](#手机端配套插件ai-hub)） | `github:xiehaifeng717-ui/dsh-plugins#path:/packages/dsh-mobile-auto-review` |
| [dsh-calendar](packages/dsh-calendar) | 1.6.10 | 日历 + 滚动 365 天 Token 活动热力图（含账户级 Platform 用量） | `github:xiehaifeng717-ui/dsh-plugins#path:/packages/dsh-calendar` |
| [disk-cleaner](packages/disk-cleaner) | 0.1.3 | 右侧栏磁盘清理：只读扫描大文件，授权 + 二次确认后移动或永久删除；透明面板、无 agent 工具 | `github:xiehaifeng717-ui/dsh-plugins#path:/packages/disk-cleaner` |
| [whale-pet](packages/whale-pet) | 0.7.0 | Windows 桌面大肥鱼（鲸鱼娘）桌宠：三视图拖动转身、拖拽惯性/落地 Q 弹/摇晃头晕、三档缩放、本地台词、自动散步、安静时段、番茄钟/喝水/整点提醒、眨眼/歪头/打盹/坐下/摸头/边缘探头、生日与节日彩蛋、DSH 状态气泡与任务提醒、本机任务提示音、点击提醒回到会话、全屏自动隐藏 | `github:xiehaifeng717-ui/dsh-plugins#path:/packages/whale-pet` |
| [embedded-encyclopedia](packages/embedded-encyclopedia) | 0.3.0 | DSH 主面板内的全屏玻璃风格「嵌入式百科」：38 条科普词条（附引用、来源与核验记录）、16 家代表公司档案、7 个技术雷达证据简报；GPIO/中断/定时器/DMA、ADC/低功耗、FreeRTOS 调度与看门狗 4 个词条标题右侧可跳转到全 C 语言示例代码页（8 个示例，带语法着色与关键点）；学习路径视图仍为规划中 | `github:xiehaifeng717-ui/dsh-plugins#path:/packages/embedded-encyclopedia` |

## 安装

### 方式一：桌面版插件页

1. 侧栏打开 **插件**
2. 点 **添加插件**
3. 粘贴对应插件的「安装标识」，例如：

```
github:xiehaifeng717-ui/dsh-plugins#path:/packages/usage-billing
```

4. 安装完成后启用插件；由插件管理器重载该 bundle，客户端刷新页面即可。若 DSH 明确返回 `restart-required`，再按提示重启。

### 方式二：命令行

```bash
dsh plugin --profile desktop add "github:xiehaifeng717-ui/dsh-plugins#path:/packages/usage-billing"
```

Web 版把 `desktop` 换成自己的 profile 名。注意 `#` 后面的内容要加引号，否则会被 shell 当成注释。

### 要求

- DSH **0.3.0-rc.2** 或更新版本（当前测试版本）。
- 本仓库插件**故意不声明 `engines.dsh`**：声明任何版本范围都会在下一次 DSH 升级（尤其是 alpha/rc）时把插件整批拦下。没有该声明时 DSH 允许插件在任何版本加载，插件内部用能力检测适配 API 变化。
- 升级 DSH 后先跑一次兼容检查，确认没有把版本门禁加回来：

```bash
node scripts/check-dsh-compat.mjs
```

- 仓库必须保持 **public**，私有仓库直装需要额外的 GitHub token

## 手机端配套插件（AI-HUB）

本仓库里的手机扩展页（`usage-billing` 的 **峰谷计费**、`dsh-mobile-auto-review` 的 **自动审查开关**）本身不能单独连接电脑，手机使用前都需要安装并配对下面这套移动端插件 / App：

- **电脑端插件**：`dsh-mobile-plugin`（AI-HUB 移动端插件）
  - GitHub：[WNLUO/dsh-mobile-plugin](https://github.com/WNLUO/dsh-mobile-plugin)
  - npm：[dsh-mobile-plugin](https://www.npmjs.com/package/dsh-mobile-plugin)
  - 安装：DSH → **设置 → 插件** → 搜索并安装 `dsh-mobile-plugin`；然后打开 **设置 → 移动端 → 打开配置页面** 生成配对二维码
- **手机端 App**：AI-HUB（DSH 手机 App）
  - 安卓：[ai-hub.wnluo.com/android](https://ai-hub.wnluo.com/android/)
  - iOS：[ai-hub.wnluo.com/ios](https://ai-hub.wnluo.com/ios)
  - 鸿蒙内测：[下载最新版](https://app.wnluo.com/api/public/harmony/download-latest)
  - 配对：手机打开 AI-HUB → **添加设备** → 扫描电脑上的配对二维码

配对完成后，在手机 AI-HUB 的 **设置 → 扩展 →「可安装」** 下拉刷新，安装对应扩展（`usage-billing` 的 **峰谷计费** 或 `dsh-mobile-auto-review` 的 **自动审查开关**），再从右侧栏入口打开。`dsh-mobile-auto-review` 还需要电脑端已启用 DSH 内置的 `@deepseek-ai/dsh-experimental-auto-review`。只使用桌面功能的用户不需要安装这套移动端插件。

## 仓库结构

```
dsh-plugins/
├─ packages/
│  ├─ usage-billing/         # 峰谷计价
│  │  ├─ index.js            # Host 半边
│  │  ├─ client.js           # 浏览器半边
│  │  ├─ cordis.patch.yml    # bundle patch
│  │  ├─ package.json
│  │  ├─ locale/
│  │  └─ README.md
│  ├─ dsh-mobile-auto-review/ # 手机端自动审查开关
│  ├─ dsh-calendar/          # 日历 + Token 活动
│  └─ ...
├─ pnpm-workspace.yaml
├─ package.json              # 仓库根，private，不发布
└─ README.md
```

每个插件是一个**独立的包**，拥有自己的版本号、依赖和发布节奏；仓库只负责统一管理源码。

## 本地开发

开发时不需要发布，直接把包链接进 profile：

```bash
dsh plugin --profile desktop add link:/e/dsh/dsh_workspace/dsh-plugins/packages/dsh-calendar
```

改完代码刷新 DSH 页面即可（Host 半边改动需要重载插件）。

## 约定

- 包名统一为 `@xiehaifeng717-ui/<插件名>`
- 每个插件的 `package.json` 必须包含 `license`、`repository.directory`；**不要写 `engines.dsh`**（见「要求」与 `scripts/check-dsh-compat.mjs`）
- 不使用 `workspace:*` 依赖，保证 GitHub 直装可用
- 提交信息用 `feat(<插件>): ...` / `fix(<插件>): ...`
- 每个插件独立打 tag，格式 `<插件名>-v<版本>`，例如 `dsh-calendar-v1.6.10`

## 新插件开工检查清单

一个插件有**三处身份必须完全一致**，少改一处就会出现「插件页显示已启用、界面却不出现」——这是本项目踩过两次的坑。

| 位置 | 字段 | 说明 |
|---|---|---|
| 1 | `package.json` 的 `name` | 包名，也是 DSH 的插件单位 |
| 2 | `cordis.patch.yml` 的 bundle 行 `name` | 加载器按这个名字去 `node_modules` 解析，对不上就加载不到 |
| 3 | `client.js` 的 `window.__ModuleLoader__.load({ id })` | 浏览器端按包名查 factory；对不上会报 `loaded without registering "…"`，表现为 Host 正常、界面缺失 |

改名或新建包时，先 `grep -r '@local/' packages/` 确认没有漏网的旧名字。

### 目录骨架

新包至少要包含：`package.json`、`cordis.patch.yml`、`index.js`（Host 半边）、`client.js`（浏览器半边）、`locale/zh.json`、`locale/en.json`、`icon.svg`、`README.md`。

`package.json` 里这几段不能少（**没有** `engines`）：

```json
{
  "private": true,
  "repository": { "type": "git", "url": "https://github.com/xiehaifeng717-ui/dsh-plugins.git", "directory": "packages/<插件名>" },
  "dsh": {
    "bundle": { "patch": "./cordis.patch.yml" },
    "client": { "platform": "web", "immediately": true, "inject": ["<依赖的客户端包>"] }
  }
}
```

`private: true` 防止误发 npm；`files` 里列出的文件才会被打进 `pnpm pack` 的 tarball。

### 检查顺序

1. **语法**：`node --check index.js && node --check client.js`
2. **JSON/YAML**：`node -e "JSON.parse(require('fs').readFileSync('package.json'))"`，locale 两个文件同样
3. **三处同名**：见上面的表
4. **装进 profile**：`plugin_manager install_bundle` 或插件页「添加插件」填 `link:<绝对路径>`
5. **Host 半边**：`list_plugins` 里对应行的 `fiberPhase` 必须是 `active`
6. **客户端半边**：刷新窗口看界面；字段拿不到时先确认投影是否声明了 `summary: false`（声明了就不会出现在会话列表行里）
7. **改动生效**：`client.js` 改动刷新即可；`index.js` 改动要禁用再启用该插件行

## License

各插件包内各自声明，默认 MIT。
