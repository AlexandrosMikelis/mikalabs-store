import type { ReactNode } from 'react'

export type NoticeTone = 'info' | 'success' | 'error'

const ROLE: Record<NoticeTone, 'alert' | 'status' | undefined> = { error: 'alert', success: 'status', info: undefined }

/** A message box. Errors interrupt a screen reader; successes are announced politely. */
export function Notice({ tone, title, children }: { tone: NoticeTone; title?: string; children: ReactNode }) {
  return (
    <div className={`notice notice-${tone}`} role={ROLE[tone]}>
      {title ? <p className="notice-title">{title}</p> : null}
      <div>{children}</div>
    </div>
  )
}
