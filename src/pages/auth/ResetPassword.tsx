import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { resetPassword } from '../../api/account.ts'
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

/**
 * Where the password-reset email leads. A successful reset signs out every device, so the person
 * signs in again with the new password.
 */
export function ResetPassword() {
  const token = useOneTimeToken()
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [localErrors, setLocalErrors] = useState<PasswordErrors>({})
  const { refresh } = useSession()
  const navigate = useNavigate()

  const action = useSubmit(async () => {
    await resetPassword(token ?? '', password)
    // Any session this browser had is gone now; read the truth before moving on.
    await refresh().catch(() => undefined)
    navigate(PATHS.signIn, { state: { notice: 'Password changed. Sign in with the new one.' } })
  })

  const code = action.error instanceof ApiError ? action.error.problem.code : null
  if (token === null || code === 'TOKEN_INVALID') {
    return (
      <LinkInvalid>
        <Link to={PATHS.forgotPassword}>Send a new link</Link>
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

  const serverPasswordError = code === 'VALIDATION_FAILED' ? messageFor(action.error) : undefined
  const errors: PasswordErrors = { ...localErrors, password: localErrors.password ?? serverPasswordError }
  const showNotice = action.error !== null && code !== 'VALIDATION_FAILED'

  return (
    <AuthLayout title="Choose a new password." lead="Changing it signs you out everywhere.">
      {showNotice ? <Notice tone="error">{messageFor(action.error)}</Notice> : null}
      <form onSubmit={onSubmit} noValidate>
        <NewPasswordFields password={password} repeat={repeat} onPassword={setPassword} onRepeat={setRepeat} errors={errors} />
        <Button type="submit" busy={action.busy}>
          Change password
        </Button>
      </form>
    </AuthLayout>
  )
}
