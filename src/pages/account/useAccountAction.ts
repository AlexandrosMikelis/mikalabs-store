import { ApiError } from '../../api/http.ts'
import { useSession } from '../../session/SessionProvider.tsx'
import { useSubmit, type Submit } from '../../ui/useSubmit.ts'

/**
 * A submit action for account pages. A 401 there is ambiguous (the API also answers 401 for a
 * wrong current password), so on any 401 the session is read again: if the person is no longer
 * signed in, the guard takes them to sign in and nothing is shown; otherwise the error stands and
 * the page shows its own message.
 */
export function useAccountAction<T>(fn: () => Promise<T>): Submit<T> {
  const { confirmSignedIn } = useSession()
  return useSubmit(async () => {
    try {
      return await fn()
    } catch (error) {
      if (error instanceof ApiError && error.problem.status === 401) {
        const stillSignedIn = await confirmSignedIn().catch(() => true)
        if (!stillSignedIn) return undefined as T
      }
      throw error
    }
  })
}
