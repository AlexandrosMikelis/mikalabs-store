import { Navigate } from 'react-router'
import { PATHS } from '../../routes.ts'
import { SessionGate } from '../../session/guards.tsx'
import { useSession } from '../../session/SessionProvider.tsx'

/**
 * Where the server sends the browser after a provider sign-in worked. The page has just loaded, so
 * the session was just read from the server: signed in means go on (to the welcome step when the
 * account has no handle yet), anything else means the sign-in did not hold.
 */
export function AuthCallback() {
  return (
    <SessionGate>
      <Onward />
    </SessionGate>
  )
}

function Onward() {
  const { account } = useSession()
  if (account === null) return <Navigate to={`${PATHS.signIn}?error=provider_failed`} replace />
  if (account.profile.handle === null) return <Navigate to={PATHS.handle} replace state={{ welcome: true }} />
  return <Navigate to={PATHS.profile} replace />
}
