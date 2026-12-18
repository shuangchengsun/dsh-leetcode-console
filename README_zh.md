# LeetCode Console for DeepSeek Harness

[English](README.md) | **简体中文**

LeetCode Console 是一个 DeepSeek Harness（DSH）插件，把力扣中国站（leetcode.cn）的刷题工作台放进右侧栏：浏览题目、阅读题面和社区题解，用 CodeMirror 编辑器写代码，并把草稿保存在当前工作区。

## 功能

- **题目列表** —— 在 leetcode.cn 搜索题目、按难度筛选，并继续加载更多结果。
- **每日一题** —— 一键打开当天推荐的题目。
- **题目视图** —— 查看中文题面、提示、标签和示例；没有中文翻译时回退到英文题面。
- **社区题解** —— 「题目 / 题解」两个标签。点开一篇题解可以阅读 Markdown 正文，也可以从列表中继续加载更多文章。
- **代码编辑** —— CodeMirror 6 编辑器，支持按语言切换初始代码、语法高亮，并可以「展开编辑区 / 还原」。
- **本地草稿** —— 编辑后自动保存到当前工作区的 `leetcode/` 目录。
- **Agent 集成** —— 给 DSH 的 Agent 提供 `leetcode_context` 和 `leetcode_solutions` 两个工具，不用截图就能读取题面、当前编辑器里的代码和社区题解。

## 环境要求

- 支持 plugin bundle 的 DeepSeek Harness。本版本在 DSH `0.3.0-rc.1` 上开发和测试。
- 能够访问 `leetcode.cn` 的网络环境。
- 只有在构建或开发插件时，才需要 Node.js 和 npm。

## 安装

1. 克隆仓库：

   ```bash
   git clone <repository-url> dsh-leetcode-console
   ```

2. 在 DeepSeek Harness 中打开插件管理器，把这个目录作为本地插件安装（例如「插件 → 添加插件」）。如果使用 plugin-manager 工具，则调用 `install_bundle`，并把本目录的绝对路径作为 `target`。
3. 确认 **LeetCode Console** 已经出现在插件列表中并处于启用状态。
4. 打开一个带工作区的会话，在左侧栏点击 **更多 → LeetCode**。LeetCode 面板会在右侧栏打开。

## 使用

1. 搜索题目，或按难度筛选，然后点开一道题。
2. 在 **题目**（题面和编辑器）与 **题解**（社区题解）之间切换。在「题解」中点击文章可阅读正文，点「加载更多题解」可以获取更多文章。
3. 选择编程语言。编辑器会加载该语言的初始代码，或者你之前保存的草稿。
4. 修改代码。大约一秒后会自动保存；也可以按 `Cmd+S` / `Ctrl+S` 或点击「保存」。
5. 点「展开编辑区」可以收起题面，让编辑器占满面板；点「还原」回到原来的分栏视图。
6. 在对话里直接问 Agent。用 `leetcode_context` 读当前题目和编辑器状态，用 `leetcode_solutions` 读社区题解。

草稿保存在：

```text
<工作区>/leetcode/<四位题号>-<slug>.<语言后缀>
```

例如：`leetcode/0001-two-sum.py`。`leetcode/` 目录在需要时才会创建。它是运行产物，不属于插件；如果你在某个 Git 仓库里使用这个插件，请把 `leetcode/` 加进 `.gitignore`。

## Agent 工具

插件安装后，模型可以使用下面两个工具。

| 工具 | 作用 |
| --- | --- |
| `leetcode_context` | 读取本会话当前 LeetCode 面板的状态：题面、提示、标签、编辑器的语言和代码、草稿路径，以及是否有未保存的修改。如果还没有打开过面板，会返回 `available: false`。 |
| `leetcode_solutions` | 读取当前题目（或指定 `slug` 的题目）的社区题解。返回题解总数，以及每篇文章的标题、slug、点赞数、日期和 Markdown 正文。支持 `limit`（1–5）、`skip` 和 `maxChars`（500–20000）。 |

这两个工具不需要截图，也不需要 Computer-Use。面板会通过 DSH 的 connection RPC 把状态同步给 Host，工具读取这份快照。

## 这一版不做什么

- 不登录 LeetCode，也不读取或保存 Cookie。
- 不运行代码、不提交代码，也不查询判题结果。
- 不同步已有的 LeetCode 提交记录或代码。
- 只支持 leetcode.cn，不支持 leetcode.com。
- 读取的是 leetcode.cn 的公开 GraphQL 接口，它们不是官方公开 API，可能随时变化。
- 题解是社区用户撰写的内容，不是官方题解。
- 会员题会显示标记，但题面可能不完整。

## 开发

```bash
npm install
npm run build     # 用 esbuild 把 src/client 打包成 client.js
npm run dev       # 可选：监听源文件并重新构建
```

重新构建后，请在 DSH 插件管理器里重新加载插件（关闭再启用也可以），让新的 Host 代码和 Client bundle 生效。`client.js` 是生成文件，但 `package.json` 导出了它，所以仓库中会保留。

### 目录结构

| 路径 | 作用 |
| --- | --- |
| `index.js` | Host 端：`/leetcode-console` RPC 通道、leetcode.cn GraphQL 请求、草稿文件读写，以及两个 Agent 工具。 |
| `src/client/index.tsx` | Client 入口：注册右侧栏 tab 类型和「更多」菜单项。 |
| `src/client/LeetcodeTab.tsx` | 主面板 UI：题目列表、题面、编辑器、题解和草稿状态。 |
| `src/client/CodeEditor.tsx` | CodeMirror 6 封装和语言配置。 |
| `src/client/api.ts` | Client 端类型定义和 RPC 辅助函数。 |
| `src/client/sanitize.ts` | 题面和题解 HTML 的白名单清洗。 |
| `src/client/styles.ts` | 面板样式。 |
| `build.mjs` | 生成 `client.js` 的 esbuild 脚本。 |
| `docs/DETAIL.md` / `docs/DETAIL.zh.md` | DSH 内显示的插件详情说明。 |
| `locale/en.json` / `locale/zh.json` | 插件的双语名称和简介。 |

更多行为说明和限制见 [docs/DETAIL.zh.md](docs/DETAIL.zh.md)（[English](docs/DETAIL.md)）。

## 数据与隐私

插件只会向 `leetcode.cn` 请求公开的题目数据和社区题解。它没有遥测，也没有自己的服务器。不会读取或保存 LeetCode Cookie。草稿和 Agent 使用的面板快照都留在本机。

## 免责声明

这是一个非官方的社区项目，与 LeetCode 没有隶属关系。LeetCode 及其相关标识归其各自所有者所有。插件依赖公开网页接口，接口的可用性和返回格式可能随时变化。
