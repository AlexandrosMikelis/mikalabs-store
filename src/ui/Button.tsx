import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'

export type ButtonVariant = 'primary' | 'outline' | 'danger' | 'link'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  /** A request is in flight: the button is disabled and announces that it is working. */
  busy?: boolean
  children: ReactNode
}

export function Button({ variant = 'primary', busy = false, type = 'button', disabled, className, children, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      className={['btn', `btn-${variant}`, className].filter(Boolean).join(' ')}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
    >
      {children}
      {busy ? '…' : null}
    </button>
  )
}

/** A link that looks like a button, for navigation. */
export function ButtonLink({ variant = 'primary', className, ...rest }: LinkProps & { variant?: ButtonVariant }) {
  return <Link {...rest} className={['btn', `btn-${variant}`, className].filter(Boolean).join(' ')} />
}
