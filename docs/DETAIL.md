# LeetCode Console

Browse LeetCode China (leetcode.cn) problems in a DSH right-sidebar tab, edit code with CodeMirror 6, and keep drafts inside the current workspace.

## How to use

1. Open a session that has a workspace.
2. Choose **LeetCode** from the left sidebar's **更多** (More) menu. The LeetCode panel opens in the right sidebar.
3. Search problems by keyword (Chinese titles work), filter by difficulty, and open a problem.
   The **每日一题** button in the panel header opens leetcode.cn's daily challenge for today.
4. A problem has two tabs, **题目** (Problem) and **题解** (Solutions). Switch to **题解** to browse leetcode.cn community solutions: open an article to read it, and use **加载更多题解** to load more.
5. Pick a language below the statement. The editor shows that language's starter code or your previously saved draft.
6. Edits are saved automatically after about one second; you can also press `Cmd+S` / `Ctrl+S` or click **保存** (Save). Drafts live under `leetcode/` in the current workspace, for example `leetcode/0001-two-sum.py`.
7. **展开编辑区** hides the statement and lets the editor fill the panel; **还原** restores the split view.
8. You can ask the Agent about the current problem in chat. Its `leetcode_context` tool reads the problem, hints, tags and editor code; `leetcode_solutions` reads community solutions for the same leetcode.cn problem.

## What version 0.1 does

- Lists and searches leetcode.cn problems, with an easy/medium/hard filter.
- Opens the daily challenge for today with one click.
- Shows the Chinese problem statement (`translatedContent`, falling back to English when no translation exists).
- Switches between the **题目 / 题解** tabs to read community solutions (list and Markdown body) without leaving the panel.
- Offers per-language starter code and a CodeMirror 6 editor.
- Provides an **展开编辑区 / 还原** (Expand editor / Restore) toggle.
- Gives the DSH Agent two tools, `leetcode_context` and `leetcode_solutions`, so it can read the current problem, editor code and community solutions without screenshots.
- Saves drafts into the current workspace.

## What version 0.1 does not do

- It does not run or submit code, and does not check judge results.
- It does not sign in to LeetCode or read/store account cookies.
- It does not sync your existing LeetCode submissions or code.

## Data source and limits

Problem lists, statements and solutions come from leetcode.cn's public GraphQL endpoints. These are not an official public LeetCode API and may change at any time; if loading fails, retry or refresh the list. Solutions are written by the community and are not the official editorial.

- The list shows 100 problems at a time; use **加载更多** to load more.
- The solutions tab loads 5 top articles per batch and shows up to 20,000 characters per article, with a truncation notice; the Agent's `leetcode_solutions` tool can return 1–5 articles, each up to 20,000 characters.
- Premium problems are marked; their statements may be incomplete.
- Drafts are local to the current workspace. Check that the workspace is the one you expect when switching sessions.
- When leaving a problem, the plugin first saves the current draft and reports an error if saving fails.
