# 制作文件 / Office Studio

在会话页签栏（「对话 / 轨迹 / 统计」右侧）加一个**制作文件**页签：填清需求，由当前会话的 agent 用 DSH 自带的 Office 技能生成文档，右侧内嵌预览，导出时再问你放在哪。

- 会话页签，不是全局页面：新会话、老会话、跑到一半的会话，点进去都能用。
- 支持 **Word (.docx)**、**Excel (.xlsx)**、**PowerPoint (.pptx)**、**Markdown (.md)**。
- **PDF 不是创作类型，是导出选项**：`.docx` / `.xlsx` / `.pptx` 的预览由 agent 顺手转出的 `preview.pdf` 提供，Chromium 内嵌的查看器支持滚动、缩放、翻页。

## 它是怎么工作的

```
页签表单 ──POST /office-studio/jobs──▶ Host 建 <cwd>/.dsh-office/<jobId>/
                                            写 spec.json，返回提示词
     ◀── jobId + prompt ───────────────────┘
页签把 prompt 提交进当前会话 ──▶ agent 读 spec.json，用 Office 技能写
                              out/<文件名> 和 out/preview.pdf
页签轮询 /office-studio/jobs/<jobId> ──▶ 有产物就显示预览
页签「导出…」 ──▶ 问目标文件夹 + 文件名 ──▶ Host 复制过去
```

**插件本身不生成文档**：排版和内容由当前会话的模型完成（引擎 A）。所以它理解「重点讲计费插件」「8 页」「语气正式」这类要求，代价是几十秒和 token。

## 目录约定

```
<工作区>/.dsh-office/<jobId>/
├─ spec.json          需求：类型、标题、模板、要求、目标文件名
└─ out/
   ├─ <文件名>.docx     agent 产出
   └─ preview.pdf       预览（Office 类型才有）
```

草稿只写在工作区内部，导出前不会碰别的位置。

## 两种入口

1. **表单入口**：页签里选类型、填标题和需求，点「生成」。
2. **对话入口**：直接在聊天里说「做一份周报 PPT」，agent 自己按上面的目录约定建目录、写文件；页签的「最近生成」列表会把它列出来点开预览。

## 导出

点「导出…」会弹一次对话框：目标文件夹（默认 `<工作区>/exports`）、文件名、是否覆盖。已存在同名文件时 Host 返回 409，页签提示你勾选覆盖或改名。

## 界面约定

页签里的控件不直接继承 `--dsw-alias-*` 表面色，而是自带一套局部变量（`--osm-surface` / `--osm-ink` / `--osm-line` / `--osm-r`，浅深两套）：

- **原因**：主题类插件（尤其壁纸插件的玻璃层）会整页改写这些别名令牌，表单控件会变半透明、文字压在壁纸上。
- **统一**：控件圆角 8px、面板圆角 12px，边框同色，主按钮用固定强调色，浅/深色由 `body[data-ds-dark-theme]` 切换。
- **下拉自绘**：原生 `<select>` 的弹层由系统绘制，圆角和配色都不受控（会出现"上面圆角、下面直角"），所以模板选择用自绘 listbox，支持方向键 / Home / End / Enter / Esc。

## 限制

- `.doc` / `.ppt`（旧二进制格式）**不能生成**，只能读；DSH 的转换链只输出 docx / pptx。
- 预览需要 agent 额外产一份 `preview.pdf`；没产出时页签显示「已生成，但没有预览文件」，仍可导出。
- 生成耗时取决于模型和文档长度；页签每 1.5 秒轮询一次，30 分钟无产物停止等待。

## 卸载

删掉 profile `node_modules` 下的 `@xiehaifeng717-ui/office-studio`，并从 `package.json` 的 `dsh.profile.bundles` 里移除同名条目。工作区里的 `.dsh-office/` 目录可以手动删，不影响其他插件。
