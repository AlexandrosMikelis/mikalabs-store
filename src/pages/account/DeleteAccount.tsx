import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { deleteMe } from '../../api/account.ts'
import { ApiError } from '../../api/http.ts'
import type { Account } from '../../api/types.ts'
import { PATHS } from '../../routes.ts'
import { useSession } from '../../session/SessionProvider.tsx'
import { Button } from '../../ui/Button.tsx'
import { TextField } from '../../ui/Field.tsx'
import { messageFor } from '../../ui/messages.ts'
import { Notice } from '../../ui/Notice.tsx'
import { useAccountAction } from './useAccountAction.ts'

const CONFIRM_WORD = 'delete'
const DELETED = 'Your account was deleted.'
/** The server answers the same for a wrong password and for too many wrong guesses. */
const WRONG_OR_LOCKED = 'That password is wrong, or there were too many attempts. Wait a few minutes and try again.'

export function DeleteAccount() {
  const { account } = useSession()
  if (account === null) return null
  return <DeleteForm account={account} />
}

function DeleteForm({ account }: { account: Account }) {
  const [password, setPassword] = useState('')
  const [word, setWord] = useState('')
  const [passwordError, setPasswordError] = useState<string>()
  const { markSignedOut, refresh } = useSession()
  const navigate = useNavigate()

  const action = useAccountAction(async () => {
    await deleteMe(account.hasPassword ? password : null)
    // Deliberate departure: go home, not to the sign-in page.
    markSignedOut(DELETED)
    navigate(PATHS.home, { state: { notice: DELETED } })
    await refresh().catch(() => undefined)
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (account.hasPassword && password === '') {
      setPasswordError('Enter your password.')
      return
    }
    setPasswordError(undefined)
    void action.submit()
  }

  const code = action.error instanceof ApiError ? action.error.problem.code : null
  const wrongPassword = code === 'UNAUTHENTICATED'
  const confirmed = word.trim().toLowerCase() === CONFIRM_WORD

  return (
    <>
      <h1>Delete account.</h1>
      <p className="account-lead">
        This is permanent. Your profile and handle are removed and you are signed out everywhere. It cannot be undone.
      </p>
      {action.error !== null && !wrongPassword ? <Notice tone="error">{messageFor(action.error)}</Notice> : null}
      <form onSubmit={onSubmit} noValidate>
        {account.hasPassword ? (
          <TextField
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            maxLength={128}
            required
            value={password}
            onChange={setPassword}
            error={passwordError ?? (wrongPassword ? WRONG_OR_LOCKED : undefined)}
          />
        ) : null}
        <TextField label="Type “delete” to confirm" name="confirm" autoComplete="off" autoCapitalize="none" spellCheck={false} value={word} onChange={setWord} />
        <Button type="submit" variant="danger" busy={action.busy} disabled={!confirmed}>
          Delete account
        </Button>
      </form>
    </>
  )
}
