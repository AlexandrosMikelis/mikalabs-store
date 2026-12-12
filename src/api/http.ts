import type { FieldError, Problem } from './types.ts'

const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? ''

/** Synthetic code for a request that never reached the API (offline, server down, blocked). */
export const NETWORK_ERROR = 'NETWORK_ERROR'

const CSRF_HEADER = 'X-CSRF-TOKEN'

export type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

/** A refused or failed API call. `problem.code` is what callers switch on. */
export class ApiError extends Error {
  readonly problem: Problem
  readonly retryAfterSeconds?: number

  constructor(problem: Problem, retryAfterSeconds?: number) {
    super(`API error ${problem.code}`)
    this.name = 'ApiError'
    this.problem = problem
    this.retryAfterSeconds = retryAfterSeconds
  }
}

let currentToken: () => string | null = () => null
let refreshToken: () => Promise<string> = () => Promise.reject(new Error('No CSRF source configured'))

/**
 * Tells the API layer where the CSRF token lives. The session provider owns the token (in memory
 * only) and knows how to fetch a fresh one.
 */
export function setCsrfSource(get: () => string | null, refresh: () => Promise<string>): void {
  currentToken = get
  refreshToken = refresh
}

/**
 * Calls the API with credentials. Writes carry the CSRF header; a write refused with
 * 403 ACCESS_DENIED (which is how a stale token looks) is retried once with a fresh token.
 */
export async function apiFetch<T>(method: Method, path: string, body?: unknown): Promise<T> {
  const isWrite = method !== 'GET'
  if (!isWrite) return parse<T>(await send(method, path, body, null))

  const token = currentToken() ?? (await refreshToken())
  const first = await send(method, path, body, token)
  if (first.status !== 403) return parse<T>(first)

  const refused = await toApiError(first)
  if (refused.problem.code !== 'ACCESS_DENIED') throw refused
  return parse<T>(await send(method, path, body, await refreshToken()))
}

async function send(method: Method, path: string, body: unknown, token: string | null): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token !== null) headers[CSRF_HEADER] = token
  try {
    return await fetch(BASE_URL + path, {
      method,
      credentials: 'include',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError({ status: 0, code: NETWORK_ERROR })
  }
}

async function parse<T>(response: Response): Promise<T> {
  if (!response.ok) throw await toApiError(response)
  const text = await response.text()
  if (text === '') return undefined as T
  return JSON.parse(text) as T
}

async function toApiError(response: Response): Promise<ApiError> {
  const retryAfter = Number.parseInt(response.headers.get('Retry-After') ?? '', 10)
  const retryAfterSeconds = Number.isFinite(retryAfter) && retryAfter >= 0 ? retryAfter : undefined
  return new ApiError(await readProblem(response), retryAfterSeconds)
}

async function readProblem(response: Response): Promise<Problem> {
  const fallback: Problem = { status: response.status, code: 'INTERNAL_ERROR' }
  let parsed: unknown
  try {
    parsed = JSON.parse(await response.text())
  } catch {
    return fallback
  }
  if (typeof parsed !== 'object' || parsed === null) return fallback
  const doc = parsed as Record<string, unknown>
  if (typeof doc.code !== 'string') return fallback
  return {
    status: response.status,
    code: doc.code,
    detail: typeof doc.detail === 'string' ? doc.detail : undefined,
    requestId: typeof doc.requestId === 'string' ? doc.requestId : undefined,
    errors: Array.isArray(doc.errors) ? doc.errors.filter(isFieldError) : undefined,
  }
}

function isFieldError(value: unknown): value is FieldError {
  if (typeof value !== 'object' || value === null) return false
  const e = value as Record<string, unknown>
  return typeof e.field === 'string' && typeof e.code === 'string' && typeof e.message === 'string'
}
