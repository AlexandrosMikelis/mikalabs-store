import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expectNoA11yViolations } from '../../test/a11y.ts'
import { API, aSession, anAccount, problem } from '../../test/handlers.ts'
import { renderApp } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

const button = () => screen.getByRole('button', { name: 'Delete account' })
const word = () => screen.getByLabelText(/type “delete” to confirm/i)
const password = () => screen.getByLabelText('Password')

async function open() {
  const view = await renderApp('/account/delete', { account: anAccount() })
  await screen.findByRole('heading', { level: 1, name: 'Delete account.' })
  return view
}

test('delete_buttonDisabledUntilWordTyped', async () => {
  await open()
  expect(button()).toBeDisabled()
  await userEvent.type(word(), 'delet')
  expect(button()).toBeDisabled()
  await userEvent.type(word(), 'e')
  expect(button()).toBeEnabled()
})

test('delete_success_signsOut_goesHomeWithNotice', async () => {
  let deleted = false
  let body: unknown
  server.use(
    http.get(`${API}/session`, () => HttpResponse.json(aSession(deleted ? null : anAccount()))),
    http.delete(`${API}/me`, async ({ request }) => {
      body = await request.json()
      deleted = true
      return new HttpResponse(null, { status: 204 })
    }),
  )
  await renderApp('/account/delete')
  await screen.findByRole('heading', { level: 1, name: 'Delete account.' })
  await userEvent.type(password(), 'a-long-password')
  await userEvent.type(word(), 'delete')

  await userEvent.click(button())

  await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/))
  expect(body).toEqual({ password: 'a-long-password' })
  expect(await screen.findByRole('status')).toHaveTextContent('Your account was deleted.')
  expect(await within(screen.getByRole('banner')).findByRole('link', { name: 'Sign in' })).toBeInTheDocument()
})

test('delete_wrongPassword_showsError', async () => {
  server.use(http.delete(`${API}/me`, () => problem(401, 'UNAUTHENTICATED')))
  await open()
  await userEvent.type(password(), 'not-the-password')
  await userEvent.type(word(), 'delete')
  await userEvent.click(button())

  await waitFor(() => expect(password()).toHaveAccessibleDescription('That password is wrong, or there were too many attempts. Wait a few minutes and try again.'))
  expect(screen.getByTestId('location')).toHaveTextContent('/account/delete')
})

test('delete_emptyPassword_isRefusedBeforeSending', async () => {
  await open()
  await userEvent.type(word(), 'delete')
  await userEvent.click(button())
  expect(password()).toHaveAccessibleDescription('Enter your password.')
})

test('delete_passesAxe', async () => {
  const { container } = await open()
  await expectNoA11yViolations(container)
})

test('delete_accountWithoutPassword_asksForNoPassword_andSendsNone', async () => {
  let body: string | undefined
  let deleted = false
  server.use(
    http.get(`${API}/session`, () => HttpResponse.json(aSession(deleted ? null : anAccount({ hasPassword: false, providers: ['google'] })))),
    http.delete(`${API}/me`, async ({ request }) => {
      body = await request.text()
      deleted = true
      return new HttpResponse(null, { status: 204 })
    }),
  )
  await renderApp('/account/delete')
  await screen.findByRole('heading', { level: 1, name: 'Delete account.' })
  expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
  await userEvent.type(word(), 'delete')
  await userEvent.click(button())
  await waitFor(() => expect(body).toBe(''))
})
