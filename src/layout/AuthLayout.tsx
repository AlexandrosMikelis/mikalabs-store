import type { ReactNode } from 'react'
import { Logo } from './Logo.tsx'

/**
 * The split screen used by sign in, sign up and the password pages: a navy panel with the logo and
 * one line about the store, and the form beside it. On a narrow screen the panel is a strip on top.
 */
export function AuthLayout({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth-panel">
        <Logo onNavy />
        <div className="auth-panel-text">
          <p className="auth-panel-line">AI agents you can put to work.</p>
          <p>One account to use the MIKA Labs store.</p>
        </div>
        <p className="auth-panel-foot">MIKA Laboratories</p>
      </aside>
      <main id="main" className="auth-main">
        <div className="auth-form">
          <h1>{title}</h1>
          {lead ? <p className="auth-lead">{lead}</p> : null}
          {children}
        </div>
      </main>
    </div>
  )
}
