import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'

/**
 * Reads the `token` from an email link once, keeps it in memory, and removes it from the address
 * bar so it is not left in history, bookmarks or screenshots. Null when the link carried none.
 */
export function useOneTimeToken(): string | null {
  const [params, setParams] = useSearchParams()
  const [token] = useState(() => params.get('token'))
  const present = params.has('token')

  useEffect(() => {
    if (!present) return
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('token')
        return next
      },
      { replace: true },
    )
  }, [present, setParams])

  return token !== null && token !== '' ? token : null
}
