import type { ReactNode } from 'react'
import { AuthLayout } from '../../layout/AuthLayout.tsx'

/** One calm screen for an email link that is missing its code, expired or already used. */
export function LinkInvalid({ children }: { children: ReactNode }) {
  return (
    <AuthLayout title="This link is no longer valid.">
      <p className="auth-lead">It may have expired or already been used.</p>
      <p className="auth-links">{children}</p>
    </AuthLayout>
  )
}
