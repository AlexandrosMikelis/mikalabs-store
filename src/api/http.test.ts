import { http, HttpResponse } from 'msw'
import { API, problem } from '../test/handlers.ts'
import { server } from '../test/server.ts'
import { ApiError, NETWORK_ERROR, apiFetch, setCsrfSource } from './http.ts'

const PATH = '/api/v1/account/thing'
const URL = `${API}/thing`

function useToken(token: string | null, refreshed = 'fresh-token') {
  const state = { token, refreshes: 0 }
  setCsrfSource(
    () => state.token,
    async () => {
      state.refreshes += 1
      state.token = refreshed
      return refreshed
    },
  )
  return state
}

async function caught(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise
  } catch (e) {
    if (e instanceof ApiError) return e
    throw e
  }
  throw new Error('expected an ApiError')
}

test('get_sendsCredentials_noCsrfHeader', async () => {
  useToken('csrf-1')
  // The mock server does not see the credentials mode, so read it from the call to fetch itself.
  const fetchSpy = vi.spyOn(globalThis, 'fetch')
  let header: string | null = 'unset'
  server.use(
    http.get(URL, ({ request }) => {
      header = request.headers.get('X-CSRF-TOKEN')
      return HttpResponse.json({ ok: true })
    }),
  )

  const result = await apiFetch<{ ok: boolean }>('GET', PATH)

  expect(result).toEqual({ ok: true })
  expect(fetchSpy.mock.calls[0]?.[1]).toMatchObject({ method: 'GET', credentials: 'include' })
  expect(header).toBeNull()
  fetchSpy.mockRestore()
})

test('post_sendsCsrfHeader', async () => {
  useToken('csrf-1')
  let header: string | null = null
  let body: unknown
  server.use(
    http.post(URL, async ({ request }) => {
      header = request.headers.get('X-CSRF-TOKEN')
      body = await request.json()
      return HttpResponse.json({ ok: true })
    }),
  )

  await apiFetch('POST', PATH, { a: 1 })

  expect(header).toBe('csrf-1')
  expect(body).toEqual({ a: 1 })
})

test('post_withoutToken_refreshesFirst', async () => {
  const state = useToken(null)
  let header: string | null = null
  server.use(
    http.post(URL, ({ request }) => {
      header = request.headers.get('X-CSRF-TOKEN')
      return new HttpResponse(null, { status: 204 })
    }),
  )

  await apiFetch('POST', PATH)

  expect(state.refreshes).toBe(1)
  expect(header).toBe('fresh-token')
})

test('post_403AccessDenied_refreshesAndRetriesOnce', async () => {
  const state = useToken('stale')
  const tokens: (string | null)[] = []
  server.use(
    http.post(URL, ({ request }) => {
      const token = request.headers.get('X-CSRF-TOKEN')
      tokens.push(token)
      return token === 'fresh-token' ? HttpResponse.json({ ok: true }) : problem(403, 'ACCESS_DENIED')
    }),
  )

  const result = await apiFetch<{ ok: boolean }>('POST', PATH, {})

  expect(result).toEqual({ ok: true })
  expect(tokens).toEqual(['stale', 'fresh-token'])
  expect(state.refreshes).toBe(1)
})

test('post_403Twice_throwsApiError', async () => {
  const state = useToken('stale')
  let calls = 0
  server.use(
    http.post(URL, () => {
      calls += 1
      return problem(403, 'ACCESS_DENIED')
    }),
  )

  const error = await caught(apiFetch('POST', PATH, {}))

  expect(error.problem.code).toBe('ACCESS_DENIED')
  expect(calls).toBe(2)
  expect(state.refreshes).toBe(1)
})

test('get_403_isNotRetried', async () => {
  const state = useToken('csrf-1')
  let calls = 0
  server.use(
    http.get(URL, () => {
      calls += 1
      return problem(403, 'ACCESS_DENIED')
    }),
  )

  await caught(apiFetch('GET', PATH))

  expect(calls).toBe(1)
  expect(state.refreshes).toBe(0)
})

test('problem_isParsed_withFieldErrors', async () => {
  useToken('csrf-1')
  server.use(
    http.post(URL, () =>
      problem(400, 'VALIDATION_FAILED', {
        detail: 'Some fields are not valid.',
        errors: [{ field: 'email', code: 'Email', message: 'must be an email address' }],
      }),
    ),
  )

  const error = await caught(apiFetch('POST', PATH, {}))

  expect(error.problem).toMatchObject({
    status: 400,
    code: 'VALIDATION_FAILED',
    detail: 'Some fields are not valid.',
    requestId: 'req-123',
    errors: [{ field: 'email', code: 'Email', message: 'must be an email address' }],
  })
})

test('rateLimited_carriesRetryAfterSeconds', async () => {
  useToken('csrf-1')
  server.use(http.post(URL, () => problem(429, 'RATE_LIMITED', {}, { 'Retry-After': '42' })))

  const error = await caught(apiFetch('POST', PATH, {}))

  expect(error.problem.code).toBe('RATE_LIMITED')
  expect(error.retryAfterSeconds).toBe(42)
})

test('nonJsonError_becomesInternalError', async () => {
  useToken('csrf-1')
  server.use(http.get(URL, () => new HttpResponse('<html>bad gateway</html>', { status: 502 })))

  const error = await caught(apiFetch('GET', PATH))

  expect(error.problem).toMatchObject({ status: 502, code: 'INTERNAL_ERROR' })
})

test('fetchRejects_becomesNetworkError', async () => {
  useToken('csrf-1')
  server.use(http.get(URL, () => HttpResponse.error()))

  const error = await caught(apiFetch('GET', PATH))

  expect(error.problem).toMatchObject({ status: 0, code: NETWORK_ERROR })
})

test('noContent_resolvesUndefined', async () => {
  useToken('csrf-1')
  server.use(http.post(URL, () => new HttpResponse(null, { status: 204 })))

  await expect(apiFetch('POST', PATH)).resolves.toBeUndefined()
})
