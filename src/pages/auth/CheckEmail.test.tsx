import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { API } from '../../test/handlers.ts'
import { renderApp } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

function recordResends(): string[] {
  const emails: string[] = []
  server.use(
    http.post(`${API}/verify-email/resend`, async ({ request }) => {
      emails.push(((await request.json()) as { email: string }).email)
      return HttpResponse.json({ message: 'ok' }, { status: 202 })
    }),
  )
  return emails
}

test('checkEmail_saysLinkWasSent_withoutConfirmingTheAccount', async () => {
  await renderApp('/check-email', { account: null, state: { email: 'name@example.test' } })
  expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Check your email.')
  expect(screen.getByRole('main')).toHaveTextContent(/if that address can be used/i)
  expect(screen.getByRole('main')).toHaveTextContent('24 hours')
})

test('checkEmail_resend_usesRememberedEmail', async () => {
  const emails = recordResends()
  await renderApp('/check-email', { account: null, state: { email: 'name@example.test' } })

  await userEvent.click(await screen.findByRole('button', { name: /send it again/i }))

  expect(await screen.findByRole('status')).toHaveTextContent('Sent, if that address can be used.')
  expect(emails).toEqual(['name@example.test'])
  expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
})

test('checkEmail_withoutEmail_asksForIt', async () => {
  const emails = recordResends()
  await renderApp('/check-email', { account: null })

  await userEvent.type(await screen.findByLabelText('Email'), ' other@example.test ')
  await userEvent.click(screen.getByRole('button', { name: /send the link/i }))

  await waitFor(() => expect(emails).toEqual(['other@example.test']))
  expect(await screen.findByRole('status')).toHaveTextContent('Sent, if that address can be used.')
})

test('checkEmail_neverShowsWhetherAccountExists', async () => {
  // The API answers every address the same way; the page must add nothing that differs by address.
  recordResends()
  const first = await renderApp('/check-email', { account: null, state: { email: 'known@example.test' } })
  await userEvent.click(await screen.findByRole('button', { name: /send it again/i }))
  await screen.findByRole('status')
  const textForKnown = screen.getByRole('main').textContent
  first.unmount()

  await renderApp('/check-email', { account: null, state: { email: 'unknown@example.test' } })
  await userEvent.click(await screen.findByRole('button', { name: /send it again/i }))
  await screen.findByRole('status')

  expect(screen.getByRole('main').textContent).toBe(textForKnown)
  expect(textForKnown).not.toContain('example.test')
})
