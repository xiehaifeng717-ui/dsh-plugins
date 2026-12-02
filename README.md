# DSH Plugins

我的 DeepSeek Harness（DSH）插件仓库，统一管理、统一发布。

> 所有插件都只通过 GitHub 分发，不发布到 npm。

## 插件列表

| 插件 | 版本 | 功能 | 安装标识 |
|---|---|---|---|
| [usage-billing](packages/usage-billing) | 2.0.0 | 输入框 Token 用量弹窗里的峰谷计价（RMB / USD） | `github:xiehaifeng717-ui/dsh-plugins#path:/packages/usage-billing` |
| [dsh-calendar](packages/dsh-calendar) | 1.6.7 | 日历 + 滚动 365 天 Token 活动热力图（含账户级 Platform 用量） | `github:xiehaifeng717-ui/dsh-plugins#path:/packages/dsh-calendar` |

## 安装

### 方式一：桌面版插件页

1. 侧栏打开 **插件**
2. 点 **添加插件**
3. 粘贴对应插件的「安装标识」，例如：

```
github:xiehaifeng717-ui/dsh-plugins#path:/packages/usage-billing
```

4. 安装完成后启用插件，重启一次 DSH

### 方式二：命令行

```bash
dsh plugin --profile desktop add "github:xiehaifeng717-ui/dsh-plugins#path:/packages/usage-billing"
```

Web 版把 `desktop` 换成自己的 profile 名。注意 `#` 后面的内容要加引号，否则会被 shell 当成注释。

### 要求

- DSH **0.2.2-rc.5**（各插件在 `package.json` 的 `engines.dsh` 里声明）
- 仓库必须保持 **public**，私有仓库直装需要额外的 GitHub token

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
- 每个插件的 `package.json` 必须包含 `engines.dsh`、`license`、`repository.directory`
- 不使用 `workspace:*` 依赖，保证 GitHub 直装可用
- 提交信息用 `feat(<插件>): ...` / `fix(<插件>): ...`
- 每个插件独立打 tag，格式 `<插件名>-v<版本>`，例如 `dsh-calendar-v1.6.7`

## License

各插件包内各自声明，默认 MIT。
