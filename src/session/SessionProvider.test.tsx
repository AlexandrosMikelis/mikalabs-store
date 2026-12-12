import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { apiFetch } from '../api/http.ts'
import { API, aSession, anAccount, sessionHandler } from '../test/handlers.ts'
import { server } from '../test/server.ts'
import { SessionProvider, useSession } from './SessionProvider.tsx'

function Probe() {
  const session = useSession()
  return (
    <div>
      <output data-testid="status">{session.status}</output>
      <output data-testid="email">{session.account?.email ?? 'none'}</output>
      <button onClick={() => void session.refresh()}>refresh</button>
      <button onClick={() => void session.confirmSignedIn().then((ok) => (document.title = `confirmed:${ok}`))}>confirm</button>
    </div>
  )
}

function renderProbe() {
  return render(
    <SessionProvider>
      <Probe />
    </SessionProvider>,
  )
}

test('provider_loadsSessionOnce_andExposesAccount', async () => {
  let calls = 0
  server.use(
    http.get(`${API}/session`, () => {
      calls += 1
      return HttpResponse.json(aSession(anAccount()))
    }),
  )

  renderProbe()

  expect(screen.getByTestId('status')).toHaveTextContent('loading')
  await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('ready'))
  expect(screen.getByTestId('email')).toHaveTextContent('name@example.test')
  expect(calls).toBe(1)
})

test('provider_apiUnreachable_statusUnreachable', async () => {
  server.use(http.get(`${API}/session`, () => HttpResponse.error()))

  renderProbe()

  await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('unreachable'))
})

test('refresh_updatesCsrfTokenUsedByNextWrite', async () => {
  server.use(sessionHandler(null, 'csrf-1'))
  let header: string | null = null
  server.use(
    http.post(`${API}/thing`, ({ request }) => {
      header = request.headers.get('X-CSRF-TOKEN')
      return new HttpResponse(null, { status: 204 })
    }),
  )
  renderProbe()
  await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('ready'))

  await apiFetch('POST', '/api/v1/account/thing')
  expect(header).toBe('csrf-1')

  server.use(sessionHandler(anAccount(), 'csrf-2'))
  await userEvent.click(screen.getByText('refresh'))
  await waitFor(() => expect(screen.getByTestId('email')).toHaveTextContent('name@example.test'))
  await apiFetch('POST', '/api/v1/account/thing')
  expect(header).toBe('csrf-2')
})

test('confirmSignedIn_sessionGone_clearsAccount_returnsFalse', async () => {
  server.use(sessionHandler(anAccount()))
  renderProbe()
  await waitFor(() => expect(screen.getByTestId('email')).toHaveTextContent('name@example.test'))

  server.use(sessionHandler(null))
  await userEvent.click(screen.getByText('confirm'))

  await waitFor(() => expect(document.title).toBe('confirmed:false'))
  expect(screen.getByTestId('email')).toHaveTextContent('none')
})

test('confirmSignedIn_stillSignedIn_returnsTrue', async () => {
  server.use(sessionHandler(anAccount()))
  renderProbe()
  await waitFor(() => expect(screen.getByTestId('email')).toHaveTextContent('name@example.test'))

  await userEvent.click(screen.getByText('confirm'))

  await waitFor(() => expect(document.title).toBe('confirmed:true'))
  expect(screen.getByTestId('email')).toHaveTextContent('name@example.test')
})

test('provider_refocusAfterFiveMinutes_rereadsSession', async () => {
  let calls = 0
  server.use(
    http.get(`${API}/session`, () => {
      calls += 1
      return HttpResponse.json(aSession(null))
    }),
  )
  const now = vi.spyOn(Date, 'now').mockReturnValue(1_000_000)
  renderProbe()
  await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('ready'))

  now.mockReturnValue(1_000_000 + 4 * 60_000)
  act(() => void window.dispatchEvent(new Event('focus')))
  expect(calls).toBe(1)

  now.mockReturnValue(1_000_000 + 6 * 60_000)
  act(() => void window.dispatchEvent(new Event('focus')))
  await waitFor(() => expect(calls).toBe(2))
  now.mockRestore()
})
