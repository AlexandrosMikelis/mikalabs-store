import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { Route, Routes } from 'react-router'
import { API, anAccount } from '../test/handlers.ts'
import { renderAt } from '../test/render.tsx'
import { server } from '../test/server.ts'
import { RequireAnon, RequireAuth } from './guards.tsx'

const routes = (
  <Routes>
    <Route path="/account/profile" element={<RequireAuth><p>private page</p></RequireAuth>} />
    <Route path="/account/handle" element={<RequireAuth><p>handle page</p></RequireAuth>} />
    <Route path="/sign-in" element={<RequireAnon><p>sign-in page</p></RequireAnon>} />
  </Routes>
)

const location = () => screen.getByTestId('location')

test('requireAuth_signedIn_showsThePage', async () => {
  renderAt('/account/profile', routes, { account: anAccount() })
  expect(await screen.findByText('private page')).toBeInTheDocument()
})

test('requireAuth_signedOut_redirectsToSignInWithNext', async () => {
  renderAt('/account/profile?tab=1', routes, { account: null })
  await waitFor(() => expect(location()).toHaveTextContent('/sign-in?next=%2Faccount%2Fprofile%3Ftab%3D1'))
  expect(screen.getByText('sign-in page')).toBeInTheDocument()
})

test('requireAuth_whileLoading_showsNothingPrivate', () => {
  renderAt('/account/profile', routes, { account: anAccount() })
  expect(screen.queryByText('private page')).not.toBeInTheDocument()
  expect(location()).toHaveTextContent('/account/profile')
})

test('requireAnon_signedOut_showsThePage', async () => {
  renderAt('/sign-in', routes, { account: null })
  expect(await screen.findByText('sign-in page')).toBeInTheDocument()
})

test('requireAnon_signedIn_goesToNextOrProfile', async () => {
  renderAt('/sign-in?next=%2Faccount%2Fhandle', routes, { account: anAccount() })
  expect(await screen.findByText('handle page')).toBeInTheDocument()
})

test('requireAnon_signedIn_unsafeNext_goesToProfile', async () => {
  renderAt('/sign-in?next=https%3A%2F%2Fevil.example', routes, { account: anAccount() })
  expect(await screen.findByText('private page')).toBeInTheDocument()
})

test('guard_apiUnreachable_saysSo_andRetries', async () => {
  server.use(http.get(`${API}/session`, () => HttpResponse.error()))
  renderAt('/account/profile', routes)
  expect(await screen.findByRole('alert')).toHaveTextContent(/can.t reach the store/i)

  server.use(http.get(`${API}/session`, () => HttpResponse.json({ authenticated: true, account: anAccount(), csrfToken: 'c', providers: [] })))
  screen.getByRole('button', { name: /try again/i }).click()
  expect(await screen.findByText('private page')).toBeInTheDocument()
})

test('requireAuth_afterDeliberateSignOut_goesHome_notToSignIn', async () => {
  const { useSession } = await import('./SessionProvider.tsx')
  function Leave() {
    const { markSignedOut } = useSession()
    return <button onClick={() => markSignedOut()}>leave</button>
  }
  const withHome = (
    <Routes>
      <Route path="/" element={<p>home page</p>} />
      <Route path="/account/profile" element={<RequireAuth><Leave /></RequireAuth>} />
      <Route path="/sign-in" element={<p>sign-in page</p>} />
    </Routes>
  )
  renderAt('/account/profile', withHome, { account: anAccount() })

  ;(await screen.findByRole('button', { name: 'leave' })).click()

  expect(await screen.findByText('home page')).toBeInTheDocument()
  expect(location()).toHaveTextContent(/^\/$/)
})
