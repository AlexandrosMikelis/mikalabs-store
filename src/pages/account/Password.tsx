import { useState, type FormEvent } from 'react'
import { changePassword } from '../../api/account.ts'
import { ApiError } from '../../api/http.ts'
import type { Account } from '../../api/types.ts'
import { useSession } from '../../session/SessionProvider.tsx'
import { Button } from '../../ui/Button.tsx'
import { TextField } from '../../ui/Field.tsx'
import { messageFor } from '../../ui/messages.ts'
import { Notice } from '../../ui/Notice.tsx'
import { NewPasswordFields } from '../auth/NewPasswordFields.tsx'
import { checkNewPassword, type PasswordErrors } from '../auth/passwordRules.ts'
import { useAccountAction } from './useAccountAction.ts'

const WRONG_OR_LOCKED = 'That password is wrong, or there were too many attempts. Wait a few minutes and try again.'

export function Password() {
  const { account } = useSession()
  if (account === null) return null
  return <PasswordForm account={account} />
}

function PasswordForm({ account }: { account: Account }) {
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [localErrors, setLocalErrors] = useState<PasswordErrors & { current?: string }>({})
  const [changed, setChanged] = useState(false)
  const { refresh } = useSession()

  const action = useAccountAction(async () => {
    await changePassword(account.hasPassword ? current : null, password)
    setCurrent('')
    setPassword('')
    setRepeat('')
    setChanged(true)
    // The account now has a password, and the session may carry a new CSRF token.
    await refresh().catch(() => undefined)
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setChanged(false)
    const errors: PasswordErrors & { current?: string } = checkNewPassword(password, repeat)
    if (account.hasPassword && current === '') errors.current = 'Enter your current password.'
    setLocalErrors(errors)
    if (Object.keys(errors).length === 0) void action.submit()
  }

  const code = action.error instanceof ApiError ? action.error.problem.code : null
  // A 401 that reaches the page means the person is still signed in. The server gives the same
  // answer for a wrong password and for too many wrong guesses, so the sentence covers both.
  const currentError = localErrors.current ?? (code === 'UNAUTHENTICATED' ? WRONG_OR_LOCKED : undefined)
  const serverPasswordError = code === 'VALIDATION_FAILED' ? messageFor(action.error) : undefined
  const errors: PasswordErrors = { ...localErrors, password: localErrors.password ?? serverPasswordError }
  const showNotice = action.error !== null && code !== 'UNAUTHENTICATED' && code !== 'VALIDATION_FAILED'

  return (
    <>
      <h1>Password.</h1>
      <p className="account-lead">Changing it signs out your other devices. This one stays signed in.</p>
      {changed && action.error === null ? <Notice tone="success">Password changed. Your other devices were signed out.</Notice> : null}
      {showNotice ? <Notice tone="error">{messageFor(action.error)}</Notice> : null}
      <form onSubmit={onSubmit} noValidate>
        {account.hasPassword ? (
          <TextField label="Current password" name="currentPassword" type="password" autoComplete="current-password" maxLength={128} required value={current} onChange={setCurrent} error={currentError} />
        ) : null}
        <NewPasswordFields password={password} repeat={repeat} onPassword={setPassword} onRepeat={setRepeat} errors={errors} />
        <Button type="submit" busy={action.busy}>
          Change password
        </Button>
      </form>
    </>
  )
}
