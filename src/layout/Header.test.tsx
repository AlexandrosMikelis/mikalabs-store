import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { API, aSession, anAccount } from '../test/handlers.ts'
import { renderApp } from '../test/render.tsx'
import { server } from '../test/server.ts'

const banner = () => within(screen.getByRole('banner'))

test('header_signedOut_showsSignInAndCreate', async () => {
  await renderApp('/', { account: null })
  expect(await banner().findByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in')
  expect(banner().getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/sign-up')
})

test('header_signedIn_showsInitialsMenu_withAccountAndSignOut', async () => {
  await renderApp('/', { account: anAccount() })
  const toggle = await banner().findByRole('button', { name: /account menu/i })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(toggle).toHaveTextContent('AL')

  await userEvent.click(toggle)

  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(banner().getByRole('link', { name: 'Account' })).toHaveAttribute('href', '/account/profile')
  expect(banner().getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
  expect(banner().queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument()
})

test('header_menu_closesOnEscape', async () => {
  await renderApp('/', { account: anAccount() })
  const toggle = await banner().findByRole('button', { name: /account menu/i })
  await userEvent.click(toggle)
  await userEvent.keyboard('{Escape}')
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(banner().queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument()
})

test('header_signOut_callsLogout_refreshes_goesHome', async () => {
  let signedIn = true
  let logouts = 0
  let sessionReads = 0
  server.use(
    http.get(`${API}/session`, () => {
      sessionReads += 1
      return HttpResponse.json(aSession(signedIn ? anAccount() : null))
    }),
    http.post(`${API}/logout`, () => {
      logouts += 1
      signedIn = false
      return new HttpResponse(null, { status: 204 })
    }),
  )
  await renderApp('/account/profile')
  await userEvent.click(await banner().findByRole('button', { name: /account menu/i }))
  const readsBefore = sessionReads

  await userEvent.click(banner().getByRole('button', { name: 'Sign out' }))

  await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/))
  expect(logouts).toBe(1)
  expect(sessionReads).toBeGreaterThan(readsBefore)
  expect(await banner().findByRole('link', { name: 'Sign in' })).toBeInTheDocument()
})

test('header_hasNoBrowseLink', async () => {
  await renderApp('/', { account: null })
  await banner().findByRole('link', { name: 'Sign in' })
  expect(screen.queryByRole('link', { name: /browse/i })).not.toBeInTheDocument()
})

test('header_signOutFails_keepsAccount_andSaysSo', async () => {
  server.use(
    http.get(`${API}/session`, () => HttpResponse.json(aSession(anAccount()))),
    http.post(`${API}/logout`, () => HttpResponse.error()),
  )
  await renderApp('/account/profile')
  await userEvent.click(await banner().findByRole('button', { name: /account menu/i }))

  await userEvent.click(banner().getByRole('button', { name: 'Sign out' }))

  expect(await banner().findByRole('alert')).toHaveTextContent('Couldn’t sign you out. Try again.')
  expect(screen.getByTestId('location')).toHaveTextContent('/account/profile')
  expect(banner().getByRole('button', { name: /account menu/i })).toBeInTheDocument()
  expect(banner().queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument()
})

test('header_signOutAnswers401_countsAsSignedOut', async () => {
  let gone = false
  server.use(
    http.get(`${API}/session`, () => HttpResponse.json(aSession(gone ? null : anAccount()))),
    http.post(`${API}/logout`, () => {
      gone = true
      return HttpResponse.json({ status: 401, code: 'UNAUTHENTICATED' }, { status: 401 })
    }),
  )
  await renderApp('/account/profile')
  await userEvent.click(await banner().findByRole('button', { name: /account menu/i }))
  await userEvent.click(banner().getByRole('button', { name: 'Sign out' }))

  await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/))
})

test('header_hasTheCompanySitesLinks', async () => {
  await renderApp('/', { account: null })
  await banner().findByRole('link', { name: 'Sign in' })
  const expected: [string, string][] = [
    ['Services', 'https://mikalaboratories.com/services'],
    ['Use cases', 'https://mikalaboratories.com/use-cases'],
    ['Vision', 'https://mikalaboratories.com/vision'],
    ['About', 'https://mikalaboratories.com/about'],
    ['Contact', 'https://mikalaboratories.com/contact'],
  ]
  for (const [name, href] of expected) {
    expect(banner().getByRole('link', { name })).toHaveAttribute('href', href)
  }
})

test('header_menuButton_opensAndClosesTheLinks', async () => {
  await renderApp('/', { account: null })
  await banner().findByRole('link', { name: 'Sign in' })
  const button = banner().getByRole('button', { name: 'Menu' })
  expect(button).toHaveAttribute('aria-expanded', 'false')
  await userEvent.click(button)
  expect(button).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByRole('banner')).toHaveClass('open')
  await userEvent.keyboard('{Escape}')
  expect(button).toHaveAttribute('aria-expanded', 'false')
})

test('header_signedIn_keepsTheCompanyLinks', async () => {
  await renderApp('/', { account: anAccount() })
  await banner().findByRole('button', { name: 'Account menu' })
  expect(banner().getByRole('link', { name: 'Services' })).toBeInTheDocument()
})
