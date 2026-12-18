# 手机自动审查开关 0.1.2 · 安装说明

一个给 **AI-HUB 手机 App** 用的 DSH 扩展：在手机上用一个按钮开启或关闭某条已打开对话的内置「自动审查」权限。手机只是开关，审查和工具执行都在电脑上的 DSH 里完成。

## 前置条件

使用前需要电脑和手机两侧都准备好：

- **电脑端 AI-HUB 移动端插件**：在 DSH 的 **设置 → 插件** 里搜索并安装 `dsh-mobile-plugin`（AI-HUB 移动端插件）
  - GitHub：[https://github.com/WNLUO/dsh-mobile-plugin](https://github.com/WNLUO/dsh-mobile-plugin)
  - npm：[https://www.npmjs.com/package/dsh-mobile-plugin](https://www.npmjs.com/package/dsh-mobile-plugin)
- **手机端 App**：AI-HUB
  - 安卓：[https://ai-hub.wnluo.com/android/](https://ai-hub.wnluo.com/android/)
  - iOS：[https://ai-hub.wnluo.com/ios](https://ai-hub.wnluo.com/ios)
  - 鸿蒙内测：[https://app.wnluo.com/api/public/harmony/download-latest](https://app.wnluo.com/api/public/harmony/download-latest)
- **内置自动审查插件**：电脑端 DSH 里已启用的 `@deepseek-ai/dsh-experimental-auto-review`（通常显示为「自动授权审查」）

只使用桌面端 DSH 时不需要安装本插件和移动端插件。

## 安装步骤

1. 在电脑 DSH 里打开 **设置 → 移动端 → 打开配置页面**，生成配对二维码。
2. 在手机安装 AI-HUB App，打开后点 **添加设备**，扫描电脑上的二维码完成配对。
3. 在电脑 DSH 打开 **设置 → 插件 → 添加插件**，填入本插件的安装标识：

```text
github:xiehaifeng717-ui/dsh-plugins#path:/packages/dsh-mobile-auto-review
```

也可以命令行安装：

```bash
dsh plugin --profile desktop add "github:xiehaifeng717-ui/dsh-plugins#path:/packages/dsh-mobile-auto-review"
```

4. 确认 `dsh-mobile-auto-review` 和内置自动审查插件都已启用。
5. 在手机 AI-HUB 进入 **设置 → 扩展 →「可安装」**，下拉刷新，找到 **自动审查开关** 并安装，然后从扩展页或右侧栏入口打开。

## 使用与注意

- 开启后每次工具调用都会额外请求当前模型复核，可能误判并消耗额外 token。
- 只对所选的那一条**正在电脑上打开的**对话生效，不会改变新对话的默认权限。
- 关闭时会尽量恢复开启前的权限；如果电脑端插件重启后不记得原权限，则恢复为电脑上配置的默认权限。
- 电脑关机、DSH 没运行或手机未连上电脑时不可用。
- 扩展 slug：`xiehaifeng717-ui.dsh-mobile-auto-review.auto-review`。

## 卸载

在电脑 DSH 的插件管理里停用或移除 `dsh-mobile-auto-review`；手机 AI-HUB 的扩展管理里卸载 **自动审查开关**。移动端插件 `dsh-mobile-plugin` 可继续给其他手机扩展使用。
