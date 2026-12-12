import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expectNoA11yViolations } from '../../test/a11y.ts'
import { API, aSession, anAccount, problem } from '../../test/handlers.ts'
import { renderApp } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

const email = () => screen.getByLabelText('Email')
const password = () => screen.getByLabelText('Password')
const submit = () => screen.getByRole('button', { name: 'Sign in' })
const location = () => screen.getByTestId('location')

/** A server where signing in works and the session then reports the account with a new CSRF token. */
function signInWorks() {
  const seen = { signedIn: false, loginBody: undefined as unknown }
  server.use(
    http.get(`${API}/session`, () => HttpResponse.json(aSession(seen.signedIn ? anAccount() : null, seen.signedIn ? 'csrf-2' : 'csrf-1'))),
    http.post(`${API}/login`, async ({ request }) => {
      seen.loginBody = await request.json()
      seen.signedIn = true
      return HttpResponse.json(anAccount())
    }),
  )
  return seen
}

async function open(path = '/sign-in') {
  const view = await renderApp(path)
  await screen.findByRole('heading', { level: 1, name: 'Sign in.' })
  return view
}

async function fill(emailValue = 'name@example.test', passwordValue = 'a-long-password') {
  await userEvent.type(email(), emailValue)
  await userEvent.type(password(), passwordValue)
  await userEvent.click(submit())
}

test('signIn_success_goesToNextWhenSafe', async () => {
  const seen = signInWorks()
  await open('/sign-in?next=%2Faccount%2Fhandle')
  await fill(' name@example.test ')
  await waitFor(() => expect(location()).toHaveTextContent('/account/handle'))
  expect(seen.loginBody).toEqual({ email: 'name@example.test', password: 'a-long-password' })
})

test('signIn_unsafeNext_goesToProfile', async () => {
  signInWorks()
  await open('/sign-in?next=https%3A%2F%2Fevil.example')
  await fill()
  await waitFor(() => expect(location()).toHaveTextContent('/account/profile'))
})

test('signIn_401_showsTheOneMessage_clearsPassword_keepsEmail', async () => {
  server.use(
    http.get(`${API}/session`, () => HttpResponse.json(aSession(null))),
    http.post(`${API}/login`, () => problem(401, 'UNAUTHENTICATED')),
  )
  await open()
  await fill()

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'That email and password don’t match, or the account is temporarily locked. Try again in a few minutes or reset your password.',
  )
  expect(password()).toHaveValue('')
  expect(email()).toHaveValue('name@example.test')
})

test('signIn_rateLimited_saysHowLong', async () => {
  server.use(
    http.get(`${API}/session`, () => HttpResponse.json(aSession(null))),
    http.post(`${API}/login`, () => problem(429, 'RATE_LIMITED', {}, { 'Retry-After': '42' })),
  )
  await open()
  await fill()
  expect(await screen.findByRole('alert')).toHaveTextContent('42 seconds')
})

test('signIn_refreshesCsrfBeforeNextWrite', async () => {
  signInWorks()
  let logoutToken: string | null = null
  server.use(
    http.post(`${API}/logout`, ({ request }) => {
      logoutToken = request.headers.get('X-CSRF-TOKEN')
      return new HttpResponse(null, { status: 204 })
    }),
  )
  await open()
  await fill()
  await waitFor(() => expect(location()).toHaveTextContent('/account/profile'))

  const { logout } = await import('../../api/account.ts')
  await logout()

  expect(logoutToken).toBe('csrf-2')
})

test('signIn_emptyFields_areRefusedBeforeSending', async () => {
  server.use(http.get(`${API}/session`, () => HttpResponse.json(aSession(null))))
  await open()
  await userEvent.click(submit())
  expect(email()).toHaveAccessibleDescription('Enter your email address.')
  expect(password()).toHaveAccessibleDescription('Enter your password.')
})

test('signIn_hasLinksToForgotAndSignUp', async () => {
  server.use(http.get(`${API}/session`, () => HttpResponse.json(aSession(null))))
  await open()
  expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute('href', '/forgot-password')
  expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/sign-up')
  expect(password()).toHaveAttribute('autocomplete', 'current-password')
})

test('signIn_showsNoticePassedFromAnotherPage', async () => {
  await renderApp('/sign-in', { account: null, state: { notice: 'Password changed. Sign in with the new one.' } })
  expect(await screen.findByRole('status')).toHaveTextContent('Password changed. Sign in with the new one.')
})

test('signIn_passesAxe', async () => {
  server.use(http.get(`${API}/session`, () => HttpResponse.json(aSession(null))))
  const { container } = await open()
  await expectNoA11yViolations(container)
})

test('signIn_serverFieldError_isShownBesideTheField', async () => {
  server.use(
    http.get(`${API}/session`, () => HttpResponse.json(aSession(null))),
    http.post(`${API}/login`, () =>
      problem(400, 'VALIDATION_FAILED', { errors: [{ field: 'email', code: 'Email', message: 'must be a well-formed email address' }] }),
    ),
  )
  await open()
  await fill('not-an-email')

  expect(await screen.findByText('must be a well-formed email address')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
