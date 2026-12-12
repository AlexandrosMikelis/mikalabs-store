import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { forgotPassword } from '../../api/account.ts'
import { AuthLayout } from '../../layout/AuthLayout.tsx'
import { PATHS } from '../../routes.ts'
import { Button } from '../../ui/Button.tsx'
import { TextField } from '../../ui/Field.tsx'
import { fieldErrorsFrom, messageFor } from '../../ui/messages.ts'
import { Notice } from '../../ui/Notice.tsx'
import { useSubmit } from '../../ui/useSubmit.ts'

/** Asks for an email and gives the same answer whether or not it has an account. */
export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string>()
  const [sent, setSent] = useState(false)

  const action = useSubmit(async () => {
    setSent(false)
    await forgotPassword(email.trim())
    setSent(true)
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (email.trim() === '') {
      setEmailError('Enter your email address.')
      return
    }
    setEmailError(undefined)
    void action.submit()
  }

  const serverEmailError = fieldErrorsFrom(action.error).email

  return (
    <AuthLayout title="Forgot your password?" lead="Enter your email and we’ll send a link to choose a new one.">
      {sent ? <Notice tone="success">If that address has an account, we’ve sent a link. It works for 1 hour.</Notice> : null}
      {action.error !== null && serverEmailError === undefined ? <Notice tone="error">{messageFor(action.error)}</Notice> : null}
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
          error={emailError ?? serverEmailError}
        />
        <Button type="submit" busy={action.busy}>
          Send the link
        </Button>
      </form>
      <p className="auth-links">
        <Link to={PATHS.signIn}>Back to sign in</Link>
      </p>
    </AuthLayout>
  )
}
