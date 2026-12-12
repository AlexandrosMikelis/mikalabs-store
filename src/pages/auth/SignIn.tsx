import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { login } from '../../api/account.ts'
import { AuthLayout } from '../../layout/AuthLayout.tsx'
import { PATHS } from '../../routes.ts'
import { safeReturnPath } from '../../session/returnPath.ts'
import { useSession } from '../../session/SessionProvider.tsx'
import { Button } from '../../ui/Button.tsx'
import { TextField } from '../../ui/Field.tsx'
import { fieldErrorsFrom, messageFor } from '../../ui/messages.ts'
import { Notice } from '../../ui/Notice.tsx'
import { useSubmit } from '../../ui/useSubmit.ts'
import { ProviderButtons } from './ProviderButtons.tsx'

/** One sentence for every refusal, so the page never says which part was wrong or whether the account exists. */
const REFUSED =
  'That email and password don’t match, or the account is temporarily locked. Try again in a few minutes or reset your password.'

/**
 * What to say when the server sends the browser back from a provider sign-in that did not work.
 * These are the only codes the server sends; any other value in the address is shown as nothing.
 */
const PROVIDER_ERRORS = new Map<string, string>([
  [
    'provider_email_unverified',
    'That account has no verified email address, so we can’t sign you in with it. Verify the address with the provider, or sign in another way.',
  ],
  ['account_disabled', 'This account can’t be signed in to. Contact us if you think that’s a mistake.'],
  ['provider_denied', 'The sign-in was cancelled. You can try again, or sign in another way.'],
  ['provider_failed', 'We couldn’t sign you in that way. Try again, or sign in another way.'],
])

function noticeFrom(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) return null
  const notice = (state as { notice?: unknown }).notice
  return typeof notice === 'string' ? notice : null
}

export function SignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({})
  const [params, setParams] = useSearchParams()
  // Read once, when the page opens; the code is then taken out of the address.
  const [providerError] = useState(() => PROVIDER_ERRORS.get(params.get('error') ?? '') ?? null)
  const hasErrorParam = params.has('error')
  useEffect(() => {
    if (!hasErrorParam) return
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('error')
        return next
      },
      { replace: true },
    )
  }, [hasErrorParam, setParams])
  const notice = noticeFrom(useLocation().state)
  const { setAccount, refresh } = useSession()
  const navigate = useNavigate()

  const action = useSubmit(async () => {
    try {
      const account = await login(email.trim(), password)
      setAccount(account)
      // The CSRF token changes at sign-in; read the session before anything else writes.
      await refresh()
      navigate(safeReturnPath(params.get('next')) ?? PATHS.profile, { replace: true })
    } catch (error) {
      setPassword('')
      throw error
    }
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const errors: Record<string, string> = {}
    if (email.trim() === '') errors.email = 'Enter your email address.'
    if (password === '') errors.password = 'Enter your password.'
    setLocalErrors(errors)
    if (Object.keys(errors).length === 0) void action.submit()
  }

  const serverErrors = fieldErrorsFrom(action.error)
  const errors = { ...serverErrors, ...localErrors }
  const showError = action.error !== null && Object.keys(serverErrors).length === 0

  return (
    <AuthLayout title="Sign in." lead="Welcome back.">
      {notice !== null && action.error === null ? <Notice tone="success">{notice}</Notice> : null}
      {showError ? <Notice tone="error">{messageFor(action.error, { UNAUTHENTICATED: REFUSED })}</Notice> : null}
      {providerError !== null && action.error === null ? <Notice tone="error">{providerError}</Notice> : null}
      <ProviderButtons />
      <form onSubmit={onSubmit} noValidate>
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          required
          value={email}
          onChange={setEmail}
          error={errors.email}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          maxLength={128}
          required
          value={password}
          onChange={setPassword}
          error={errors.password}
        />
        <Button type="submit" busy={action.busy}>
          Sign in
        </Button>
      </form>
      <p className="auth-links">
        <Link to={PATHS.forgotPassword}>Forgot password?</Link>
        <Link to={PATHS.signUp}>Create an account</Link>
      </p>
    </AuthLayout>
  )
}
