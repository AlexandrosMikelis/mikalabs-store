import { NavLink, Outlet } from 'react-router'
import { PATHS } from '../routes.ts'
import { useSession } from '../session/SessionProvider.tsx'
import { Initials } from '../ui/Initials.tsx'

const ITEMS: { to: string; label: string; danger?: boolean }[] = [
  { to: PATHS.profile, label: 'Profile' },
  { to: PATHS.handle, label: 'Handle' },
  { to: PATHS.password, label: 'Password' },
  { to: PATHS.deleteAccount, label: 'Delete account', danger: true },
]

/**
 * The account area: a menu on the left and one topic at a time on the right. On a narrow screen
 * the menu is a row above the content. Rendered only for a signed-in person (see RequireAuth).
 */
export function AccountLayout() {
  const { account } = useSession()
  if (account === null) return null
  return (
    <div className="account wrap">
      <div className="account-side">
        <div className="account-who">
          <Initials name={account.profile.displayName} />
          <span>{account.email}</span>
        </div>
        <nav aria-label="Account" className="account-nav">
          {ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} className={item.danger ? 'account-nav-danger' : undefined}>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="account-content">
        <Outlet />
      </div>
    </div>
  )
}
