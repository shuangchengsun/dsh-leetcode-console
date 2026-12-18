/**
 * Client-side helpers for talking to the plugin's Host RPC channel.
 */

export interface ProblemSummary {
  id: string
  slug: string
  title: string
  difficulty: number
  paid: boolean
}

export interface ProblemListResult {
  problems: ProblemSummary[]
  total: number
  fetchedAt: string
}

export interface DailyProblem {
  date: string
  id: string
  slug: string
  title: string
  difficulty: string
}

export interface CodeSnippet {
  lang: string
  langSlug: string
  code: string
}

export interface ProblemDetail {
  id: string
  slug: string
  title: string
  translatedTitle: string
  contentHtml: string
  difficulty: string
  paid: boolean
  hints: string[]
  snippets: CodeSnippet[]
  tags: string[]
}

export interface DraftReadResult {
  exists: boolean
  path: string
  content?: string
}

export interface DraftSaveResult {
  path: string
  bytes: number
}

export interface SolutionArticle {
  title: string
  slug: string
  upvotes: number
  createdAt: string
  content: string
  contentChars: number
  truncated: boolean
}

export interface SolutionListResult {
  slug: string
  total: number
  skip: number
  limit: number
  maxChars: number
  articles: SolutionArticle[]
}

export const LEETCODE_TAB_KIND = 'leetcode-console'
export const RPC_CHANNEL = '/leetcode-console'

let clientContext: any = null

/** Called once from apply() so non-React helpers can reach ctx services. */
export function setClientContext(ctx: any): void {
  clientContext = ctx
}

export function getClientContext(): any {
  return clientContext
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/**
 * Call one of our Host endpoints. The Host validates the owner peer and
 * returns a typed { ok, value } / { ok, error } result.
 */
export async function rpc<T>(endpoint: string, payload: unknown, signal?: AbortSignal): Promise<T> {
  const ctx = clientContext
  const connection = ctx?.connection ?? ctx?.get?.('connection')
  if (!connection || !connection.rpc || typeof connection.rpc.call !== 'function') {
    throw new Error('DSH connection 服务不可用，无法加载 LeetCode 数据。')
  }
  const result = await connection.rpc.call(RPC_CHANNEL, endpoint, payload, signal) as any
  if (result && result.ok === true) return result.value as T
  const message = result?.error?.message
  throw new Error(typeof message === 'string' && message !== '' ? message : 'LeetCode 请求失败')
}
