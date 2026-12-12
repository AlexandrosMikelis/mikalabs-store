import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { Account } from '../../api/types.ts'
import { API, anAccount, problem } from '../../test/handlers.ts'
import { renderApp } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

const submit = () => screen.getByRole('button', { name: /change password/i })

async function open(account: Account = anAccount()) {
  await renderApp('/account/password', { account })
  await screen.findByRole('heading', { level: 1, name: 'Password.' })
}

async function fill(current: string | null, next = 'a-new-long-password') {
  if (current !== null) await userEvent.type(screen.getByLabelText('Current password'), current)
  await userEvent.type(screen.getByLabelText('New password'), next)
  await userEvent.type(screen.getByLabelText('Repeat password'), next)
  await userEvent.click(submit())
}

test('password_success_showsNotice_andClearsFields', async () => {
  let body: unknown
  server.use(
    http.post(`${API}/password/change`, async ({ request }) => {
      body = await request.json()
      return new HttpResponse(null, { status: 204 })
    }),
  )
  await open()
  await fill('old-long-password')

  expect(await screen.findByRole('status')).toHaveTextContent('Password changed. Your other devices were signed out.')
  expect(body).toEqual({ currentPassword: 'old-long-password', newPassword: 'a-new-long-password' })
  expect(screen.getByLabelText('Current password')).toHaveValue('')
  expect(screen.getByLabelText('New password')).toHaveValue('')
  expect(screen.getByLabelText('Repeat password')).toHaveValue('')
})

test('password_withoutExistingPassword_hidesCurrentField', async () => {
  let body: unknown
  server.use(
    http.post(`${API}/password/change`, async ({ request }) => {
      body = await request.json()
      return new HttpResponse(null, { status: 204 })
    }),
  )
  await open(anAccount({ hasPassword: false }))
  expect(screen.queryByLabelText('Current password')).not.toBeInTheDocument()
  await fill(null)
  await screen.findByRole('status')
  expect(body).toEqual({ newPassword: 'a-new-long-password' })
})

test('password_wrongCurrent_showsFieldError', async () => {
  server.use(http.post(`${API}/password/change`, () => problem(401, 'UNAUTHENTICATED')))
  await open()
  await fill('not-the-password')

  await waitFor(() => expect(screen.getByLabelText('Current password')).toHaveAccessibleDescription('That password is wrong, or there were too many attempts. Wait a few minutes and try again.'))
  expect(screen.getByTestId('location')).toHaveTextContent('/account/password')
})

test('password_emptyCurrent_isRefusedBeforeSending', async () => {
  await open()
  await fill(null)
  expect(screen.getByLabelText('Current password')).toHaveAccessibleDescription('Enter your current password.')
})

test('password_reauthenticationRequired_asksToSignInAgain', async () => {
  server.use(http.post(`${API}/password/change`, () => problem(403, 'REAUTHENTICATION_REQUIRED')))
  await open(anAccount({ hasPassword: false }))
  await fill(null)
  expect(await screen.findByRole('alert')).toHaveTextContent(/sign out, sign in again/i)
})

test('password_ruleFromServer_isShownUnderNewPassword', async () => {
  server.use(http.post(`${API}/password/change`, () => problem(400, 'VALIDATION_FAILED', { detail: 'The password must not be the same as your email address.' })))
  await open()
  await fill('old-long-password', 'name@example.test')
  await waitFor(() => expect(screen.getByLabelText('New password')).toHaveAccessibleDescription(/must not be the same as your email/))
})
