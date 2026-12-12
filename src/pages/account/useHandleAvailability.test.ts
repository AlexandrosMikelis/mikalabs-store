import { act, renderHook } from '@testing-library/react'
import { isHandleAvailable } from '../../api/account.ts'
import { useHandleAvailability } from './useHandleAvailability.ts'

// The hook's subject is timing and ordering; the API call itself is covered in account.test.ts.
vi.mock('../../api/account.ts', () => ({ isHandleAvailable: vi.fn() }))
const api = vi.mocked(isHandleAvailable)

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

beforeEach(() => {
  vi.useFakeTimers()
  api.mockReset()
})
afterEach(() => vi.useRealTimers())

const wait400 = () => act(() => vi.advanceTimersByTime(400))
const flush = () => act(async () => void (await Promise.resolve()))

test('availability_empty_orCurrentHandle_isIdle', () => {
  expect(renderHook(() => useHandleAvailability('', 'ada')).result.current).toBe('idle')
  expect(renderHook(() => useHandleAvailability('ada', 'ada')).result.current).toBe('idle')
  wait400()
  expect(api).not.toHaveBeenCalled()
})

test.each(['ab', 'a'.repeat(31), 'has space', 'double--hyphen', '-lead', 'trail-', 'UPPER', 'ünï'])(
  'availability_badPattern_isInvalid_withoutCallingApi (%s)',
  (handle) => {
    const { result } = renderHook(() => useHandleAvailability(handle, null))
    expect(result.current).toBe('invalid')
    wait400()
    expect(api).not.toHaveBeenCalled()
  },
)

test('availability_waits400ms_thenChecks', async () => {
  api.mockResolvedValue(true)
  const { result } = renderHook(() => useHandleAvailability('grace', null))
  expect(result.current).toBe('checking')

  act(() => vi.advanceTimersByTime(399))
  expect(api).not.toHaveBeenCalled()
  act(() => vi.advanceTimersByTime(1))
  expect(api).toHaveBeenCalledWith('grace')

  await flush()
  expect(result.current).toBe('available')
})

test('availability_taken', async () => {
  api.mockResolvedValue(false)
  const { result } = renderHook(() => useHandleAvailability('grace', null))
  wait400()
  await flush()
  expect(result.current).toBe('taken')
})

test('availability_typingQuickly_checksOnlyTheLastValue', async () => {
  api.mockResolvedValue(true)
  const { rerender } = renderHook(({ handle }) => useHandleAvailability(handle, null), { initialProps: { handle: 'gra' } })
  act(() => vi.advanceTimersByTime(200))
  rerender({ handle: 'grac' })
  act(() => vi.advanceTimersByTime(200))
  rerender({ handle: 'grace' })
  wait400()
  expect(api.mock.calls).toEqual([['grace']])
})

test('availability_olderAnswerArrivingLate_isIgnored', async () => {
  const first = deferred<boolean>()
  const second = deferred<boolean>()
  api.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
  const { result, rerender } = renderHook(({ handle }) => useHandleAvailability(handle, null), { initialProps: { handle: 'grace' } })
  wait400()
  rerender({ handle: 'grace-h' })
  wait400()

  await act(async () => second.resolve(true))
  expect(result.current).toBe('available')
  await act(async () => first.resolve(false))
  expect(result.current).toBe('available')
})

test('availability_error_isUnknown', async () => {
  api.mockRejectedValue(new Error('rate limited'))
  const { result } = renderHook(() => useHandleAvailability('grace', null))
  wait400()
  await flush()
  expect(result.current).toBe('unknown')
})
