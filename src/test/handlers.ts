import { http, HttpResponse, type HttpHandler } from 'msw'
import type { Account, Problem, Session } from '../api/types.ts'

export const API = 'http://api.test/api/v1/account'

export function anAccount(overrides: Partial<Account> = {}): Account {
  return {
    id: '0193b1a0-0000-7000-8000-000000000001',
    email: 'name@example.test',
    hasPassword: true,
    providers: [],
    memberSince: '2026-12-01T10:00:00Z',
    profile: { handle: 'ada', displayName: 'Ada Lovelace', bio: null, website: null, links: [] },
    ...overrides,
  }
}

export function aSession(account: Account | null, csrfToken = 'csrf-1'): Session {
  return { authenticated: account !== null, account, csrfToken, providers: [] }
}

/** Answers `GET /session` with the given account (or signed out). */
export function sessionHandler(account: Account | null, csrfToken = 'csrf-1'): HttpHandler {
  return http.get(`${API}/session`, () => HttpResponse.json(aSession(account, csrfToken)))
}

/** A problem document as the server writes it. */
export function problem(status: number, code: string, extra: Partial<Problem> = {}, headers: Record<string, string> = {}) {
  return HttpResponse.json(
    { type: 'about:blank', title: code, status, code, requestId: 'req-123', ...extra },
    { status, headers: { 'Content-Type': 'application/problem+json', ...headers } },
  )
}
