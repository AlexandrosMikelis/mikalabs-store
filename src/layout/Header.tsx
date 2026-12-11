import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { logout } from '../api/account.ts'
import type { Account } from '../api/types.ts'
import { PATHS } from '../routes.ts'
import { useSession } from '../session/SessionProvider.tsx'
import { ButtonLink } from '../ui/Button.tsx'
import { Initials } from '../ui/Initials.tsx'
import { Logo } from './Logo.tsx'

export function Header() {
  const { status, account } = useSession()
  const location = useLocation()
  return (
    <header className="site-header">
      <div className="wrap site-header-row">
        <Logo />
        <nav aria-label="Account" className="site-nav">
          {status === 'loading' ? null : account === null ? (
            <>
              <Link className="site-nav-link" to={PATHS.signIn}>
                Sign in
              </Link>
              <ButtonLink className="btn-small" to={PATHS.signUp}>
                Create an account
              </ButtonLink>
            </>
          ) : (
            // Keyed by address so the menu closes whenever the page changes.
            <AccountMenu key={location.pathname} account={account} />
          )}
        </nav>
      </div>
    </header>
  )
}

function AccountMenu({ account }: { account: Account }) {
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const navigate = useNavigate()
  const { refresh, markSignedOut } = useSession()

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const onPointer = (event: MouseEvent) => {
      if (container.current && !container.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onPointer)
    }
  }, [open])

  async function signOut() {
    try {
      await logout()
    } finally {
      // Whatever happened, read the session again: it is the truth, and the CSRF token has changed.
      markSignedOut()
      navigate(PATHS.home)
      await refresh().catch(() => undefined)
    }
  }

  return (
    <div className="account-menu" ref={container}>
      <button type="button" className="account-menu-toggle" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen((v) => !v)}>
        <Initials name={account.profile.displayName} />
        <span className="sr-only">Account menu</span>
      </button>
      {open ? (
        <div id={menuId} className="account-menu-panel">
          <p className="account-menu-who">{account.email}</p>
          <Link to={PATHS.profile}>Account</Link>
          <button type="button" onClick={() => void signOut()}>
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  )
}
