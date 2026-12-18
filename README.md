# LeetCode Console for DeepSeek Harness

**English** | [简体中文](README_zh.md)

LeetCode Console is a plugin for DeepSeek Harness (DSH) that puts a LeetCode China (leetcode.cn) workbench in the right sidebar: browse problems, read statements and community solutions, write code in a CodeMirror editor, and keep drafts in the current workspace.

## Features

- **Problem browser** — search leetcode.cn problems by keyword, filter by difficulty, and load more results.
- **Daily challenge** — open today's 每日一题 with one click.
- **Problem view** — read the Chinese statement, hints, tags and examples; switch to the original English text when no Chinese translation exists.
- **Community solutions** — a **题目 / 题解** (Problem / Solutions) tab pair. Open a solution to read its Markdown body, or load more articles from the list.
- **Code editor** — CodeMirror 6 with per-language starter code, syntax highlighting, and an **展开编辑区 / 还原** (Expand editor / Restore) toggle.
- **Local drafts** — edits are saved automatically to `leetcode/` inside the current workspace.
- **Agent integration** — the DSH Agent gets two tools, `leetcode_context` and `leetcode_solutions`, so it can read the problem, your current editor code and community solutions without screenshots.

## Requirements

- DeepSeek Harness with plugin bundle support. This version was developed and tested on DSH `0.3.0-rc.1`.
- Network access to `leetcode.cn`.
- Node.js and npm are only needed if you want to build or develop the plugin.

## Installation

1. Clone this repository:

   ```bash
   git clone <repository-url> dsh-leetcode-console
   ```

2. In DeepSeek Harness, open the plugin manager and install this directory as a local plugin (for example, **Plugins → Add plugin**). With the plugin-manager tool, use `install_bundle` and pass the absolute path of this directory as `target`.
3. Confirm that **LeetCode Console** is listed and enabled.
4. Open a session that has a workspace. Choose **更多 → LeetCode** (More → LeetCode) from the left sidebar. The LeetCode panel opens in the right sidebar.

## Usage

1. Search problems or pick a difficulty, then open one.
2. Switch between **题目** (the statement and editor) and **题解** (community solutions). In **题解**, click an article to read it, and use **加载更多题解** to fetch more.
3. Choose a programming language. The editor loads that language's starter code or your earlier draft.
4. Edit the code. It saves automatically after about one second; you can also press `Cmd+S` / `Ctrl+S` or click **保存** (Save).
5. Use **展开编辑区** to hide the statement and let the editor fill the panel; **还原** returns to the split view.
6. Ask the Agent about the problem in chat. Use `leetcode_context` to read the current problem and editor state, and `leetcode_solutions` to read community solutions.

Drafts are stored at:

```text
<workspace>/leetcode/<4-digit problem id>-<slug>.<language extension>
```

For example: `leetcode/0001-two-sum.py`. The `leetcode/` folder is created on demand. It is a runtime artifact, not part of the plugin; add it to `.gitignore` when you use the plugin inside a repository.

## Agent tools

These tools are available to the model while the plugin is installed.

| Tool | What it does |
| --- | --- |
| `leetcode_context` | Reads the current LeetCode panel state for this session: the problem statement, hints, tags, editor language and code, draft path, and whether there are unsaved changes. Returns `available: false` if the panel has not been opened. |
| `leetcode_solutions` | Reads community solutions for the current problem (or an explicit `slug`). Returns the total article count and articles with title, slug, upvotes, date and Markdown content. Supports `limit` (1–5), `skip` and `maxChars` (500–20000). |

No screenshot or Computer-Use access is needed. The panel publishes its state to the Host through DSH's connection RPC, and the tools read that snapshot.

## What this version does not do

- It does not log in to LeetCode and does not read or store cookies.
- It does not run or submit code, and it does not check judge results.
- It does not sync existing LeetCode submissions or code.
- It only supports leetcode.cn, not leetcode.com.
- It reads leetcode.cn's public GraphQL endpoints, which are not an official public API and may change at any time.
- Community solutions are user-written content, not official editorials.
- Premium problems are marked, but their statements may be incomplete.

## Development

```bash
npm install
npm run build     # bundle src/client into client.js with esbuild
npm run dev       # optional: rebuild when source files change
```

After rebuilding, reload the plugin from the DSH plugin manager (toggling it off and on also works) so the updated host code and client bundle are picked up. `client.js` is a generated file but is committed because `package.json` exports it.

### Project layout

| Path | Purpose |
| --- | --- |
| `index.js` | Host half: the `/leetcode-console` RPC channel, leetcode.cn GraphQL requests, draft file I/O, and the two Agent tools. |
| `src/client/index.tsx` | Client entry: registers the right-sidebar tab type and the **更多** menu action. |
| `src/client/LeetcodeTab.tsx` | The main panel UI: problem list, statement, editor, solutions and draft state. |
| `src/client/CodeEditor.tsx` | CodeMirror 6 wrapper and language setup. |
| `src/client/api.ts` | Client-side types and the RPC helper. |
| `src/client/sanitize.ts` | Allow-list HTML sanitizer for statement and solution HTML. |
| `src/client/styles.ts` | Panel styles. |
| `build.mjs` | esbuild script that produces `client.js`. |
| `docs/DETAIL.md` / `docs/DETAIL.zh.md` | Plugin detail pages shown inside DSH. |
| `locale/en.json` / `locale/zh.json` | Localized plugin title and description. |

More details about behavior and limits are in [docs/DETAIL.md](docs/DETAIL.md) ([中文](docs/DETAIL.zh.md)).

## Data and privacy

The plugin sends requests only to `leetcode.cn` to load public problem data and community solutions. It has no telemetry and no server of its own. No LeetCode cookies are read or stored. Drafts and the Agent's panel snapshot stay on your machine.

## Disclaimer

This is an unofficial community project and is not affiliated with LeetCode. LeetCode and its related marks are trademarks of their respective owners. The plugin relies on public web endpoints; availability and response format may change without notice.
