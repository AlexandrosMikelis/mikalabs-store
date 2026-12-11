import { act, renderHook, waitFor } from '@testing-library/react'
import { useSubmit } from './useSubmit.ts'

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

test('useSubmit_secondCallWhileBusy_isIgnored', async () => {
  const gate = deferred<string>()
  const fn = vi.fn(() => gate.promise)
  const { result } = renderHook(() => useSubmit(fn))

  let first!: Promise<string | undefined>
  let second!: Promise<string | undefined>
  act(() => {
    first = result.current.submit()
    second = result.current.submit()
  })
  expect(result.current.busy).toBe(true)
  await act(async () => gate.resolve('done'))

  expect(fn).toHaveBeenCalledTimes(1)
  await expect(first).resolves.toBe('done')
  await expect(second).resolves.toBeUndefined()
  expect(result.current.busy).toBe(false)
})

test('useSubmit_failure_keepsError_andClearClearsIt', async () => {
  const boom = new Error('boom')
  const { result } = renderHook(() => useSubmit(() => Promise.reject(boom)))

  await act(async () => {
    await result.current.submit()
  })
  expect(result.current.error).toBe(boom)
  expect(result.current.busy).toBe(false)

  act(() => result.current.clear())
  expect(result.current.error).toBeNull()
})

test('useSubmit_newSubmit_clearsPreviousError', async () => {
  let fail = true
  const { result } = renderHook(() => useSubmit(() => (fail ? Promise.reject(new Error('x')) : Promise.resolve('ok'))))
  await act(async () => {
    await result.current.submit()
  })
  fail = false
  await act(async () => {
    await result.current.submit()
  })
  await waitFor(() => expect(result.current.error).toBeNull())
})
