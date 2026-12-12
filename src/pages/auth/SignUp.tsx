import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { signUp } from '../../api/account.ts'
import { AuthLayout } from '../../layout/AuthLayout.tsx'
import { PATHS } from '../../routes.ts'
import { rememberEmail } from '../../session/rememberedEmail.ts'
import { Button } from '../../ui/Button.tsx'
import { TextField } from '../../ui/Field.tsx'
import { fieldErrorsFrom, messageFor } from '../../ui/messages.ts'
import { Notice } from '../../ui/Notice.tsx'
import { useSubmit } from '../../ui/useSubmit.ts'
import { ProviderButtons } from './ProviderButtons.tsx'

/**
 * Asks for an email and a display name only. The password is chosen on the page the verification
 * email links to. Every accepted answer leads to the same next page, whatever the address.
 */
export function SignUp() {
  const [email, setEmail] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({})
  const navigate = useNavigate()

  const action = useSubmit(async () => {
    const trimmedEmail = email.trim()
    await signUp(trimmedEmail, displayName.trim())
    rememberEmail(trimmedEmail)
    navigate(PATHS.checkEmail)
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const errors: Record<string, string> = {}
    if (email.trim() === '') errors.email = 'Enter your email address.'
    if (displayName.trim() === '') errors.displayName = 'Enter a display name.'
    setLocalErrors(errors)
    if (Object.keys(errors).length === 0) void action.submit()
  }

  const serverErrors = fieldErrorsFrom(action.error)
  const errors = { ...serverErrors, ...localErrors }
  const showNotice = action.error !== null && Object.keys(serverErrors).length === 0

  return (
    <AuthLayout title="Create an account." lead="We’ll email you a link to choose your password.">
      {showNotice ? <Notice tone="error">{messageFor(action.error)}</Notice> : null}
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
          label="Display name"
          name="displayName"
          autoComplete="name"
          maxLength={60}
          required
          hint="The name shown on your profile. You can change it later."
          value={displayName}
          onChange={setDisplayName}
          error={errors.displayName}
        />
        <Button type="submit" busy={action.busy}>
          Create account
        </Button>
      </form>
      <p className="auth-links">
        <span>
          Already have an account? <Link to={PATHS.signIn}>Sign in</Link>
        </span>
      </p>
    </AuthLayout>
  )
}
