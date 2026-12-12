import { http, HttpResponse } from 'msw'
import { API, aSession, anAccount } from '../test/handlers.ts'
import { server } from '../test/server.ts'
import * as account from './account.ts'
import { setCsrfSource } from './http.ts'

type Seen = { method: string; path: string; body: unknown }

/** Records the one request the function under test makes and answers it. */
function record(method: 'get' | 'post' | 'put' | 'delete', path: string, answer: unknown, status = 200): Seen {
  const seen: Seen = { method: '', path: '', body: undefined }
  server.use(
    http[method](`${API}${path}`, async ({ request }) => {
      seen.method = request.method
      seen.path = new URL(request.url).pathname
      const text = await request.text()
      seen.body = text === '' ? undefined : JSON.parse(text)
      return answer === undefined ? new HttpResponse(null, { status }) : HttpResponse.json(answer, { status })
    }),
  )
  return seen
}

beforeEach(() => {
  setCsrfSource(
    () => 'csrf-1',
    async () => 'csrf-1',
  )
})

test('getSession_getsSession', async () => {
  record('get', '/session', aSession(null))
  await expect(account.getSession()).resolves.toEqual(aSession(null))
})

test('signUp_postsEmailAndDisplayName', async () => {
  const seen = record('post', '/signup', { message: 'ok' }, 202)
  await account.signUp('name@example.test', 'Ada')
  expect(seen).toEqual({ method: 'POST', path: '/api/v1/account/signup', body: { email: 'name@example.test', displayName: 'Ada' } })
})

test('resendVerification_postsEmail', async () => {
  const seen = record('post', '/verify-email/resend', { message: 'ok' }, 202)
  await account.resendVerification('name@example.test')
  expect(seen.body).toEqual({ email: 'name@example.test' })
})

test('verifyEmail_postsTokenAndPassword_returnsAccount', async () => {
  const seen = record('post', '/verify-email', anAccount())
  await expect(account.verifyEmail('tok', 'a-long-password')).resolves.toEqual(anAccount())
  expect(seen.body).toEqual({ token: 'tok', password: 'a-long-password' })
})

test('login_postsEmailAndPassword_returnsAccount', async () => {
  const seen = record('post', '/login', anAccount())
  await expect(account.login('name@example.test', 'a-long-password')).resolves.toEqual(anAccount())
  expect(seen.body).toEqual({ email: 'name@example.test', password: 'a-long-password' })
})

test('logout_posts', async () => {
  const seen = record('post', '/logout', undefined, 204)
  await account.logout()
  expect(seen.method).toBe('POST')
})

test('forgotPassword_postsEmail', async () => {
  const seen = record('post', '/password/forgot', { message: 'ok' }, 202)
  await account.forgotPassword('name@example.test')
  expect(seen.body).toEqual({ email: 'name@example.test' })
})

test('resetPassword_postsTokenAndPassword', async () => {
  const seen = record('post', '/password/reset', undefined, 204)
  await account.resetPassword('tok', 'a-long-password')
  expect(seen.body).toEqual({ token: 'tok', password: 'a-long-password' })
})

test('changePassword_withCurrent_sendsBoth', async () => {
  const seen = record('post', '/password/change', undefined, 204)
  await account.changePassword('old-password-1', 'new-password-1')
  expect(seen.body).toEqual({ currentPassword: 'old-password-1', newPassword: 'new-password-1' })
})

test('changePassword_withoutCurrent_omitsIt', async () => {
  const seen = record('post', '/password/change', undefined, 204)
  await account.changePassword(null, 'new-password-1')
  expect(seen.body).toEqual({ newPassword: 'new-password-1' })
})

test('getMe_returnsAccount', async () => {
  record('get', '/me', anAccount())
  await expect(account.getMe()).resolves.toEqual(anAccount())
})

test('deleteMe_sendsDeleteWithPassword', async () => {
  const seen = record('delete', '/me', undefined, 204)
  await account.deleteMe('a-long-password')
  expect(seen).toEqual({ method: 'DELETE', path: '/api/v1/account/me', body: { password: 'a-long-password' } })
})

test('deleteMe_withoutPassword_sendsNoBody', async () => {
  const seen = record('delete', '/me', undefined, 204)
  await account.deleteMe(null)
  expect(seen.body).toBeUndefined()
})

test('updateProfile_putsProfile_returnsProfile', async () => {
  const profile = { handle: 'ada', displayName: 'Ada', bio: null, website: null, links: [] }
  const seen = record('put', '/me/profile', profile)
  const update = { displayName: 'Ada', bio: null, website: null, links: [] }
  await expect(account.updateProfile(update)).resolves.toEqual(profile)
  expect(seen.body).toEqual(update)
})

test('setHandle_putsHandle', async () => {
  const seen = record('put', '/me/handle', anAccount().profile)
  await account.setHandle('ada')
  expect(seen.body).toEqual({ handle: 'ada' })
})

test('isHandleAvailable_encodesHandleInPath', async () => {
  const seen = record('get', '/handles/:handle/available', { handle: 'a b', available: true })
  await expect(account.isHandleAvailable('a b')).resolves.toBe(true)
  expect(seen.path).toBe('/api/v1/account/handles/a%20b/available')
})

// The server leaves a field out of its answer when the value is null. These pin that the store
// reads a missing field as null, so the rest of the app can rely on the types.
const SPARSE_PROFILE = { displayName: 'Ada', links: [] }
const SPARSE_ACCOUNT = {
  id: '0193b1a0-0000-7000-8000-000000000001',
  email: 'name@example.test',
  hasPassword: true,
  providers: [],
  memberSince: '2026-12-01T10:00:00Z',
  profile: SPARSE_PROFILE,
}
const FULL_PROFILE = { handle: null, displayName: 'Ada', bio: null, website: null, links: [] }

test('getSession_signedOutAnswerWithoutAccountField_givesNullAccount', async () => {
  record('get', '/session', { authenticated: false, csrfToken: 'csrf-1', providers: [] })
  await expect(account.getSession()).resolves.toEqual({ authenticated: false, account: null, csrfToken: 'csrf-1', providers: [] })
})

test('getSession_accountWithMissingProfileFields_fillsThemWithNull', async () => {
  record('get', '/session', { authenticated: true, account: SPARSE_ACCOUNT, csrfToken: 'csrf-1', providers: [] })
  const session = await account.getSession()
  expect(session.account?.profile).toEqual(FULL_PROFILE)
})

test('getMe_missingProfileFields_fillsThemWithNull', async () => {
  record('get', '/me', SPARSE_ACCOUNT)
  await expect(account.getMe()).resolves.toEqual({ ...SPARSE_ACCOUNT, profile: FULL_PROFILE })
})

test('login_missingProfileFields_fillsThemWithNull', async () => {
  record('post', '/login', SPARSE_ACCOUNT)
  expect((await account.login('name@example.test', 'correct horse battery')).profile).toEqual(FULL_PROFILE)
})

test('verifyEmail_missingProfileFields_fillsThemWithNull', async () => {
  record('post', '/verify-email', SPARSE_ACCOUNT)
  expect((await account.verifyEmail('tok', 'correct horse battery')).profile).toEqual(FULL_PROFILE)
})

test('updateProfile_missingFields_fillsThemWithNull', async () => {
  record('put', '/me/profile', SPARSE_PROFILE)
  await expect(account.updateProfile({ displayName: 'Ada', bio: null, website: null, links: [] })).resolves.toEqual(FULL_PROFILE)
})

test('setHandle_missingFields_fillsThemWithNull', async () => {
  record('put', '/me/handle', { ...SPARSE_PROFILE, handle: 'ada' })
  await expect(account.setHandle('ada')).resolves.toEqual({ ...FULL_PROFILE, handle: 'ada' })
})
