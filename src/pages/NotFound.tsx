import { Link } from 'react-router'
import { PATHS } from '../routes.ts'

export function NotFound() {
  return (
    <section className="home wrap">
      <p className="eyebrow">MIKA Labs Store</p>
      <h1>Page not found.</h1>
      <p className="home-lead">There is nothing at this address.</p>
      <p>
        <Link to={PATHS.home}>Back to the store</Link>
      </p>
    </section>
  )
}
