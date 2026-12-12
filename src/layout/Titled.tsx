import { useEffect, type ReactNode } from 'react'

const SITE = 'MIKA Labs Store'

/** Sets the browser tab's title for a page. Without a title it is just the store's name. */
export function Titled({ title, children }: { title?: string; children: ReactNode }) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : SITE
  }, [title])
  return children
}
