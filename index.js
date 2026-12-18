/**
 * Host half of dsh-leetcode-console.
 *
 * Owns one authenticated Connection RPC channel (/leetcode-console) used by
 * the Client-side LeetCode panel. It reads public problem data from
 * leetcode.cn and reads/writes code drafts inside the current session's
 * working directory.
 */
import { promises as fs } from 'node:fs'
import path from 'node:path'

const CHANNEL = '/leetcode-console'
const ORIGIN = 'https://leetcode.cn'
const REQUEST_TIMEOUT_MS = 20 * 1000
const DRAFT_DIR = 'leetcode'
const MAX_DRAFT_BYTES = 2 * 1024 * 1024

const LANGUAGE_EXTENSIONS = {
  cpp: 'cpp',
  c: 'c',
  java: 'java',
  python: 'py',
  python3: 'py',
  javascript: 'js',
  typescript: 'ts',
  csharp: 'cs',
  golang: 'go',
  kotlin: 'kt',
  swift: 'swift',
  rust: 'rs',
  ruby: 'rb',
  php: 'php',
  dart: 'dart',
  scala: 'scala',
  elixir: 'ex',
  erlang: 'erl',
  racket: 'rkt',
  cangjie: 'cj',
}

const QUESTION_QUERY = `
query LeetcodeConsoleQuestion($titleSlug: String!) {
  question(titleSlug: $titleSlug) {
    questionFrontendId
    title
    translatedTitle
    content
    translatedContent
    difficulty
    isPaidOnly
    sampleTestCase
    hints
    codeSnippets { lang langSlug code }
    topicTags { name translatedName slug }
  }
}`

const LIST_QUERY = `
query LeetcodeConsoleList($limit: Int, $skip: Int, $filters: QuestionListFilterInput) {
  problemsetQuestionList(limit: $limit, skip: $skip, filters: $filters) {
    total
    questions {
      frontendQuestionId
      title
      titleCn
      titleSlug
      difficulty
      paidOnly
    }
  }
}`

const DAILY_QUERY = `
query LeetcodeConsoleDaily($year: Int!, $month: Int!) {
  dailyQuestionRecords(year: $year, month: $month) {
    date
    question {
      questionFrontendId
      title
      titleSlug
      translatedTitle
      difficulty
    }
  }
}`

const SOLUTIONS_QUERY = `
query LeetcodeConsoleSolutions($questionSlug: String!, $first: Int, $skip: Int) {
  questionSolutionArticles(questionSlug: $questionSlug, first: $first, skip: $skip) {
    totalNum
    edges { node { title slug createdAt upvoteCount content } }
  }
}`

const DIFFICULTY_FILTER = { 1: 'EASY', 2: 'MEDIUM', 3: 'HARD' }
const DIFFICULTY_LEVEL = { EASY: 1, MEDIUM: 2, HARD: 3 }
const MAX_SNAPSHOT_BYTES = 512 * 1024

// Keep the last snapshot across a Host plugin reload (Client HMR does not
// necessarily remount the tab), while staying out of any persistent storage.
const snapshots = (globalThis.__dshLeetcodeConsoleSnapshots ??= new Map())

function ok(value) {
  return { ok: true, value }
}

function failure(code, message, details = {}) {
  return { ok: false, error: { code, message, details } }
}

function messageOf(error) {
  return error instanceof Error ? error.message : String(error)
}

function boundedString(value, label, maxLength) {
  if (typeof value !== 'string' || value.length === 0 || value.length > maxLength) {
    throw new Error(`${label} 无效`)
  }
  return value
}

function asRecord(value) {
  return value !== null && typeof value === 'object' ? value : {}
}

async function fetchJson(url, options, signal) {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  const combined = signal === undefined ? timeout : AbortSignal.any([signal, timeout])
  let response
  try {
    response = await fetch(url, {
      ...options,
      signal: combined,
      headers: {
        accept: 'application/json',
        'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8',
        referer: `${ORIGIN}/problemset/`,
        'user-agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36',
        ...(options?.headers ?? {}),
      },
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error(`无法连接 leetcode.cn：${messageOf(error)}`)
  }
  if (!response.ok) {
    throw new Error(`LeetCode 返回 HTTP ${response.status}`)
  }
  const text = await response.text()
  try {
    return JSON.parse(text)
  } catch {
    throw new Error('LeetCode 返回了无法解析的响应')
  }
}

async function loadProblemList(input, signal) {
  // leetcode.cn only returns 100 questions per page.
  const limit = Math.min(Math.max(Math.trunc(Number(input.limit)) || 100, 1), 100)
  const skip = Math.max(0, Math.trunc(Number(input.skip)) || 0)
  const search = typeof input.search === 'string' ? input.search.trim().slice(0, 100) : ''
  const filters = {}
  if (search !== '') filters.searchKeywords = search
  const difficulty = Number(input.difficulty)
  if (DIFFICULTY_FILTER[difficulty] !== undefined) filters.difficulty = DIFFICULTY_FILTER[difficulty]
  const data = await fetchJson(
    `${ORIGIN}/graphql/`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        operationName: 'LeetcodeConsoleList',
        query: LIST_QUERY,
        variables: { limit, skip, filters },
      }),
    },
    signal,
  )
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    throw new Error(String(data.errors[0]?.message ?? 'LeetCode GraphQL 返回错误'))
  }
  const node = data?.data?.problemsetQuestionList
  if (!node) throw new Error('LeetCode 没有返回题目列表')
  const rows = Array.isArray(node.questions) ? node.questions : []
  const problems = rows
    .map((row) => ({
      id: String(row?.frontendQuestionId ?? ''),
      slug: typeof row?.titleSlug === 'string' ? row.titleSlug : '',
      title:
        typeof row?.titleCn === 'string' && row.titleCn !== ''
          ? row.titleCn
          : typeof row?.title === 'string'
            ? row.title
            : '',
      difficulty: DIFFICULTY_LEVEL[row?.difficulty] ?? 0,
      paid: Boolean(row?.paidOnly),
    }))
    .filter((problem) => problem.id !== '' && problem.slug !== '')
  return {
    problems,
    total: Number(node.total) || 0,
    skip,
    limit,
    fetchedAt: new Date().toISOString(),
  }
}

async function loadDaily(signal) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const parts = Object.fromEntries(formatter.formatToParts(new Date()).map((part) => [part.type, part.value]))
  const year = Number(parts.year)
  const month = Number(parts.month)
  const date = `${parts.year}-${parts.month}-${parts.day}`
  const data = await fetchJson(
    `${ORIGIN}/graphql/`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        operationName: 'LeetcodeConsoleDaily',
        query: DAILY_QUERY,
        variables: { year, month },
      }),
    },
    signal,
  )
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    throw new Error(String(data.errors[0]?.message ?? 'LeetCode GraphQL 返回错误'))
  }
  const records = data?.data?.dailyQuestionRecords
  if (!Array.isArray(records)) throw new Error('LeetCode 没有返回每日一题')
  const record = records.find((item) => String(item?.date) === date)
  const question = record?.question
  if (!question || typeof question.titleSlug !== 'string' || question.titleSlug === '') {
    throw new Error('LeetCode 没有返回今天的每日一题')
  }
  return {
    date,
    id: String(question.questionFrontendId ?? ''),
    slug: question.titleSlug,
    title: String(question.translatedTitle || question.title || question.titleSlug),
    difficulty: String(question.difficulty ?? ''),
  }
}

async function loadQuestion(input, signal) {
  const slug = boundedString(input.slug, '题目 slug', 200)
  if (!/^[A-Za-z0-9-]+$/.test(slug)) throw new Error('题目 slug 无效')
  const data = await fetchJson(
    `${ORIGIN}/graphql/`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        operationName: 'LeetcodeConsoleQuestion',
        query: QUESTION_QUERY,
        variables: { titleSlug: slug },
      }),
    },
    signal,
  )
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    throw new Error(String(data.errors[0]?.message ?? 'LeetCode GraphQL 返回错误'))
  }
  const question = data?.data?.question
  if (!question) throw new Error('LeetCode 没有返回这道题目，可能已下架或需要登录')
  const snippets = Array.isArray(question.codeSnippets)
    ? question.codeSnippets.map((snippet) => ({
        lang: String(snippet?.lang ?? ''),
        langSlug: String(snippet?.langSlug ?? ''),
        code: String(snippet?.code ?? ''),
      }))
    : []
  const tags = Array.isArray(question.topicTags)
    ? question.topicTags
        .map((tag) => String(tag?.translatedName ?? tag?.name ?? tag?.slug ?? ''))
        .filter((tag) => tag !== '')
    : []
  return {
    id: String(question.questionFrontendId ?? ''),
    slug,
    title: String(question.title ?? slug),
    translatedTitle: String(question.translatedTitle ?? question.title ?? slug),
    contentHtml: String(question.translatedContent || question.content || ''),
    difficulty: String(question.difficulty ?? ''),
    paid: Boolean(question.isPaidOnly),
    hints: Array.isArray(question.hints) ? question.hints.map(String) : [],
    snippets,
    tags,
  }
}

function boundedInteger(value, label, fallback, min, max) {
  if (value === undefined || value === null || value === '') return fallback
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) throw new Error(`${label} 无效`)
  return Math.min(Math.max(Math.trunc(numeric), min), max)
}

async function loadSolutions(input, signal) {
  const slug = boundedString(input.slug, '题目 slug', 200)
  if (!/^[A-Za-z0-9-]+$/.test(slug)) throw new Error('题目 slug 无效')
  const limit = boundedInteger(input.limit, '题解数量', 2, 1, 5)
  const skip = boundedInteger(input.skip, '跳过数量', 0, 0, 100000)
  const maxChars = boundedInteger(input.maxChars, '单篇题解长度', 6000, 500, 20000)
  const data = await fetchJson(
    `${ORIGIN}/graphql/`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        operationName: 'LeetcodeConsoleSolutions',
        query: SOLUTIONS_QUERY,
        variables: { questionSlug: slug, first: limit, skip },
      }),
    },
    signal,
  )
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    throw new Error(String(data.errors[0]?.message ?? 'LeetCode GraphQL 返回错误'))
  }
  const node = data?.data?.questionSolutionArticles
  if (!node) throw new Error('LeetCode 没有返回题解')
  const edges = Array.isArray(node.edges) ? node.edges : []
  const articles = edges
    .map((edge) => edge?.node)
    .filter((article) => article && typeof article.slug === 'string' && article.slug !== '')
    .map((article) => {
      const content = String(article.content ?? '')
      return {
        title: String(article.title ?? article.slug),
        slug: String(article.slug),
        upvotes: Number(article.upvoteCount) || 0,
        createdAt: String(article.createdAt ?? ''),
        content: content.length > maxChars ? content.slice(0, maxChars) : content,
        contentChars: content.length,
        truncated: content.length > maxChars,
      }
    })
  return {
    slug,
    total: Number(node.totalNum) || 0,
    skip,
    limit,
    maxChars,
    articles,
  }
}

function safePathSegment(value, fallback) {
  const cleaned = String(value ?? '')
    .replace(/[^A-Za-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
  return cleaned === '' ? fallback : cleaned
}

function extensionFor(language) {
  const known = LANGUAGE_EXTENSIONS[language]
  if (known !== undefined) return known
  return safePathSegment(language, 'txt').toLowerCase()
}

/**
 * Resolve a draft path inside the current session's working directory.
 * The caller only ever handles the returned relative/absolute pair.
 */
function draftTarget(ctx, input) {
  const sessionId = boundedString(input.sessionId, '会话 ID', 500)
  const agent = ctx.agents.get(sessionId)
  if (agent === undefined) throw new Error('找不到当前会话，无法保存草稿')
  let cwd
  try {
    cwd = ctx.workingDirectory.get(agent.session)
  } catch {
    throw new Error('当前会话还没有工作区，请先在会话中选择一个工作区')
  }
  if (typeof cwd !== 'string' || cwd === '') throw new Error('当前会话没有工作目录')
  const idPart = safePathSegment(input.id, 'question').padStart(4, '0')
  const slugPart = safePathSegment(input.slug, 'problem')
  const language = typeof input.lang === 'string' ? input.lang : ''
  const extension = extensionFor(language)
  const relative = `${DRAFT_DIR}/${idPart}-${slugPart}.${extension}`
  const root = path.resolve(cwd)
  const expected = path.join(root, DRAFT_DIR, `${idPart}-${slugPart}.${extension}`)
  const absolute = path.resolve(cwd, DRAFT_DIR, `${idPart}-${slugPart}.${extension}`)
  if (absolute !== expected) throw new Error('草稿路径越出了当前工作区')
  return { absolute, relative, language }
}

async function readDraft(ctx, input) {
  const target = draftTarget(ctx, input)
  try {
    const content = await fs.readFile(target.absolute, 'utf8')
    return { exists: true, path: target.relative, content }
  } catch (error) {
    if (error?.code === 'ENOENT') return { exists: false, path: target.relative }
    throw error
  }
}

async function saveDraft(ctx, input) {
  const target = draftTarget(ctx, input)
  if (typeof input.code !== 'string') throw new Error('草稿内容无效')
  if (Buffer.byteLength(input.code, 'utf8') > MAX_DRAFT_BYTES) {
    throw new Error('草稿超过 2 MiB，请精简后再保存')
  }
  await fs.mkdir(path.dirname(target.absolute), { recursive: true })
  await fs.writeFile(target.absolute, input.code, 'utf8')
  return {
    path: target.relative,
    bytes: Buffer.byteLength(input.code, 'utf8'),
  }
}

function snapshotForAgent(exec) {
  const sessionId = exec?.agent?.session?.id
  if (sessionId === undefined) throw new Error('LeetCode 工具需要在 Agent 会话中调用')
  return snapshots.get(String(sessionId))
}

function createContextTool() {
  return {
    name: 'leetcode_context',
    description:
      'Read the LeetCode problem and the code currently shown in the user’s right-sidebar LeetCode panel for this session. Use this before answering any question about the problem the user is looking at: it returns the statement (plain text), hints, tags, editor language and code, draft path and whether there are unsaved edits. No screenshot is needed. If the LeetCode panel has never been opened, the result says available: false.',
    parameters: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    async execute(_args, exec) {
      const snapshot = snapshotForAgent(exec)
      if (snapshot === undefined) {
        return JSON.stringify(
          {
            available: false,
            message:
              '还没有收到这个会话的 LeetCode 面板状态。请先在那个会话的右侧打开 LeetCode 面板并看一道题，然后重试。',
          },
          null,
          2,
        )
      }
      return JSON.stringify(
        {
          available: true,
          ...snapshot,
          updatedAt: new Date(snapshot.updatedAt ?? Date.now()).toISOString(),
        },
        null,
        2,
      )
    },
  }
}

function createSolutionsTool() {
  return {
    name: 'leetcode_solutions',
    description:
      'Read community-written LeetCode solutions (题解) from leetcode.cn for the problem currently open in the user’s right-sidebar LeetCode panel. Omit slug to use the open problem. Returns the total article count and the top articles with title, slug, upvotes, date and markdown content. These are user-written solutions, not the official editorial. Use leetcode_context first when you also need the statement or the user’s current code.',
    parameters: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description:
            'Optional LeetCode titleSlug (for example "two-sum"). Omit it to use the problem currently shown in the LeetCode panel.',
        },
        limit: {
          type: 'integer',
          description: 'Number of top articles to return, 1–5. Defaults to 2.',
        },
        skip: {
          type: 'integer',
          description: 'Number of top articles to skip. Defaults to 0.',
        },
        maxChars: {
          type: 'integer',
          description:
            'Maximum characters returned from each article body, 500–20000. Defaults to 6000; truncated articles set truncated: true and report contentChars.',
        },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    async execute(args, exec) {
      let slug = typeof args.slug === 'string' ? args.slug.trim() : ''
      if (slug === '') {
        const snapshot = snapshotForAgent(exec)
        slug = typeof snapshot?.problem?.slug === 'string' ? snapshot.problem.slug : ''
        if (slug === '') {
          throw new Error(
            '当前 LeetCode 面板没有打开具体题目。请提供一个题目 slug，或先在右侧 LeetCode 面板打开一道题。',
          )
        }
      }
      const result = await loadSolutions({ ...args, slug }, exec.signal)
      return JSON.stringify(result, null, 2)
    },
  }
}

function createHandler(ctx) {
  return async (endpoint, payload, signal, peer) => {
    // Only the local owner may use this channel; no model or remote peer.
    if (peer?.principal?.kind !== 'owner') {
      return failure('leetcode-console/forbidden', 'LeetCode 请求需要本机所有者权限。')
    }
    try {
      if (signal?.aborted) return failure('leetcode-console/aborted', '请求已取消。')
      const input = asRecord(payload)
      if (endpoint === 'list') return ok(await loadProblemList(input, signal))
      if (endpoint === 'daily') return ok(await loadDaily(signal))
      if (endpoint === 'question') return ok(await loadQuestion(input, signal))
      if (endpoint === 'solutions') return ok(await loadSolutions(input, signal))
      if (endpoint === 'draft.read') return ok(await readDraft(ctx, input))
      if (endpoint === 'draft.save') return ok(await saveDraft(ctx, input))
      if (endpoint === 'context.publish') {
        const sessionId = boundedString(input.sessionId, '会话 ID', 500)
        const snapshot = input.snapshot
        if (snapshot === null || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
          throw new Error('LeetCode 面板状态无效')
        }
        if (Buffer.byteLength(JSON.stringify(snapshot), 'utf8') > MAX_SNAPSHOT_BYTES) {
          throw new Error('LeetCode 面板状态过大')
        }
        if (!snapshots.has(sessionId) && snapshots.size >= 100) {
          const oldest = snapshots.keys().next().value
          snapshots.delete(oldest)
        }
        snapshots.set(sessionId, { ...snapshot, updatedAt: Date.now() })
        return ok({ stored: true })
      }
      if (endpoint === 'context.clear') {
        const sessionId = boundedString(input.sessionId, '会话 ID', 500)
        snapshots.delete(sessionId)
        return ok({ cleared: true })
      }
      return failure('leetcode-console/unknown-endpoint', `未知的 LeetCode 端点：${String(endpoint)}`)
    } catch (error) {
      if (signal?.aborted) return failure('leetcode-console/aborted', '请求已取消。')
      return failure('leetcode-console/request-failed', messageOf(error))
    }
  }
}

export const inject = ['connection', 'agents', 'workingDirectory', 'tools']

export function apply(ctx) {
  ctx.inject(['connection'], (scope) => {
    scope.connection.rpc.handle(CHANNEL, createHandler(ctx))
  })
  ctx.effect(() => ctx.tools.register(createContextTool()), 'leetcode-console: context tool')
  ctx.effect(() => ctx.tools.register(createSolutionsTool()), 'leetcode-console: solutions tool')
}

export const name = 'leetcode-console'
