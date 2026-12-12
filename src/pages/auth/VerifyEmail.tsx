import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { verifyEmail } from '../../api/account.ts'
import { ApiError } from '../../api/http.ts'
import { AuthLayout } from '../../layout/AuthLayout.tsx'
import { PATHS } from '../../routes.ts'
import { useSession } from '../../session/SessionProvider.tsx'
import { Button } from '../../ui/Button.tsx'
import { messageFor } from '../../ui/messages.ts'
import { Notice } from '../../ui/Notice.tsx'
import { useSubmit } from '../../ui/useSubmit.ts'
import { LinkInvalid } from './LinkInvalid.tsx'
import { NewPasswordFields } from './NewPasswordFields.tsx'
import { useOneTimeToken } from './oneTimeToken.ts'
import { checkNewPassword, type PasswordErrors } from './passwordRules.ts'

function codeOf(error: unknown): string | null {
  return error instanceof ApiError ? error.problem.code : null
}

/**
 * Where the verification email leads. The person chooses a password; that verifies the address and
 * signs this browser in as that account, replacing any session that was there.
 */
export function VerifyEmail() {
  const token = useOneTimeToken()
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [localErrors, setLocalErrors] = useState<PasswordErrors>({})
  const { setAccount, refresh } = useSession()
  const navigate = useNavigate()

  const action = useSubmit(async () => {
    const account = await verifyEmail(token ?? '', password)
    setAccount(account)
    // Verified and signed in already; a failed re-read must not look like a failed verification.
    await refresh().catch(() => undefined)
    navigate(PATHS.handle, { state: { welcome: true } })
  })

  const code = codeOf(action.error)
  if (token === null || code === 'TOKEN_INVALID') {
    return (
      <LinkInvalid>
        <Link to={PATHS.signUp}>Start again</Link>
        <Link to={PATHS.signIn}>Sign in</Link>
      </LinkInvalid>
    )
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const errors = checkNewPassword(password, repeat)
    setLocalErrors(errors)
    if (Object.keys(errors).length === 0) void action.submit()
  }

  // The server's password rule arrives as a plain sentence, not as a field error.
  const serverPasswordError = code === 'VALIDATION_FAILED' ? messageFor(action.error) : undefined
  const errors: PasswordErrors = { ...localErrors, password: localErrors.password ?? serverPasswordError }
  const showNotice = action.error !== null && code !== 'VALIDATION_FAILED'

  return (
    <AuthLayout title="Choose a password." lead="This confirms your email address and finishes your account.">
      {showNotice ? <Notice tone="error">{messageFor(action.error)}</Notice> : null}
      <form onSubmit={onSubmit} noValidate>
        <NewPasswordFields password={password} repeat={repeat} onPassword={setPassword} onRepeat={setRepeat} errors={errors} />
        <Button type="submit" busy={action.busy}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  )
}
