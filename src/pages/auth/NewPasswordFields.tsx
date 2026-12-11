import { TextField } from '../../ui/Field.tsx'
import { PASSWORD_HINT, PASSWORD_MAX, type PasswordErrors } from './passwordRules.ts'

type Props = {
  password: string
  repeat: string
  onPassword(value: string): void
  onRepeat(value: string): void
  errors: PasswordErrors
}

/** The "new password" and "repeat" pair shared by verify, reset and change password. */
export function NewPasswordFields({ password, repeat, onPassword, onRepeat, errors }: Props) {
  return (
    <>
      <TextField
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        maxLength={PASSWORD_MAX}
        required
        hint={PASSWORD_HINT}
        value={password}
        onChange={onPassword}
        error={errors.password}
      />
      <TextField
        label="Repeat password"
        name="repeatPassword"
        type="password"
        autoComplete="new-password"
        maxLength={PASSWORD_MAX}
        required
        value={repeat}
        onChange={onRepeat}
        error={errors.repeat}
      />
    </>
  )
}
