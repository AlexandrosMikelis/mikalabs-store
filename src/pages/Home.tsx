import { useLocation } from 'react-router'
import { PATHS } from '../routes.ts'
import { useSession } from '../session/SessionProvider.tsx'
import { ButtonLink } from '../ui/Button.tsx'
import { Notice } from '../ui/Notice.tsx'

function noticeFrom(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) return null
  const notice = (state as { notice?: unknown }).notice
  return typeof notice === 'string' ? notice : null
}

/**
 * The opening-soon page. Its wording is a placeholder until the founder approves the final copy.
 * It states only what is true today: no dates, no numbers, no sample agents.
 */
export function Home() {
  const { status, account } = useSession()
  const notice = noticeFrom(useLocation().state)
  return (
    <section className="home wrap">
      {notice !== null ? <Notice tone="success">{notice}</Notice> : null}
      <p className="eyebrow">MIKA Labs Store</p>
      <h1>Opening soon.</h1>
      <p className="home-lead">
        The store will carry AI agents from MIKA Labs and from independent sellers. Each one is a set of
        instructions you connect to the AI tools you already use.
      </p>
      <p className="home-lead">The catalogue is not open yet. You can create your account now.</p>
      <div className="home-actions">
        {status === 'loading' ? null : account === null ? (
          <>
            <ButtonLink to={PATHS.signUp}>Create an account</ButtonLink>
            <ButtonLink variant="outline" to={PATHS.signIn}>
              Sign in
            </ButtonLink>
          </>
        ) : (
          <ButtonLink to={PATHS.profile}>Your account</ButtonLink>
        )}
      </div>
    </section>
  )
}
