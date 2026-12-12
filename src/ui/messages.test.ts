import { ApiError } from '../api/http.ts'
import { fieldErrorsFrom, messageFor } from './messages.ts'

const error = (code: string, extra: object = {}, retryAfter?: number) => new ApiError({ status: 400, code, ...extra }, retryAfter)

test('messageFor_rateLimited_saysSeconds', () => {
  expect(messageFor(error('RATE_LIMITED', {}, 42))).toContain('42 seconds')
})

test('messageFor_rateLimited_saysMinutes', () => {
  expect(messageFor(error('RATE_LIMITED', {}, 130))).toContain('3 minutes')
})

test('messageFor_rateLimited_withoutHeader_saysAMoment', () => {
  expect(messageFor(error('RATE_LIMITED'))).toMatch(/a moment/)
})

test('messageFor_networkError_saysCantReach', () => {
  expect(messageFor(error('NETWORK_ERROR'))).toMatch(/can.t reach the store/i)
})

test('messageFor_unknown_includesRequestId', () => {
  const message = messageFor(error('SOMETHING_NEW', { requestId: 'req-9' }))
  expect(message).toMatch(/something went wrong/i)
  expect(message).toContain('req-9')
})

test('messageFor_validationWithoutFieldErrors_usesDetail', () => {
  expect(messageFor(error('VALIDATION_FAILED', { detail: 'The password must be at least 10 characters.' }))).toBe(
    'The password must be at least 10 characters.',
  )
})

test('messageFor_validationWithFieldErrors_saysCheckFields', () => {
  const e = error('VALIDATION_FAILED', { detail: 'x', errors: [{ field: 'email', code: 'Email', message: 'bad' }] })
  expect(messageFor(e)).toMatch(/check the highlighted/i)
})

test('messageFor_override_wins', () => {
  expect(messageFor(error('UNAUTHENTICATED'), { UNAUTHENTICATED: 'The password is wrong.' })).toBe('The password is wrong.')
})

test('messageFor_notAnApiError_isGeneral', () => {
  expect(messageFor(new Error('boom'))).toMatch(/something went wrong/i)
})

test.each(['UNAUTHENTICATED', 'ACCESS_DENIED', 'REAUTHENTICATION_REQUIRED', 'TOKEN_INVALID', 'HANDLE_TAKEN', 'CONFLICT', 'RESOURCE_NOT_FOUND', 'INTERNAL_ERROR', 'UPSTREAM_UNAVAILABLE'])(
  'messageFor_%s_hasItsOwnSentence',
  (code) => {
    expect(messageFor(error(code))).not.toMatch(/^Something went wrong\. Try again\.$/)
  },
)

test('fieldErrorsFrom_mapsFieldToMessage', () => {
  const e = error('VALIDATION_FAILED', {
    errors: [
      { field: 'email', code: 'Email', message: 'must be an email address' },
      { field: 'links[1].url', code: 'Pattern', message: 'must start with https://' },
    ],
  })
  expect(fieldErrorsFrom(e)).toEqual({ email: 'must be an email address', 'links[1].url': 'must start with https://' })
})

test('fieldErrorsFrom_otherErrors_isEmpty', () => {
  expect(fieldErrorsFrom(new Error('boom'))).toEqual({})
  expect(fieldErrorsFrom(error('RATE_LIMITED'))).toEqual({})
})
