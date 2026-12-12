import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expectNoA11yViolations } from '../../test/a11y.ts'
import { API, anAccount, problem } from '../../test/handlers.ts'
import { renderApp } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

const email = () => screen.getByLabelText('Email')
const name = () => screen.getByLabelText('Display name')
const submit = () => screen.getByRole('button', { name: /create account/i })
const location = () => screen.getByTestId('location')

async function open() {
  const view = await renderApp('/sign-up', { account: null })
  await screen.findByRole('heading', { level: 1, name: 'Create an account.' })
  return view
}

test('signUp_trimsEmail_andGoesToCheckEmail', async () => {
  let body: unknown
  server.use(
    http.post(`${API}/signup`, async ({ request }) => {
      body = await request.json()
      return HttpResponse.json({ message: 'ok' }, { status: 202 })
    }),
  )
  await open()

  await userEvent.type(email(), '  name@example.test ')
  await userEvent.type(name(), ' Ada Lovelace ')
  await userEvent.click(submit())

  await waitFor(() => expect(location()).toHaveTextContent('/check-email'))
  expect(body).toEqual({ email: 'name@example.test', displayName: 'Ada Lovelace' })
  // The address is remembered in memory, never in history state (which survives a refresh).
  expect(screen.getByTestId('location-state')).toHaveTextContent('null')
  expect(screen.getByRole('button', { name: /send it again/i })).toBeInTheDocument()
  expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Check your email.')
})

test('signUp_emptyFields_areRefusedBeforeSending', async () => {
  await open()
  await userEvent.click(submit())
  expect(email()).toHaveAccessibleDescription('Enter your email address.')
  expect(name()).toHaveAccessibleDescription(/Enter a display name\./)
  expect(location()).toHaveTextContent('/sign-up')
})

test('signUp_fieldErrors_areShownBesideFields', async () => {
  server.use(
    http.post(`${API}/signup`, () =>
      problem(400, 'VALIDATION_FAILED', { errors: [{ field: 'email', code: 'Email', message: 'must be a well-formed email address' }] }),
    ),
  )
  await open()
  await userEvent.type(email(), 'not-an-email')
  await userEvent.type(name(), 'Ada')
  await userEvent.click(submit())

  await waitFor(() => expect(email()).toHaveAccessibleDescription('must be a well-formed email address'))
  expect(email()).toHaveAttribute('aria-invalid', 'true')
  expect(location()).toHaveTextContent('/sign-up')
})

test('signUp_doubleClick_sendsOneRequest', async () => {
  let calls = 0
  server.use(
    http.post(`${API}/signup`, async () => {
      calls += 1
      await new Promise((resolve) => setTimeout(resolve, 30))
      return HttpResponse.json({ message: 'ok' }, { status: 202 })
    }),
  )
  await open()
  await userEvent.type(email(), 'name@example.test')
  await userEvent.type(name(), 'Ada')

  await userEvent.dblClick(submit())

  await waitFor(() => expect(location()).toHaveTextContent('/check-email'))
  expect(calls).toBe(1)
})

test('signUp_whileSending_buttonIsBusy', async () => {
  let release!: () => void
  server.use(
    http.post(`${API}/signup`, async () => {
      await new Promise<void>((resolve) => (release = resolve))
      return HttpResponse.json({ message: 'ok' }, { status: 202 })
    }),
  )
  await open()
  await userEvent.type(email(), 'name@example.test')
  await userEvent.type(name(), 'Ada')
  await userEvent.click(submit())

  await waitFor(() => expect(submit()).toHaveAttribute('aria-busy', 'true'))
  expect(submit()).toBeDisabled()
  release()
  await waitFor(() => expect(location()).toHaveTextContent('/check-email'))
})

test('signUp_apiUnreachable_keepsTypedValues_showsNotice', async () => {
  server.use(http.post(`${API}/signup`, () => HttpResponse.error()))
  await open()
  await userEvent.type(email(), 'name@example.test')
  await userEvent.type(name(), 'Ada')
  await userEvent.click(submit())

  expect(await screen.findByRole('alert')).toHaveTextContent(/can.t reach the store/i)
  expect(email()).toHaveValue('name@example.test')
  expect(name()).toHaveValue('Ada')
})

test('signUp_rateLimited_saysHowLong', async () => {
  server.use(http.post(`${API}/signup`, () => problem(429, 'RATE_LIMITED', {}, { 'Retry-After': '42' })))
  await open()
  await userEvent.type(email(), 'name@example.test')
  await userEvent.type(name(), 'Ada')
  await userEvent.click(submit())

  expect(await screen.findByRole('alert')).toHaveTextContent('42 seconds')
})

test('signUp_signedIn_isRedirected', async () => {
  await renderApp('/sign-up', { account: anAccount() })
  await waitFor(() => expect(location()).toHaveTextContent('/account/profile'))
})

test('signUp_hasLinkToSignIn', async () => {
  await open()
  expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/sign-in')
})

test('signUp_passesAxe', async () => {
  const { container } = await open()
  await expectNoA11yViolations(container)
})
