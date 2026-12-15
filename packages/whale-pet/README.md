# 大肥鱼桌宠（whale-pet）

一个在 Windows 桌面上显示大肥鱼（鲸鱼娘）的 DSH 插件。当前是 **0.2.0 首轮互动版**。

## 当前功能

- **桌面置顶桌宠**：由 Host 半侧启动一个小型 WPF 透明置顶窗口，脱离 DSH 页面，独立存在。
- **尺寸与边界**：展示图 102 × 136 DIP（半宽半高）；拖动全程有边界判定，单屏限制在工作区内，多屏限制在虚拟桌面内。
- **拖动**：按住图片左键拖到桌面任意合法位置。
- **待机微动效**：轻微呼吸起伏与摇摆；拖动/按住时暂停，避免干扰操作。
- **单击反馈 + 本地台词气泡**：单击 Q 弹一下并随机显示一句内置台词，约 2.4 秒后消失；不发网络请求，不接 AI。气泡不抢焦点、可点击穿透。
- **右键菜单**：深色圆角面板、细边框、柔和阴影、线性图标、悬停高亮，对齐 DSH 右键菜单的视觉风格。菜单项：
  - 回到右下角
  - 锁定位置 / 解锁位置
  - 待机微动效（显示「已开启 / 已关闭」）
  - 再说一句
  - 退出桌宠
- **位置记忆**：拖动结束、回到右下角、切换锁定/待机动效时，把位置和设置保存到 `$DSH_HOME\whale-pet\window-state.json`（默认 `C:\Users\<用户名>\.dsh\whale-pet\window-state.json`）；插件重载、DSH 重启后恢复位置，显示器变化时自动夹回屏幕内。

## 当前不包含

AI 对话、人格系统、长期记忆、语音、屏幕感知、DSH 工作状态联动、真实帧动画、托盘图标、设置页。

- 「退出桌宠」会关闭本次窗口；重新启用插件或重启 DSH 后它会再次出现。
- 目前仅支持 Windows（使用 Windows PowerShell 5.1 自带的 WPF）。
- 右键菜单按当前深色主题的 DSH 右键菜单样式制作；浅色主题暂不自动切换。

## 目录

```text
whale-pet/
├─ package.json
├─ cordis.patch.yml
├─ index.js                       # 启动/清理桌宠窗口辅助进程
├─ client.js                      # 当前不注册界面（保留给后续设置界面）
├─ runtime/whale-pet-window.ps1   # WPF 窗口：交互、菜单、气泡、状态保存
├─ locale/                        # 中英文插件标题与描述
├─ icon.svg                       # 原创插件图标
└─ assets/character/              # 形象图片、许可与署名
```

## 许可与署名

- 插件代码：MIT。
- 角色形象素材：来自 [1190fasheqi/dafeiyu-pet](https://github.com/1190fasheqi/dafeiyu-pet)，仓库声明 MIT；角色原作 **上善无形**、DeepSeek 女仆鲸鱼娘二次设计 **ZipZipPipe**，角色形象按 **CC BY-NC-SA 4.0** 署名、非商业、相同方式共享。
- 完整来源、署名和许可见 `assets/character/ATTRIBUTION.md`；上游 MIT 许可文本见 `assets/character/LICENSE-dafeiyu-pet.txt`。
- 本项目是非官方同人作品，与 DeepSeek 无关联；不售卖、不带货、不接广告、不以任何形式牟利。
