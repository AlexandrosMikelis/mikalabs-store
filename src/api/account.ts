import { apiFetch } from './http.ts'
import type { Account, Profile, ProfileUpdate, Session } from './types.ts'

const ACCOUNT = '/api/v1/account'

export function getSession(): Promise<Session> {
  return apiFetch('GET', `${ACCOUNT}/session`)
}

export function signUp(email: string, displayName: string): Promise<void> {
  return apiFetch('POST', `${ACCOUNT}/signup`, { email, displayName })
}

export function resendVerification(email: string): Promise<void> {
  return apiFetch('POST', `${ACCOUNT}/verify-email/resend`, { email })
}

export function verifyEmail(token: string, password: string): Promise<Account> {
  return apiFetch('POST', `${ACCOUNT}/verify-email`, { token, password })
}

export function login(email: string, password: string): Promise<Account> {
  return apiFetch('POST', `${ACCOUNT}/login`, { email, password })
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

export function getMe(): Promise<Account> {
  return apiFetch('GET', `${ACCOUNT}/me`)
}

/** `password` is null for an account that has no password. */
export function deleteMe(password: string | null): Promise<void> {
  return apiFetch('DELETE', `${ACCOUNT}/me`, password === null ? undefined : { password })
}

export function updateProfile(profile: ProfileUpdate): Promise<Profile> {
  return apiFetch('PUT', `${ACCOUNT}/me/profile`, profile)
}

export function setHandle(handle: string): Promise<Profile> {
  return apiFetch('PUT', `${ACCOUNT}/me/handle`, { handle })
}

export async function isHandleAvailable(handle: string): Promise<boolean> {
  const answer = await apiFetch<{ available: boolean }>('GET', `${ACCOUNT}/handles/${encodeURIComponent(handle)}/available`)
  return answer.available
}
