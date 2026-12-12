import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { API } from '../../test/handlers.ts'
import { renderApp } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

test('forgot_sameMessageForAnyOutcome', async () => {
  const emails: string[] = []
  server.use(
    http.post(`${API}/password/forgot`, async ({ request }) => {
      emails.push(((await request.json()) as { email: string }).email)
      return HttpResponse.json({ message: 'ok' }, { status: 202 })
    }),
  )
  await renderApp('/forgot-password', { account: null })

  await userEvent.type(await screen.findByLabelText('Email'), ' name@example.test ')
  await userEvent.click(screen.getByRole('button', { name: /send the link/i }))

  expect(await screen.findByRole('status')).toHaveTextContent('If that address has an account, we’ve sent a link. It works for 1 hour.')
  expect(emails).toEqual(['name@example.test'])
  expect(screen.getByRole('status').textContent).not.toContain('example.test')
})

test('forgot_emptyEmail_isRefusedBeforeSending', async () => {
  await renderApp('/forgot-password', { account: null })
  await userEvent.click(await screen.findByRole('button', { name: /send the link/i }))
  expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Enter your email address.')
})

test('forgot_serverFieldError_isShownBesideTheField', async () => {
  const { problem } = await import('../../test/handlers.ts')
  server.use(
    http.post(`${API}/password/forgot`, () =>
      problem(400, 'VALIDATION_FAILED', { errors: [{ field: 'email', code: 'Email', message: 'must be a well-formed email address' }] }),
    ),
  )
  await renderApp('/forgot-password', { account: null })
  await userEvent.type(await screen.findByLabelText('Email'), 'not-an-email')
  await userEvent.click(screen.getByRole('button', { name: /send the link/i }))

  expect(await screen.findByText('must be a well-formed email address')).toBeInTheDocument()
  expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
