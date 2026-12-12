import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { getSession } from '../api/account.ts'
import { setCsrfSource } from '../api/http.ts'
import type { Account, Session } from '../api/types.ts'

export type SessionStatus = 'loading' | 'ready' | 'unreachable'

export type SessionValue = {
  status: SessionStatus
  /** The signed-in account, or null when signed out (or not yet known). */
  account: Account | null
  /** Names of the provider sign-ins the server has switched on (for example `google`). Empty until known. */
  providers: string[]
  /** Reads the session again. Call after sign-in, verification and sign-out: the CSRF token changes. */
  refresh(): Promise<Session>
  setAccount(account: Account | null): void
  /**
   * The person chose to leave (signed out, or deleted the account). Clears the account at once and
   * remembers that it was deliberate, so private pages send them home, not to the sign-in page.
   */
  markSignedOut(notice?: string): void
  /** True from a deliberate sign-out until someone signs in again. */
  leftOnPurpose: boolean
  /** A sentence to show on the home page after a deliberate departure, if one was given. */
  departureNotice: string | null
  /** Reads the session again and says whether the person is still signed in. For ambiguous 401s. */
  confirmSignedIn(): Promise<boolean>
}

const SessionContext = createContext<SessionValue | null>(null)

/** After this long away, coming back to the tab reads the session again. */
const REFOCUS_AFTER_MS = 5 * 60_000

/**
 * Owns "who is signed in" and the CSRF token. Both live in memory only: nothing is written to
 * browser storage, and the session cookie itself is HttpOnly on the API's host.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>('loading')
  const [account, setAccountState] = useState<Account | null>(null)
  const [providers, setProviders] = useState<string[]>([])
  const [leftOnPurpose, setLeftOnPurpose] = useState(false)
  const [departureNotice, setDepartureNotice] = useState<string | null>(null)
  const csrfToken = useRef<string | null>(null)
  const lastRead = useRef(0)

  const setAccount = useCallback((next: Account | null) => {
    setAccountState(next)
    if (next !== null) setLeftOnPurpose(false)
  }, [])

  const markSignedOut = useCallback((notice?: string) => {
    setAccountState(null)
    setLeftOnPurpose(true)
    setDepartureNotice(notice ?? null)
  }, [])

  const refresh = useCallback(async (): Promise<Session> => {
    try {
      const session = await getSession()
      csrfToken.current = session.csrfToken
      lastRead.current = Date.now()
      setAccount(session.account)
      // Keep the same list when nothing changed, so readers do not redraw on every read.
      setProviders((current) => (current.join() === session.providers.join() ? current : session.providers))
      setStatus('ready')
      return session
    } catch (error) {
      setStatus((current) => (current === 'ready' ? current : 'unreachable'))
      throw error
    }
  }, [setAccount])

  const confirmSignedIn = useCallback(async () => (await refresh()).authenticated, [refresh])

  useEffect(() => {
    setCsrfSource(
      () => csrfToken.current,
      async () => (await refresh()).csrfToken,
    )
    // The state changes only after the network answer arrives, not synchronously in this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh().catch(() => undefined)

    const onFocus = () => {
      if (Date.now() - lastRead.current > REFOCUS_AFTER_MS) refresh().catch(() => undefined)
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refresh])

  const value = useMemo(
    () => ({ status, account, providers, refresh, setAccount, confirmSignedIn, markSignedOut, leftOnPurpose, departureNotice }),
    [status, account, providers, refresh, setAccount, confirmSignedIn, markSignedOut, leftOnPurpose, departureNotice],
  )
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext)
  if (value === null) throw new Error('useSession must be used inside <SessionProvider>')
  return value
}
