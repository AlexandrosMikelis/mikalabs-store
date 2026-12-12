import { useSession } from '../../session/SessionProvider.tsx'

const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? ''

/** The provider sign-ins the store knows how to offer. A name the server reports that is not here is ignored. */
const KNOWN: [name: string, label: string][] = [
  ['google', 'Continue with Google'],
  ['github', 'Continue with GitHub'],
]

/**
 * One button for each provider sign-in the server has switched on, and an "or" before the email
 * form. Each button is an ordinary link to the server, which sends the browser on to the provider
 * and brings it back to `/auth/callback`. Draws nothing at all when no provider is on.
 */
export function ProviderButtons() {
  const { providers } = useSession()
  const offered = KNOWN.filter(([name]) => providers.includes(name))
  if (offered.length === 0) return null
  return (
    <div className="provider-sign-in">
      {offered.map(([name, label]) => (
        <a key={name} className="btn btn-outline provider-btn" href={`${API_BASE_URL}/oauth2/authorization/${name}`}>
          {label}
        </a>
      ))}
      <p className="auth-or">
        <span>or</span>
      </p>
    </div>
  )
}
