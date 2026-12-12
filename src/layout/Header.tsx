import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { logout } from '../api/account.ts'
import { ApiError } from '../api/http.ts'
import type { Account } from '../api/types.ts'
import { PATHS } from '../routes.ts'
import { useSession } from '../session/SessionProvider.tsx'
import { ButtonLink } from '../ui/Button.tsx'
import { Initials } from '../ui/Initials.tsx'
import { Logo } from './Logo.tsx'

const COMPANY_SITE = 'https://mikalaboratories.com'

/** The company site's own navigation, in its order. They leave the store, so they are plain links. */
const COMPANY_LINKS: [label: string, path: string][] = [
  ['Services', '/services'],
  ['Use cases', '/use-cases'],
  ['Vision', '/vision'],
  ['About', '/about'],
  ['Contact', '/contact'],
]

/**
 * The same bar as the company site: its mark and links, see-through at the top of the page and
 * frosted once the page scrolls, with the store's account controls at the end. On a narrow
 * screen the links fold behind a menu button.
 */
export function Header() {
  const { status, account } = useSession()
  const location = useLocation()
  const linksId = useId()
  const [scrolled, setScrolled] = useState(false)
  // The menu is open only on the page it was opened on, so moving to another page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === location.pathname

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenOn(null)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className={`site-header${scrolled || open ? ' scrolled' : ''}${open ? ' open' : ''}`}>
      <div className="wrap site-header-row">
        <Logo />
        <button
          type="button"
          className="menu-btn"
          aria-expanded={open}
          aria-controls={linksId}
          onClick={() => setOpenOn(open ? null : location.pathname)}
        >
          <span className="sr-only">Menu</span>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d={open ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16'} />
          </svg>
        </button>
        <nav aria-label="Site" className="site-nav" id={linksId}>
          {COMPANY_LINKS.map(([label, path]) => (
            <a key={path} className="site-nav-link" href={COMPANY_SITE + path}>
              {label}
            </a>
          ))}
          {status === 'loading' ? null : account === null ? (
            <>
              <Link className="site-nav-link" to={PATHS.signIn}>
                Sign in
              </Link>
              <ButtonLink className="btn-small site-nav-pill" to={PATHS.signUp}>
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
  const [failed, setFailed] = useState(false)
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

  /**
   * Signs out. The header only shows "signed out" when the server agrees: the call succeeded, it
   * answered 401 (already signed out), or a fresh read of the session says so. Otherwise the
   * person is told it did not work, because the session cookie is still valid.
   */
  async function signOut() {
    setFailed(false)
    let signedOut = false
    try {
      await logout()
      signedOut = true
    } catch (error) {
      if (error instanceof ApiError && error.problem.status === 401) signedOut = true
    }
    if (!signedOut) {
      signedOut = await refresh().then(
        (session) => !session.authenticated,
        () => false,
      )
    }
    if (!signedOut) {
      setFailed(true)
      return
    }
    markSignedOut()
    navigate(PATHS.home)
    // The CSRF token changes at sign-out; read the session before anything else writes.
    await refresh().catch(() => undefined)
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
          {failed ? (
            <p className="account-menu-error" role="alert">
              Couldn’t sign you out. Try again.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
