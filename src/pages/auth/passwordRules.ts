export const PASSWORD_MIN = 10
export const PASSWORD_MAX = 128

export const PASSWORD_HINT = `At least ${PASSWORD_MIN} characters.`

export type PasswordErrors = { password?: string; repeat?: string }

/** The checks the browser can make before sending. The server remains the judge. */
export function checkNewPassword(password: string, repeat: string): PasswordErrors {
  const errors: PasswordErrors = {}
  if (password.length < PASSWORD_MIN) errors.password = `Use at least ${PASSWORD_MIN} characters.`
  else if (password.length > PASSWORD_MAX) errors.password = `Use at most ${PASSWORD_MAX} characters.`
  if (repeat !== password) errors.repeat = 'The two passwords don’t match.'
  return errors
}
