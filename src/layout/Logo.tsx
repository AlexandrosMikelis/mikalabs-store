import { Link } from 'react-router'
import { PATHS } from '../routes.ts'

/** The MIKA Labs mark (the same drawing as the company site) with the word "Store". */
export function Logo({ onNavy = false }: { onNavy?: boolean }) {
  return (
    <Link className={onNavy ? 'logo logo-on-navy' : 'logo'} to={PATHS.home} aria-label="MIKA Labs Store home">
      <svg width="44" height="31" viewBox="0 0 82 58" aria-hidden="true">
        <path d="M4 44V6l17 26L38 6v38M48 14v38h30" fill="none" stroke="currentColor" strokeWidth="3.4" />
      </svg>
      <span className="logo-name">MIKA LABS</span>
      <span className="logo-store">Store</span>
    </Link>
  )
}
