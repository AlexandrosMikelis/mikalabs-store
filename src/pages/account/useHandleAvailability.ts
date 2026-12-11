import { useEffect, useState } from 'react'
import { isHandleAvailable } from '../../api/account.ts'

export type Availability = 'idle' | 'invalid' | 'checking' | 'available' | 'taken' | 'unknown'

export const HANDLE_MIN = 3
export const HANDLE_MAX = 30
const HANDLE_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** How long to wait after the last keystroke before asking the server. */
const DEBOUNCE_MS = 400

export function isValidHandle(handle: string): boolean {
  return handle.length >= HANDLE_MIN && handle.length <= HANDLE_MAX && HANDLE_PATTERN.test(handle)
}

type Answer = { handle: string; state: 'available' | 'taken' | 'unknown' }

/**
 * Says whether a typed handle is free. The pattern is checked locally first; the server is asked
 * only after the person pauses, and an answer for an older value is ignored. If the check itself
 * fails (rate limit, network), the result is "unknown" and saving is still allowed: the server
 * decides at save time.
 */
export function useHandleAvailability(handle: string, current: string | null): Availability {
  const [answer, setAnswer] = useState<Answer | null>(null)
  const skip = handle === '' || handle === current
  const valid = isValidHandle(handle)

  useEffect(() => {
    if (skip || !valid) return
    let cancelled = false
    const timer = setTimeout(() => {
      isHandleAvailable(handle).then(
        (available) => {
          if (!cancelled) setAnswer({ handle, state: available ? 'available' : 'taken' })
        },
        () => {
          if (!cancelled) setAnswer({ handle, state: 'unknown' })
        },
      )
    }, DEBOUNCE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [handle, skip, valid])

  if (skip) return 'idle'
  if (!valid) return 'invalid'
  return answer !== null && answer.handle === handle ? answer.state : 'checking'
}
