import { apiFetch } from './http.ts'
import type { Account, Profile, ProfileUpdate, Session } from './types.ts'

const ACCOUNT = '/api/v1/account'

// The server leaves a field out of its answer when the value is null. These fill the missing
// fields in, so the rest of the store can rely on the types in `types.ts`.
type Sparse<T> = { [K in keyof T]?: T[K] | null }

function toProfile(raw: Sparse<Profile> | null | undefined): Profile {
  return {
    handle: raw?.handle ?? null,
    displayName: raw?.displayName ?? '',
    bio: raw?.bio ?? null,
    website: raw?.website ?? null,
    links: raw?.links ?? [],
  }
}

type SparseAccount = Omit<Sparse<Account>, 'profile'> & { profile?: Sparse<Profile> | null }

function toAccount(raw: SparseAccount): Account {
  return {
    id: raw.id ?? '',
    email: raw.email ?? '',
    hasPassword: raw.hasPassword ?? false,
    providers: raw.providers ?? [],
    memberSince: raw.memberSince ?? '',
    profile: toProfile(raw.profile),
  }
}

type SparseSession = Omit<Sparse<Session>, 'account'> & { account?: SparseAccount | null }

function toSession(raw: SparseSession): Session {
  const account = raw.account === undefined || raw.account === null ? null : toAccount(raw.account)
  return {
    authenticated: account !== null && raw.authenticated === true,
    account: raw.authenticated === true ? account : null,
    csrfToken: raw.csrfToken ?? '',
    providers: raw.providers ?? [],
  }
}

export async function getSession(): Promise<Session> {
  return toSession(await apiFetch<SparseSession>('GET', `${ACCOUNT}/session`))
}

export function signUp(email: string, displayName: string): Promise<void> {
  return apiFetch('POST', `${ACCOUNT}/signup`, { email, displayName })
}

export function resendVerification(email: string): Promise<void> {
  return apiFetch('POST', `${ACCOUNT}/verify-email/resend`, { email })
}

export async function verifyEmail(token: string, password: string): Promise<Account> {
  return toAccount(await apiFetch<SparseAccount>('POST', `${ACCOUNT}/verify-email`, { token, password }))
}

export async function login(email: string, password: string): Promise<Account> {
  return toAccount(await apiFetch<SparseAccount>('POST', `${ACCOUNT}/login`, { email, password }))
}

export function logout(): Promise<void> {
  return apiFetch('POST', `${ACCOUNT}/logout`)
}

export function forgotPassword(email: string): Promise<void> {
  return apiFetch('POST', `${ACCOUNT}/password/forgot`, { email })
}

export function resetPassword(token: string, password: string): Promise<void> {
  return apiFetch('POST', `${ACCOUNT}/password/reset`, { token, password })
}

/** `currentPassword` is null for an account that has no password yet. */
export function changePassword(currentPassword: string | null, newPassword: string): Promise<void> {
  const body = currentPassword === null ? { newPassword } : { currentPassword, newPassword }
  return apiFetch('POST', `${ACCOUNT}/password/change`, body)
}

export async function getMe(): Promise<Account> {
  return toAccount(await apiFetch<SparseAccount>('GET', `${ACCOUNT}/me`))
}

/** `password` is null for an account that has no password. */
export function deleteMe(password: string | null): Promise<void> {
  return apiFetch('DELETE', `${ACCOUNT}/me`, password === null ? undefined : { password })
}

export async function updateProfile(profile: ProfileUpdate): Promise<Profile> {
  return toProfile(await apiFetch<Sparse<Profile>>('PUT', `${ACCOUNT}/me/profile`, profile))
}

export async function setHandle(handle: string): Promise<Profile> {
  return toProfile(await apiFetch<Sparse<Profile>>('PUT', `${ACCOUNT}/me/handle`, { handle }))
}

export async function isHandleAvailable(handle: string): Promise<boolean> {
  const answer = await apiFetch<{ available: boolean }>('GET', `${ACCOUNT}/handles/${encodeURIComponent(handle)}/available`)
  return answer.available
}
