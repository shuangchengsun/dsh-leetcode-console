/**
 * The LeetCode panel shown inside a right-sidebar tab.
 *
 * The component talks only to our own Host RPC channel (see api.ts). It shows
 * leetcode.cn problem statements, lets the user pick a language and edit the
 * template, and saves code drafts inside the current session's workspace.
 */
import * as React from 'react'
import { marked } from 'marked'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CodeEditor } from './CodeEditor'
import { sanitizeLeetcodeHtml } from './sanitize'
import {
  errorMessage,
  getClientContext,
  rpc,
  LEETCODE_TAB_KIND,
  type DailyProblem,
  type DraftReadResult,
  type DraftSaveResult,
  type ProblemDetail,
  type ProblemListResult,
  type ProblemSummary,
  type SolutionArticle,
  type SolutionListResult,
} from './api'

const PAGE_SIZE = 100
const SOLUTION_PAGE_SIZE = 5
const SOLUTION_MAX_CHARS = 20000
const AUTOSAVE_DELAY_MS = 900
const SNAPSHOT_DEBOUNCE_MS = 400
const LANGUAGE_STORAGE_KEY = 'dsh-leetcode-console.language.v1'

type ListState = 'idle' | 'loading' | 'ready' | 'error'
type DetailState = 'idle' | 'loading' | 'ready' | 'error'
type SaveState = 'idle' | 'saving' | 'saved' | 'error'
type DetailPane = 'statement' | 'solutions'
type SolutionListState = 'idle' | 'loading' | 'ready' | 'error'

const DIFFICULTY_LABELS: Record<number, string> = { 0: '全部', 1: '简单', 2: '中等', 3: '困难' }
const DIFFICULTY_BADGES: Record<number, string> = { 1: '简单', 2: '中等', 3: '困难' }
const DIFFICULTY_NAMES: Record<string, number> = { EASY: 1, MEDIUM: 2, HARD: 3 }

function difficultyClass(level: number): string {
  return level === 1 ? 'easy' : level === 2 ? 'medium' : level === 3 ? 'hard' : 'unknown'
}

function difficultyLevelFromText(value: string): number {
  return DIFFICULTY_NAMES[value.toUpperCase()] ?? 0
}

function DifficultyBadge({ level }: { level: number }) {
  return (
    <span className={`lc-difficulty lc-difficulty--${difficultyClass(level)}`}>
      {DIFFICULTY_BADGES[level] ?? '未分类'}
    </span>
  )
}

function LeetcodeMark({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M13.8 5.2 7 12l6.8 6.8" />
      <path d="M12.4 12h8.1M14.8 7.5h5.7M14.8 16.5h5.7" />
    </svg>
  )
}

function readPreferredLanguage(): string {
  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

function writePreferredLanguage(language: string): void {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  } catch {
    // A blocked localStorage only means the preference is not remembered.
  }
}

function formatSolutionDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function solutionExcerpt(content: string): string {
  return content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/[#>*`_~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 110)
}

/**
 * Turn the sanitized LeetCode HTML into readable plain text for the Agent
 * context tool. Block boundaries become newlines so paragraphs stay separate.
 */
function htmlToText(html: string): string {
  if (html === '') return ''
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    for (const block of doc.body.querySelectorAll('p, div, li, h1, h2, h3, h4, h5, h6, tr, pre')) {
      block.append('\n')
    }
    return (doc.body.textContent ?? '')
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  } catch {
    return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  }
}

function pickSnippet(detail: ProblemDetail, preferred: string) {
  const snippets = detail.snippets
  return (
    snippets.find((snippet) => snippet.langSlug === preferred) ??
    snippets.find((snippet) => snippet.langSlug === 'python3') ??
    snippets.find((snippet) => snippet.langSlug === 'cpp') ??
    snippets[0] ?? { lang: '纯文本', langSlug: 'text', code: '' }
  )
}

interface TabProps {
  sessionId?: string | null
}

export function LeetcodeTab(props: TabProps) {
  const sessionId = typeof props.sessionId === 'string' ? props.sessionId : ''

  // ---- list state -------------------------------------------------------
  const [query, setQuery] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [difficultyFilter, setDifficultyFilter] = useState(0)
  const [problems, setProblems] = useState<ProblemSummary[]>([])
  const [total, setTotal] = useState(0)
  const [listState, setListState] = useState<ListState>('idle')
  const [listError, setListError] = useState('')
  const [loadingMore, setLoadingMore] = useState(false)
  const [listReloadKey, setListReloadKey] = useState(0)
  const [dailyLoading, setDailyLoading] = useState(false)
  const [dailyError, setDailyError] = useState('')
  const listGenerationRef = useRef(0)

  // ---- detail state -----------------------------------------------------
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null)
  const [detail, setDetail] = useState<ProblemDetail | null>(null)
  const [detailState, setDetailState] = useState<DetailState>('idle')
  const [detailError, setDetailError] = useState('')
  const [detailGeneration, setDetailGeneration] = useState(0)
  const detailGenerationRef = useRef(0)
  const detailAbortRef = useRef<AbortController | null>(null)

  // ---- editor / draft state --------------------------------------------
  const [language, setLanguage] = useState('')
  const [code, setCode] = useState('')
  const [savedCode, setSavedCode] = useState<string | null>(null)
  const [draftPath, setDraftPath] = useState('')
  const [draftExists, setDraftExists] = useState(false)
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [saveError, setSaveError] = useState('')
  const [editorLoading, setEditorLoading] = useState(false)
  const [editorExpanded, setEditorExpanded] = useState(false)

  // ---- community solutions state ----------------------------------------
  const [detailPane, setDetailPane] = useState<DetailPane>('statement')
  const [solutionArticles, setSolutionArticles] = useState<SolutionArticle[]>([])
  const [solutionTotal, setSolutionTotal] = useState(0)
  const [solutionState, setSolutionState] = useState<SolutionListState>('idle')
  const [solutionError, setSolutionError] = useState('')
  const [solutionLoadingMore, setSolutionLoadingMore] = useState(false)
  const [solutionReloadKey, setSolutionReloadKey] = useState(0)
  const [openedSolution, setOpenedSolution] = useState<SolutionArticle | null>(null)

  // ---- refs used inside async save paths --------------------------------
  const codeRef = useRef(code)
  const languageRef = useRef(language)
  const detailRef = useRef<ProblemDetail | null>(detail)
  const savedCodeRef = useRef<string | null>(savedCode)
  const sessionIdRef = useRef(sessionId)
  const savingPromiseRef = useRef<Promise<boolean> | null>(null)
  const saveNowRef = useRef<() => Promise<boolean>>(async () => true)
  const dirtyRef = useRef(false)

  codeRef.current = code
  languageRef.current = language
  detailRef.current = detail
  savedCodeRef.current = savedCode
  sessionIdRef.current = sessionId

  const dirty = savedCode !== null && detail !== null && code !== savedCode
  dirtyRef.current = dirty

  // -----------------------------------------------------------------------
  // Saving
  // -----------------------------------------------------------------------

  const saveNow = useCallback(async (): Promise<boolean> => {
    if (savingPromiseRef.current !== null) return savingPromiseRef.current
    const detailNow = detailRef.current
    const codeNow = codeRef.current
    const langNow = languageRef.current
    const sessionNow = sessionIdRef.current
    const savedNow = savedCodeRef.current
    if (detailNow === null || savedNow === null || codeNow === savedNow) return true
    if (sessionNow === '') {
      setSaveState('error')
      setSaveError('找不到当前会话，无法保存草稿。')
      return false
    }

    const promise = (async (): Promise<boolean> => {
      setSaveState('saving')
      setSaveError('')
      try {
        const result = await rpc<DraftSaveResult>('draft.save', {
          sessionId: sessionNow,
          id: detailNow.id,
          slug: detailNow.slug,
          lang: langNow,
          code: codeNow,
        })
        if (detailRef.current === detailNow && languageRef.current === langNow) {
          setSavedCode(codeNow)
          setDraftPath(result.path)
          setDraftExists(true)
          setSaveState('saved')
        }
        return true
      } catch (error) {
        setSaveState('error')
        setSaveError(errorMessage(error))
        return false
      } finally {
        savingPromiseRef.current = null
      }
    })()

    savingPromiseRef.current = promise
    return promise
  }, [])

  saveNowRef.current = saveNow

  /** Debounced auto-save. A failure pauses auto-saving until the user acts. */
  useEffect(() => {
    if (detail === null || savedCode === null) return
    if (code === savedCode) return
    if (saveState === 'saving' || saveState === 'error' || editorLoading) return
    const handle = window.setTimeout(() => {
      void saveNowRef.current()
    }, AUTOSAVE_DELAY_MS)
    return () => window.clearTimeout(handle)
  }, [code, savedCode, saveState, detail, editorLoading])

  /** Flush on hide/unload as a best effort; the short timer usually wins first. */
  useEffect(() => {
    const flush = () => {
      if (dirtyRef.current) void saveNowRef.current()
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('beforeunload', flush)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('beforeunload', flush)
      document.removeEventListener('visibilitychange', onVisibility)
      if (dirtyRef.current) void saveNowRef.current()
      detailAbortRef.current?.abort()
    }
  }, [])

  // -----------------------------------------------------------------------
  // Problem list
  // -----------------------------------------------------------------------

  useEffect(() => {
    const handle = window.setTimeout(() => setAppliedQuery(query.trim()), 300)
    return () => window.clearTimeout(handle)
  }, [query])

  useEffect(() => {
    const generation = ++listGenerationRef.current
    const controller = new AbortController()
    setListState('loading')
    setListError('')
    setProblems([])
    setTotal(0)
    setLoadingMore(false)
    rpc<ProblemListResult>(
      'list',
      { search: appliedQuery, difficulty: difficultyFilter, skip: 0, limit: PAGE_SIZE },
      controller.signal,
    )
      .then((result) => {
        if (generation !== listGenerationRef.current) return
        setProblems(result.problems)
        setTotal(Math.max(result.total, result.problems.length))
        setListState('ready')
      })
      .catch((error: unknown) => {
        if (generation !== listGenerationRef.current || controller.signal.aborted) return
        setListError(errorMessage(error))
        setListState('error')
      })
    return () => controller.abort()
  }, [appliedQuery, difficultyFilter, listReloadKey])

  const loadMore = useCallback(async () => {
    if (listState !== 'ready' || loadingMore) return
    if (problems.length >= total) return
    const generation = listGenerationRef.current
    setLoadingMore(true)
    setListError('')
    try {
      const result = await rpc<ProblemListResult>('list', {
        search: appliedQuery,
        difficulty: difficultyFilter,
        skip: problems.length,
        limit: PAGE_SIZE,
      })
      if (generation !== listGenerationRef.current) return
      setProblems((previous) => {
        const seen = new Set(previous.map((problem) => problem.slug))
        return [...previous, ...result.problems.filter((problem) => !seen.has(problem.slug))]
      })
      setTotal(result.total)
    } catch (error) {
      if (generation === listGenerationRef.current) setListError(errorMessage(error))
    } finally {
      setLoadingMore(false)
    }
  }, [appliedQuery, difficultyFilter, listState, loadingMore, problems.length, total])

  // -----------------------------------------------------------------------
  // Detail loading and navigation
  // -----------------------------------------------------------------------

  const loadDetail = useCallback(async (slug: string) => {
    detailAbortRef.current?.abort()
    const controller = new AbortController()
    detailAbortRef.current = controller
    const generation = ++detailGenerationRef.current
    detailGenerationRef.current = generation
    setDetailGeneration(generation)
    setSelectedSlug(slug)
    setDetail(null)
    setDetailState('loading')
    setDetailError('')
    setSaveState('idle')
    setSaveError('')
    setDraftPath('')
    setDraftExists(false)
    setEditorLoading(false)
    setEditorExpanded(false)
    setDetailPane('statement')
    setSolutionArticles([])
    setSolutionTotal(0)
    setSolutionState('idle')
    setSolutionError('')
    setSolutionLoadingMore(false)
    setOpenedSolution(null)

    try {
      const problem = await rpc<ProblemDetail>('question', { slug }, controller.signal)
      if (generation !== detailGenerationRef.current) return
      const snippet = pickSnippet(problem, readPreferredLanguage())
      let nextCode = snippet.code
      let nextDraftPath = ''
      let nextDraftExists = false
      if (sessionIdRef.current !== '') {
        const draft = await rpc<DraftReadResult>(
          'draft.read',
          {
            sessionId: sessionIdRef.current,
            id: problem.id,
            slug: problem.slug,
            lang: snippet.langSlug,
          },
          controller.signal,
        )
        if (generation !== detailGenerationRef.current) return
        nextDraftPath = draft.path
        nextDraftExists = draft.exists === true
        if (draft.exists === true && typeof draft.content === 'string') nextCode = draft.content
      }
      setDetail(problem)
      setLanguage(snippet.langSlug)
      setCode(nextCode)
      setSavedCode(nextCode)
      setDraftPath(nextDraftPath)
      setDraftExists(nextDraftExists)
      setDetailState('ready')
    } catch (error) {
      if (generation !== detailGenerationRef.current || controller.signal.aborted) return
      setDetail(null)
      setDetailError(errorMessage(error))
      setDetailState('error')
    }
  }, [])

  const openProblem = useCallback(
    async (slug: string) => {
      const saved = await saveNowRef.current()
      if (!saved) return
      void loadDetail(slug)
    },
    [loadDetail],
  )

  const openDaily = useCallback(async () => {
    if (dailyLoading) return
    setDailyLoading(true)
    setDailyError('')
    try {
      const daily = await rpc<DailyProblem>('daily', {})
      await openProblem(daily.slug)
    } catch (error) {
      setDailyError(`每日一题加载失败：${errorMessage(error)}`)
    } finally {
      setDailyLoading(false)
    }
  }, [dailyLoading, openProblem])

  const backToList = useCallback(async () => {
    const saved = await saveNowRef.current()
    if (!saved) return
    detailGenerationRef.current += 1
    setDetailGeneration(detailGenerationRef.current)
    detailAbortRef.current?.abort()
    detailAbortRef.current = null
    setSelectedSlug(null)
    setDetail(null)
    setDetailState('idle')
    setDetailError('')
    setLanguage('')
    setCode('')
    setSavedCode(null)
    setDraftPath('')
    setDraftExists(false)
    setSaveState('idle')
    setSaveError('')
    setEditorLoading(false)
    setEditorExpanded(false)
    setDetailPane('statement')
    setSolutionArticles([])
    setSolutionTotal(0)
    setSolutionState('idle')
    setSolutionError('')
    setSolutionLoadingMore(false)
    setOpenedSolution(null)
  }, [])

  const changeLanguage = useCallback(async (nextLanguage: string) => {
    if (nextLanguage === languageRef.current) return
    const saved = await saveNowRef.current()
    if (!saved) return
    const current = detailRef.current
    if (current === null) return
    const generation = detailGenerationRef.current
    const snippet =
      current.snippets.find((item) => item.langSlug === nextLanguage) ??
      (nextLanguage === 'text' ? { lang: '纯文本', langSlug: 'text', code: '' } : undefined)
    if (snippet === undefined) return

    setEditorLoading(true)
    try {
      let nextCode = snippet.code
      let nextDraftPath = ''
      let nextDraftExists = false
      if (sessionIdRef.current !== '') {
        const draft = await rpc<DraftReadResult>('draft.read', {
          sessionId: sessionIdRef.current,
          id: current.id,
          slug: current.slug,
          lang: nextLanguage,
        })
        if (generation !== detailGenerationRef.current) return
        nextDraftPath = draft.path
        nextDraftExists = draft.exists === true
        if (draft.exists === true && typeof draft.content === 'string') nextCode = draft.content
      }
      if (generation !== detailGenerationRef.current) return
      writePreferredLanguage(nextLanguage)
      setLanguage(nextLanguage)
      setCode(nextCode)
      setSavedCode(nextCode)
      setDraftPath(nextDraftPath)
      setDraftExists(nextDraftExists)
      setSaveState('idle')
      setSaveError('')
    } catch (error) {
      if (generation !== detailGenerationRef.current) return
      setSaveError(`切换语言时读取草稿失败：${errorMessage(error)}`)
      setSaveState('error')
    } finally {
      setEditorLoading(false)
    }
  }, [])

  // -----------------------------------------------------------------------
  // Derived rendering values
  // -----------------------------------------------------------------------

  const statementHtml = useMemo(
    () => (detail === null ? '' : sanitizeLeetcodeHtml(detail.contentHtml)),
    [detail],
  )
  const hintHtmls = useMemo(() => {
    if (detail === null) return []
    return detail.hints.map((hint) => sanitizeLeetcodeHtml(String(hint))).filter((hint) => hint !== '')
  }, [detail])
  const statementText = useMemo(() => htmlToText(statementHtml), [statementHtml])
  const hintTexts = useMemo(() => hintHtmls.map(htmlToText).filter(Boolean), [hintHtmls])
  const detailDifficulty = detail === null ? 0 : difficultyLevelFromText(detail.difficulty)

  let saveLabel = '编辑后自动保存'
  if (saveState === 'saving') saveLabel = '保存中…'
  else if (saveState === 'error') saveLabel = '保存失败'
  else if (dirty) saveLabel = '即将自动保存…'
  else if (draftExists) saveLabel = '草稿已保存'
  else if (detail !== null) saveLabel = '编辑后自动保存'

  const listBusy = listState === 'loading' || listState === 'idle'
  const quote = appliedQuery === '' ? '' : `「${appliedQuery}」`

  // Snapshot sent to the Host so the leetcode_context Agent tool can read the
  // same thing the user sees (without screenshots or plugin-client access).
  const agentSnapshot = useMemo(() => {
    if (selectedSlug === null) {
      return {
        view: 'list',
        list: {
          query: appliedQuery,
          difficulty: difficultyFilter,
          total,
          loaded: problems.length,
          loading: listState === 'loading',
        },
      }
    }
    if (detailState === 'ready' && detail !== null) {
      return {
        view: 'detail',
        problem: {
          id: detail.id,
          slug: detail.slug,
          title: detail.translatedTitle || detail.title,
          titleEn: detail.title,
          difficulty: detail.difficulty,
          paid: detail.paid,
          tags: detail.tags,
          statement: statementText,
          hints: hintTexts,
        },
        editor: {
          language,
          languageLabel: detail.snippets.find((snippet) => snippet.langSlug === language)?.lang ?? language,
          languages: detail.snippets.map((snippet) => snippet.langSlug),
          code,
          draftPath,
          draftExists,
          hasUnsavedChanges: dirty,
        },
      }
    }
    return {
      view: detailState === 'error' ? 'error' : 'loading',
      slug: selectedSlug,
      message: detailState === 'error' ? detailError : '正在加载题目…',
    }
  }, [
    selectedSlug,
    detailState,
    detail,
    detailError,
    language,
    code,
    draftPath,
    draftExists,
    dirty,
    statementText,
    hintTexts,
    appliedQuery,
    difficultyFilter,
    total,
    problems.length,
    listState,
  ])

  useEffect(() => {
    if (sessionId === '') return
    const handle = window.setTimeout(() => {
      void rpc('context.publish', { sessionId, snapshot: agentSnapshot }).catch(() => undefined)
    }, SNAPSHOT_DEBOUNCE_MS)
    return () => window.clearTimeout(handle)
  }, [sessionId, agentSnapshot])

  useEffect(() => {
    if (sessionId === '') return
    return () => {
      void rpc('context.clear', { sessionId }).catch(() => undefined)
    }
  }, [sessionId])

  // -----------------------------------------------------------------------
  // Community solutions
  // -----------------------------------------------------------------------

  const openedSolutionHtml = useMemo(() => {
    if (openedSolution === null) return ''
    try {
      return sanitizeLeetcodeHtml(String(marked.parse(openedSolution.content)))
    } catch {
      return ''
    }
  }, [openedSolution])

  const solutionsKey =
    detailPane === 'solutions' && detailState === 'ready' && detail !== null
      ? `${detail.slug}:${solutionReloadKey}`
      : null

  useEffect(() => {
    if (solutionsKey === null || detail === null) return
    const controller = new AbortController()
    setSolutionState('loading')
    setSolutionError('')
    setSolutionArticles([])
    setSolutionTotal(0)
    setSolutionLoadingMore(false)
    setOpenedSolution(null)
    rpc<SolutionListResult>(
      'solutions',
      { slug: detail.slug, limit: SOLUTION_PAGE_SIZE, skip: 0, maxChars: SOLUTION_MAX_CHARS },
      controller.signal,
    )
      .then((result) => {
        if (controller.signal.aborted) return
        setSolutionArticles(result.articles)
        setSolutionTotal(Math.max(result.total, result.articles.length))
        setSolutionState('ready')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setSolutionError(errorMessage(error))
        setSolutionState('error')
      })
    return () => controller.abort()
  }, [solutionsKey, detail])

  const loadMoreSolutions = useCallback(async () => {
    if (detail === null || solutionState !== 'ready' || solutionLoadingMore) return
    setSolutionLoadingMore(true)
    setSolutionError('')
    try {
      const result = await rpc<SolutionListResult>('solutions', {
        slug: detail.slug,
        limit: SOLUTION_PAGE_SIZE,
        skip: solutionArticles.length,
        maxChars: SOLUTION_MAX_CHARS,
      })
      setSolutionArticles((previous) => {
        const seen = new Set(previous.map((article) => article.slug))
        return [...previous, ...result.articles.filter((article) => !seen.has(article.slug))]
      })
      setSolutionTotal(Math.max(result.total, solutionArticles.length + result.articles.length))
    } catch (error) {
      setSolutionError(errorMessage(error))
    } finally {
      setSolutionLoadingMore(false)
    }
  }, [detail, solutionState, solutionLoadingMore, solutionArticles.length])

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------

  return (
    <div className="lc-root">
      <header className="lc-header">
        <div className="lc-brand">
          <span className="lc-brand-mark">
            <LeetcodeMark size={16} />
          </span>
          <span className="lc-brand-text">
            <span className="lc-brand-title">LeetCode</span>
            <span className="lc-brand-subtitle">力扣中国站 · 题目浏览</span>
          </span>
        </div>
        <div className="lc-header-actions">
          <button
            type="button"
            className="lc-daily-btn"
            disabled={dailyLoading}
            title="打开今天的每日一题"
            onClick={() => {
              void openDaily()
            }}
          >
            {dailyLoading ? '加载中…' : '每日一题'}
          </button>
          <span className="lc-chip">只读</span>
          <button
            type="button"
            className="lc-text-btn"
            title="刷新题目列表"
            onClick={() => setListReloadKey((key) => key + 1)}
          >
            刷新
          </button>
        </div>
      </header>

      {dailyError !== '' && (
        <div className="lc-error-banner" role="alert">
          <span className="lc-error-text">{dailyError}</span>
          <button
            type="button"
            className="lc-link-btn"
            onClick={() => {
              setDailyError('')
              void openDaily()
            }}
          >
            重试
          </button>
          <button type="button" className="lc-link-btn" onClick={() => setDailyError('')}>
            关闭
          </button>
        </div>
      )}

      {selectedSlug === null ? (
        <div className="lc-list-view">
          <div className="lc-filters">
            <div className="lc-search-wrap">
              <span className="lc-search-icon" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.6-3.6" strokeLinecap="round" />
                </svg>
              </span>
              <input
                type="search"
                className="lc-search"
                value={query}
                placeholder="搜索题目，例如「链表」「DP」"
                aria-label="搜索 LeetCode 题目"
                onChange={(event) => setQuery(event.target.value)}
              />
              {query !== '' && (
                <button
                  type="button"
                  className="lc-search-clear"
                  aria-label="清空搜索"
                  onClick={() => setQuery('')}
                >
                  ×
                </button>
              )}
            </div>
            <div className="lc-filter-row">
              <div className="lc-chips" role="group" aria-label="按难度筛选">
                {[0, 1, 2, 3].map((level) => (
                  <button
                    key={level}
                    type="button"
                    className={`lc-filter-chip${difficultyFilter === level ? ' is-active' : ''}`}
                    aria-pressed={difficultyFilter === level}
                    onClick={() => setDifficultyFilter(level)}
                  >
                    {DIFFICULTY_LABELS[level]}
                  </button>
                ))}
              </div>
              <span className="lc-filter-count" aria-live="polite">
                {listBusy ? '加载中…' : quote === '' ? `共 ${total.toLocaleString('zh-CN')} 题` : `${quote}共 ${total.toLocaleString('zh-CN')} 题`}
              </span>
            </div>
          </div>

          {listError !== '' && (
            <div className="lc-error-banner" role="alert">
              <span className="lc-error-text">
                {listState === 'error' ? listError || '题目列表加载失败' : `加载更多失败：${listError}`}
              </span>
              <button
                type="button"
                className="lc-link-btn"
                onClick={() => {
                  if (listState === 'error') setListReloadKey((key) => key + 1)
                  else void loadMore()
                }}
              >
                重试
              </button>
            </div>
          )}

          {listBusy && (
            <div className="lc-empty">
              <span className="lc-spinner" aria-hidden="true" />
              <span>正在加载 LeetCode 题目…</span>
            </div>
          )}

          {listState === 'ready' && problems.length === 0 && (
            <div className="lc-empty">
              <span>没有找到符合条件的题目，换个关键词或难度试试。</span>
            </div>
          )}

          {listState === 'ready' && problems.length > 0 && (
            <>
              <div className="lc-list">
                {problems.map((problem) => (
                  <button
                    key={problem.slug}
                    type="button"
                    className="lc-row"
                    title={problem.title}
                    onClick={() => {
                      void openProblem(problem.slug)
                    }}
                  >
                    <span className="lc-row-number">{problem.id}</span>
                    <span className="lc-row-title">{problem.title}</span>
                    {problem.paid && <span className="lc-paid">会员</span>}
                    <DifficultyBadge level={problem.difficulty} />
                  </button>
                ))}
              </div>
              <div className="lc-list-footer">
                <span>
                  已加载 {problems.length.toLocaleString('zh-CN')} / {total.toLocaleString('zh-CN')} 题
                </span>
                {problems.length < total ? (
                  <button
                    type="button"
                    className="lc-load-more"
                    disabled={loadingMore}
                    onClick={() => {
                      void loadMore()
                    }}
                  >
                    {loadingMore ? '加载中…' : '加载更多'}
                  </button>
                ) : (
                  <span className="lc-list-end">已全部加载</span>
                )}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className={`lc-detail-view${editorExpanded ? ' lc-detail-view--editor-expanded' : ''}`}>
          <div className="lc-detail-topbar">
            <button
              type="button"
              className="lc-back"
              onClick={() => {
                void backToList()
              }}
            >
              <span aria-hidden="true">←</span> 题目列表
            </button>
            {detailState === 'ready' && detail !== null && (
              <span className="lc-topbar-number">#{detail.id}</span>
            )}
          </div>

          {detailState === 'loading' && (
            <div className="lc-empty">
              <span className="lc-spinner" aria-hidden="true" />
              <span>正在读取题面…</span>
            </div>
          )}

          {detailState === 'error' && (
            <div className="lc-state-error">
              <p className="lc-state-error-title">题目加载失败</p>
              <p className="lc-state-error-detail">{detailError}</p>
              <div className="lc-state-actions">
                <button
                  type="button"
                  className="lc-btn lc-btn-primary"
                  onClick={() => {
                    if (selectedSlug !== null) void loadDetail(selectedSlug)
                  }}
                >
                  重试
                </button>
                <button type="button" className="lc-btn" onClick={() => { void backToList() }}>
                  返回列表
                </button>
              </div>
            </div>
          )}

          {detailState === 'ready' && detail !== null && (
            <>
              <div className="lc-detail-head">
                <div className="lc-detail-title-row">
                  <span className="lc-detail-number">#{detail.id}</span>
                  <h2 className="lc-detail-title">{detail.translatedTitle || detail.title}</h2>
                  <DifficultyBadge level={detailDifficulty} />
                  {detail.paid && <span className="lc-paid">会员</span>}
                </div>
                {(detail.translatedTitle === '' || detail.translatedTitle !== detail.title) && (
                  <div className="lc-detail-sub">{detail.title}</div>
                )}
                {detail.tags.length > 0 && (
                  <div className="lc-tags">
                    {detail.tags.map((tag) => (
                      <span className="lc-tag" key={tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="lc-detail-tabs" role="tablist" aria-label="题目详情">
                <button
                  type="button"
                  role="tab"
                  aria-selected={detailPane === 'statement'}
                  className={`lc-detail-tab${detailPane === 'statement' ? ' is-active' : ''}`}
                  onClick={() => setDetailPane('statement')}
                >
                  题目
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={detailPane === 'solutions'}
                  className={`lc-detail-tab${detailPane === 'solutions' ? ' is-active' : ''}`}
                  onClick={() => {
                    setEditorExpanded(false)
                    setDetailPane('solutions')
                  }}
                >
                  题解
                </button>
              </div>

              {detailPane === 'statement' && (
                <>
                  <div className="lc-statement-scroll">
                {statementHtml !== '' ? (
                  <div className="lc-statement" dangerouslySetInnerHTML={{ __html: statementHtml }} />
                ) : (
                  <div className="lc-state-line">这道题暂时没有可显示的题面。</div>
                )}
                {hintHtmls.length > 0 && (
                  <details className="lc-hints">
                    <summary>提示（{hintHtmls.length}）</summary>
                    {hintHtmls.map((hint, index) => (
                      <div
                        // Hints are independent HTML documents from LeetCode.
                        className="lc-hint lc-statement"
                        key={`hint-${index}`}
                        dangerouslySetInnerHTML={{ __html: hint }}
                      />
                    ))}
                  </details>
                )}
              </div>

              <section className="lc-editor-section" aria-label="代码草稿">
                <div className="lc-editor-toolbar">
                  <label className="lc-lang-label">
                    <span>语言</span>
                    <select
                      className="lc-select"
                      value={language}
                      disabled={editorLoading || saveState === 'saving'}
                      aria-label="选择编程语言"
                      onChange={(event) => {
                        void changeLanguage(event.target.value)
                      }}
                    >
                      {detail.snippets.length > 0 ? (
                        detail.snippets.map((snippet) => (
                          <option key={snippet.langSlug} value={snippet.langSlug}>
                            {snippet.lang}
                          </option>
                        ))
                      ) : (
                        <option value="text">纯文本</option>
                      )}
                    </select>
                  </label>
                  <span className="lc-save-status" data-state={saveState} aria-live="polite">
                    {saveLabel}
                  </span>
                  <button
                    type="button"
                    className="lc-save-button"
                    disabled={!dirty || saveState === 'saving' || editorLoading}
                    onClick={() => {
                      void saveNow()
                    }}
                  >
                    {saveState === 'saving' ? '保存中…' : '保存'}
                  </button>
                  <button
                    type="button"
                    className="lc-expand-button"
                    aria-expanded={editorExpanded}
                    title={editorExpanded ? '还原题面与编辑区' : '展开编辑区，暂时隐藏题面'}
                    onClick={() => setEditorExpanded((expanded) => !expanded)}
                  >
                    {editorExpanded ? '还原' : '展开编辑区'}
                  </button>
                </div>
                <div className="lc-draft-row">
                  <span className="lc-draft-label">草稿</span>
                  <code className="lc-draft-path" title={draftPath || '编辑后会自动创建草稿'}>
                    {draftPath || '编辑后自动保存'}
                  </code>
                </div>
                {saveState === 'error' && saveError !== '' && (
                  <div className="lc-inline-error" role="alert">
                    <span>{saveError}</span>
                    <button
                      type="button"
                      className="lc-link-btn"
                      onClick={() => {
                        void saveNow()
                      }}
                    >
                      重试
                    </button>
                  </div>
                )}
                <div className="lc-editor-shell">
                  {editorLoading && <div className="lc-editor-loading">正在切换语言…</div>}
                  <CodeEditor
                    value={code}
                    language={language}
                    onChange={setCode}
                    onSave={() => {
                      void saveNow()
                    }}
                  />
                </div>
              </section>
                </>
              )}

              {detailPane === 'solutions' && (
                <div className="lc-solutions-view" role="tabpanel" aria-label="题解">
                  {openedSolution === null ? (
                    <>
                      <div className="lc-solutions-toolbar">
                        <span className="lc-solutions-count">
                          {solutionState === 'ready'
                            ? `共 ${solutionTotal.toLocaleString('zh-CN')} 篇题解 · 按热度排序`
                            : '社区题解'}
                        </span>
                        <button
                          type="button"
                          className="lc-link-btn"
                          title="重新加载题解列表"
                          onClick={() => setSolutionReloadKey((key) => key + 1)}
                        >
                          刷新
                        </button>
                      </div>

                      {(solutionState === 'idle' || solutionState === 'loading') && (
                        <div className="lc-empty">
                          <span className="lc-spinner" aria-hidden="true" />
                          <span>正在加载题解…</span>
                        </div>
                      )}

                      {solutionState === 'error' && (
                        <div className="lc-state-error" role="alert">
                          <p className="lc-state-error-title">题解加载失败</p>
                          <p className="lc-state-error-detail">{solutionError}</p>
                          <div className="lc-state-actions">
                            <button
                              type="button"
                              className="lc-btn lc-btn-primary"
                              onClick={() => setSolutionReloadKey((key) => key + 1)}
                            >
                              重试
                            </button>
                          </div>
                        </div>
                      )}

                      {solutionState === 'ready' && (
                        <div className="lc-solutions-scroll" key="solution-list">
                          <p className="lc-solutions-hint">题解由社区用户撰写，并非官方题解，仅供参考。</p>
                          {solutionArticles.length === 0 && (
                            <div className="lc-state-line">这道题暂时还没有社区题解。</div>
                          )}
                          {solutionArticles.map((article) => (
                            <button
                              key={article.slug}
                              type="button"
                              className="lc-solution-card"
                              onClick={() => setOpenedSolution(article)}
                            >
                              <span className="lc-solution-card-title">{article.title}</span>
                              <span className="lc-solution-card-meta">
                                {article.upvotes.toLocaleString('zh-CN')} 赞 · {formatSolutionDate(article.createdAt)}
                              </span>
                              {solutionExcerpt(article.content) !== '' && (
                                <span className="lc-solution-card-excerpt">
                                  {solutionExcerpt(article.content)}
                                </span>
                              )}
                            </button>
                          ))}
                          {solutionError !== '' && (
                            <div className="lc-inline-error" role="alert">
                              <span>加载更多失败：{solutionError}</span>
                              <button
                                type="button"
                                className="lc-link-btn"
                                onClick={() => {
                                  void loadMoreSolutions()
                                }}
                              >
                                重试
                              </button>
                            </div>
                          )}
                          <div className="lc-solutions-footer">
                            <span>
                              已加载 {solutionArticles.length.toLocaleString('zh-CN')} /{' '}
                              {solutionTotal.toLocaleString('zh-CN')} 篇
                            </span>
                            {solutionArticles.length < solutionTotal ? (
                              <button
                                type="button"
                                className="lc-load-more"
                                disabled={solutionLoadingMore}
                                onClick={() => {
                                  void loadMoreSolutions()
                                }}
                              >
                                {solutionLoadingMore ? '加载中…' : '加载更多题解'}
                              </button>
                            ) : (
                              <span className="lc-list-end">已全部加载</span>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="lc-solutions-scroll" key={`solution-article-${openedSolution.slug}`}>
                      <div className="lc-solution-detail-head">
                        <button
                          type="button"
                          className="lc-back"
                          onClick={() => setOpenedSolution(null)}
                        >
                          <span aria-hidden="true">←</span> 全部题解
                        </button>
                        <h3 className="lc-solution-detail-title">{openedSolution.title}</h3>
                        <div className="lc-solution-card-meta">
                          {openedSolution.upvotes.toLocaleString('zh-CN')} 赞 ·{' '}
                          {formatSolutionDate(openedSolution.createdAt)}
                        </div>
                        {openedSolution.truncated && (
                          <p className="lc-state-line">
                            正文较长，仅显示前{' '}
                            {openedSolution.content.length.toLocaleString('zh-CN')} 字符（原文{' '}
                            {openedSolution.contentChars.toLocaleString('zh-CN')} 字）。
                          </p>
                        )}
                      </div>
                      {openedSolutionHtml !== '' ? (
                        <div
                          className="lc-statement lc-solution-body"
                          dangerouslySetInnerHTML={{ __html: openedSolutionHtml }}
                        />
                      ) : (
                        <pre className="lc-solution-raw">{openedSolution.content}</pre>
                      )}
                      <div className="lc-solution-source">
                        题解来自 LeetCode 中国站社区用户，并非官方题解；请自行判断。
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

/** One row in the sidebar's More menu. It opens the session's right sidebar. */
export function LeetcodeMenuRow(props: { onDismiss?: () => void }) {
  const [error, setError] = useState('')

  function open(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault()
    try {
      const ctx = getClientContext()
      const sidebarRight = ctx?.sidebarRight ?? ctx?.get?.('sidebarRight')
      if (!sidebarRight || typeof sidebarRight.openTab !== 'function') {
        throw new Error('sidebarRight 服务不可用')
      }
      sidebarRight.openTab(LEETCODE_TAB_KIND)
      setError('')
      props.onDismiss?.()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  const noSession = /no session|session surface|not mounted|没有.*会话/i.test(error)

  return (
    <div className="lc-menu-wrap">
      <button type="button" className="lc-menu-row" role="menuitem" onClick={open}>
        <span className="lc-menu-icon">
          <LeetcodeMark size={15} />
        </span>
        <span className="lc-menu-label">LeetCode</span>
        <span className="lc-menu-hint">右侧打开</span>
      </button>
      {error !== '' && (
        <div className="lc-menu-error" role="alert">
          {noSession ? '请先打开一个会话，再使用 LeetCode。' : `无法打开 LeetCode：${error}`}
        </div>
      )}
    </div>
  )
}
