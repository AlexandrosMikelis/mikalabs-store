import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { resendVerification } from '../../api/account.ts'
import { AuthLayout } from '../../layout/AuthLayout.tsx'
import { PATHS } from '../../routes.ts'
import { Button } from '../../ui/Button.tsx'
import { TextField } from '../../ui/Field.tsx'
import { messageFor } from '../../ui/messages.ts'
import { Notice } from '../../ui/Notice.tsx'
import { useSubmit } from '../../ui/useSubmit.ts'

function rememberedEmail(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) return null
  const email = (state as { email?: unknown }).email
  return typeof email === 'string' && email !== '' ? email : null
}

/**
 * Shown after sign-up. It never says whether the address has an account, and never repeats the
 * address. The address typed on the previous page is held in memory only; after a refresh the
 * page asks for it again.
 */
export function CheckEmail() {
  const remembered = rememberedEmail(useLocation().state)
  const [typed, setTyped] = useState('')
  const [typedError, setTypedError] = useState<string>()
  const [sent, setSent] = useState(false)

  const action = useSubmit(async () => {
    setSent(false)
    await resendVerification(remembered ?? typed.trim())
    setSent(true)
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (remembered === null && typed.trim() === '') {
      setTypedError('Enter your email address.')
      return
    }
    setTypedError(undefined)
    void action.submit()
  }

  return (
    <AuthLayout title="Check your email.">
      <p className="auth-lead">
        If that address can be used, we’ve sent a link to finish creating your account. The link works for 24
        hours.
      </p>
      {sent ? <Notice tone="success">Sent, if that address can be used.</Notice> : null}
      {action.error !== null ? <Notice tone="error">{messageFor(action.error)}</Notice> : null}
      <form onSubmit={onSubmit} noValidate>
        {remembered === null ? (
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
            value={typed}
            onChange={setTyped}
            error={typedError}
          />
        ) : null}
        <Button type="submit" variant="outline" busy={action.busy}>
          {remembered === null ? 'Send the link' : 'Send it again'}
        </Button>
      </form>
      <p className="auth-links">
        <Link to={PATHS.signIn}>Sign in</Link>
        <Link to={PATHS.signUp}>Use a different address</Link>
      </p>
    </AuthLayout>
  )
}
