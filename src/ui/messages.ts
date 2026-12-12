import { ApiError, NETWORK_ERROR } from '../api/http.ts'

const GENERAL = 'Something went wrong. Try again.'

const SENTENCES: Record<string, string> = {
  [NETWORK_ERROR]: 'We can’t reach the store right now. Check your connection and try again.',
  UNAUTHENTICATED: 'You need to sign in to do that.',
  ACCESS_DENIED: 'That wasn’t allowed. Reload the page and try again.',
  REAUTHENTICATION_REQUIRED: 'For your security, sign out, sign in again, and then retry.',
  TOKEN_INVALID: 'This link is no longer valid. It may have expired or already been used.',
  HANDLE_TAKEN: 'That handle is taken or reserved.',
  CONFLICT: 'That couldn’t be saved because something changed. Reload the page and try again.',
  RESOURCE_NOT_FOUND: 'We couldn’t find that.',
  MALFORMED_REQUEST: 'That request couldn’t be read. Reload the page and try again.',
  INTERNAL_ERROR: 'Something went wrong on our side. Try again in a moment.',
  UPSTREAM_UNAVAILABLE: 'The store is having trouble right now. Try again in a moment.',
}

function waitSentence(seconds: number | undefined): string {
  if (seconds === undefined) return 'Too many attempts. Wait a moment and try again.'
  if (seconds <= 60) return `Too many attempts. Try again in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}.`
  const minutes = Math.ceil(seconds / 60)
  return `Too many attempts. Try again in ${minutes} minutes.`
}

/**
 * Turns a failed call into one plain sentence. `overrides` lets a page say something more specific
 * for a code (for example "The password is wrong." for a 401 on the delete page).
 */
export function messageFor(error: unknown, overrides: Partial<Record<string, string>> = {}): string {
  if (!(error instanceof ApiError)) return GENERAL
  const { code, detail, errors, requestId } = error.problem
  const override = overrides[code]
  if (override !== undefined) return override
  if (code === 'RATE_LIMITED') return waitSentence(error.retryAfterSeconds)
  if (code === 'VALIDATION_FAILED') {
    if (errors !== undefined && errors.length > 0) return 'Check the highlighted fields and try again.'
    return detail ?? 'That wasn’t accepted. Check what you entered and try again.'
  }
  const known = SENTENCES[code]
  if (known !== undefined) return known
  return requestId ? `${GENERAL} If it keeps happening, quote reference ${requestId}.` : GENERAL
}

/** The server's per-field messages, keyed by field name. Empty for anything but a validation refusal. */
export function fieldErrorsFrom(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {}
  const result: Record<string, string> = {}
  for (const fieldError of error.problem.errors ?? []) {
    result[fieldError.field] ??= fieldError.message
  }
  return result
}
