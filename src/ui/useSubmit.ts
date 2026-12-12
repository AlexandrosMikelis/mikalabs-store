import { useCallback, useEffect, useRef, useState } from 'react'

export type Submit<T> = {
  /** Runs the action. A call made while one is already running is ignored and resolves undefined. */
  submit(): Promise<T | undefined>
  busy: boolean
  /** What the last run failed with, or null. */
  error: unknown
  clear(): void
}

/**
 * Wraps a form's action so a double click sends one request, and so the page has `busy` and
 * `error` to render. Failures are kept in `error`, not thrown.
 */
export function useSubmit<T>(fn: () => Promise<T>): Submit<T> {
  const latest = useRef(fn)
  const running = useRef(false)
  const mounted = useRef(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  useEffect(() => {
    latest.current = fn
  })
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const submit = useCallback(async (): Promise<T | undefined> => {
    if (running.current) return undefined
    running.current = true
    setBusy(true)
    setError(null)
    try {
      return await latest.current()
    } catch (e) {
      if (mounted.current) setError(e)
      return undefined
    } finally {
      running.current = false
      if (mounted.current) setBusy(false)
    }
  }, [])

  const clear = useCallback(() => setError(null), [])
  return { submit, busy, error, clear }
}
