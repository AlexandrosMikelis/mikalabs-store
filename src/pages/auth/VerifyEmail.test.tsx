import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { API, aSession, anAccount, problem } from '../../test/handlers.ts'
import { renderApp } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

const password = () => screen.getByLabelText('New password')
const repeat = () => screen.getByLabelText('Repeat password')
const submit = () => screen.getByRole('button', { name: /create account/i })
const location = () => screen.getByTestId('location')

async function open(path = '/verify-email?token=tok-123', account: ReturnType<typeof anAccount> | null = null) {
  await renderApp(path, { account })
  await screen.findByRole('heading', { level: 1 })
}

async function fill(first: string, second = first) {
  await userEvent.type(password(), first)
  await userEvent.type(repeat(), second)
  await userEvent.click(submit())
}

test('verify_removesTokenFromAddress', async () => {
  await open()
  await waitFor(() => expect(location()).toHaveTextContent(/^\/verify-email$/))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Choose a password.')
})

test('verify_noToken_showsLinkInvalid', async () => {
  await open('/verify-email')
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('This link is no longer valid.')
  expect(screen.queryByLabelText('New password')).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: /start again/i })).toHaveAttribute('href', '/sign-up')
})

test('verify_shortPassword_isRefusedBeforeSending', async () => {
  await open()
  await fill('short')
  expect(password()).toHaveAccessibleDescription(/at least 10 characters/i)
  expect(location()).toHaveTextContent('/verify-email')
})

test('verify_mismatch_isRefusedBeforeSending', async () => {
  await open()
  await fill('a-long-password', 'a-different-password')
  expect(repeat()).toHaveAccessibleDescription(/don.t match/i)
})

test('verify_success_signsIn_refreshesSession_goesToHandleWithWelcome', async () => {
  let body: unknown
  let verified = false
  let sessionReadsAfter = 0
  server.use(
    http.get(`${API}/session`, () => {
      if (verified) sessionReadsAfter += 1
      return HttpResponse.json(aSession(verified ? anAccount() : null, verified ? 'csrf-2' : 'csrf-1'))
    }),
    http.post(`${API}/verify-email`, async ({ request }) => {
      body = await request.json()
      verified = true
      return HttpResponse.json(anAccount())
    }),
  )
  await renderApp('/verify-email?token=tok-123')
  await screen.findByRole('heading', { level: 1 })

  await fill('a-long-password')

  await waitFor(() => expect(location()).toHaveTextContent('/account/handle'))
  expect(body).toEqual({ token: 'tok-123', password: 'a-long-password' })
  expect(sessionReadsAfter).toBeGreaterThan(0)
  expect(screen.getByTestId('location-state')).toHaveTextContent('{"welcome":true}')
})

test('verify_tokenInvalid_showsLinkInvalidWithWaysForward', async () => {
  server.use(http.post(`${API}/verify-email`, () => problem(400, 'TOKEN_INVALID')))
  await open()
  await fill('a-long-password')

  expect(await screen.findByRole('heading', { level: 1, name: 'This link is no longer valid.' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /start again/i })).toHaveAttribute('href', '/sign-up')
  expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/sign-in')
})

test('verify_passwordRuleFromServer_isShownUnderField', async () => {
  server.use(
    http.post(`${API}/verify-email`, () =>
      problem(400, 'VALIDATION_FAILED', { detail: 'The password must not be the same as your email address.' }),
    ),
  )
  await open()
  await fill('name@example.test')

  await waitFor(() => expect(password()).toHaveAccessibleDescription(/must not be the same as your email/))
  expect(password()).toHaveAttribute('aria-invalid', 'true')
})

test('verify_whileSignedInAsSomeoneElse_stillWorks', async () => {
  const other = anAccount({ email: 'other@example.test' })
  server.use(http.post(`${API}/verify-email`, () => HttpResponse.json(anAccount())))
  await open('/verify-email?token=tok-123', other)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Choose a password.')

  await fill('a-long-password')

  await waitFor(() => expect(location()).toHaveTextContent('/account/handle'))
})

test('verify_passwordFields_useNewPasswordAutocomplete', async () => {
  await open()
  expect(password()).toHaveAttribute('autocomplete', 'new-password')
  expect(password()).toHaveAttribute('type', 'password')
})

test('verify_sessionReadFailsAfterSuccess_stillContinues', async () => {
  let verified = false
  server.use(
    http.get(`${API}/session`, () => (verified ? HttpResponse.error() : HttpResponse.json(aSession(null)))),
    http.post(`${API}/verify-email`, () => {
      verified = true
      return HttpResponse.json(anAccount())
    }),
  )
  await renderApp('/verify-email?token=tok-123')
  await screen.findByRole('heading', { level: 1 })

  await fill('a-long-password')

  await waitFor(() => expect(location()).toHaveTextContent('/account/handle'))
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
