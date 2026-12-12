import type { ReactNode } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router'
import { PATHS } from '../routes.ts'
import { safeReturnPath } from './returnPath.ts'
import { useSession } from './SessionProvider.tsx'

/** While the session is unknown, show nothing private; if the API cannot be reached, say so. */
export function SessionGate({ children }: { children: ReactNode }) {
  const { status, refresh } = useSession()
  if (status === 'loading') return <div className="session-wait" aria-busy="true" />
  if (status === 'unreachable') {
    return (
      <div className="session-unreachable" role="alert">
        <p>We can&rsquo;t reach the store right now. Check your connection and try again.</p>
        <button type="button" className="btn btn-outline" onClick={() => void refresh().catch(() => undefined)}>
          Try again
        </button>
      </div>
    )
  }
  return children
}

/** For pages that need a signed-in person. Signed out: go to sign in, and come back afterwards. */
export function RequireAuth({ children }: { children: ReactNode }) {
  return (
    <SessionGate>
      <AuthOnly>{children}</AuthOnly>
    </SessionGate>
  )
}

function AuthOnly({ children }: { children: ReactNode }) {
  const { account, leftOnPurpose, departureNotice } = useSession()
  const location = useLocation()
  if (account === null) {
    if (leftOnPurpose) {
      return <Navigate to={PATHS.home} replace state={departureNotice === null ? undefined : { notice: departureNotice }} />
    }
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`${PATHS.signIn}?next=${next}`} replace />
  }
  return children
}

/** For pages that only make sense signed out. Signed in: go where `next` says, if it is safe. */
export function RequireAnon({ children }: { children: ReactNode }) {
  return (
    <SessionGate>
      <AnonOnly>{children}</AnonOnly>
    </SessionGate>
  )
}

function AnonOnly({ children }: { children: ReactNode }) {
  const { account } = useSession()
  const [params] = useSearchParams()
  if (account !== null) {
    return <Navigate to={safeReturnPath(params.get('next')) ?? PATHS.profile} replace />
  }
  return children
}
