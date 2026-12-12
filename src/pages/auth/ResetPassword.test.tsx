import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { API, problem } from '../../test/handlers.ts'
import { renderApp } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

const location = () => screen.getByTestId('location')

async function fill(password = 'a-new-long-password') {
  await userEvent.type(screen.getByLabelText('New password'), password)
  await userEvent.type(screen.getByLabelText('Repeat password'), password)
  await userEvent.click(screen.getByRole('button', { name: /change password/i }))
}

test('reset_removesTokenFromAddress', async () => {
  await renderApp('/reset-password?token=tok-9', { account: null })
  expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Choose a new password.')
  await waitFor(() => expect(location()).toHaveTextContent(/^\/reset-password$/))
})

test('reset_noToken_showsLinkInvalid', async () => {
  await renderApp('/reset-password', { account: null })
  expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('This link is no longer valid.')
  expect(screen.getByRole('link', { name: /send a new link/i })).toHaveAttribute('href', '/forgot-password')
})

test('reset_success_goesToSignInWithNotice', async () => {
  let body: unknown
  server.use(
    http.post(`${API}/password/reset`, async ({ request }) => {
      body = await request.json()
      return new HttpResponse(null, { status: 204 })
    }),
  )
  await renderApp('/reset-password?token=tok-9', { account: null })
  await screen.findByRole('heading', { level: 1 })

  await fill()

  await waitFor(() => expect(location()).toHaveTextContent('/sign-in'))
  expect(body).toEqual({ token: 'tok-9', password: 'a-new-long-password' })
  expect(await screen.findByRole('status')).toHaveTextContent('Password changed. Sign in with the new one.')
})

test('reset_tokenInvalid_offersNewLink', async () => {
  server.use(http.post(`${API}/password/reset`, () => problem(400, 'TOKEN_INVALID')))
  await renderApp('/reset-password?token=tok-9', { account: null })
  await screen.findByRole('heading', { level: 1 })

  await fill()

  expect(await screen.findByRole('heading', { level: 1, name: 'This link is no longer valid.' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /send a new link/i })).toHaveAttribute('href', '/forgot-password')
})

test('reset_mismatch_isRefusedBeforeSending', async () => {
  await renderApp('/reset-password?token=tok-9', { account: null })
  await screen.findByRole('heading', { level: 1 })
  await userEvent.type(screen.getByLabelText('New password'), 'a-new-long-password')
  await userEvent.type(screen.getByLabelText('Repeat password'), 'something-else-here')
  await userEvent.click(screen.getByRole('button', { name: /change password/i }))
  expect(screen.getByLabelText('Repeat password')).toHaveAccessibleDescription(/don.t match/i)
})
