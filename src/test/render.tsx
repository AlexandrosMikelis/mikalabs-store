import { render, type RenderResult } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation } from 'react-router'
import type { Account } from '../api/types.ts'
import { SessionProvider } from '../session/SessionProvider.tsx'
import { sessionHandler } from './handlers.ts'
import { server } from './server.ts'

/** Shows where the router currently is, so tests can assert on redirects. */
export function LocationProbe() {
  const location = useLocation()
  return (
    <>
      <span data-testid="location">{location.pathname + location.search}</span>
      <span data-testid="location-state">{JSON.stringify(location.state ?? null)}</span>
    </>
  )
}

export type RenderOptions = {
  /** The signed-in account, or null for signed out. Omit to leave the session handler to the test. */
  account?: Account | null
  /** Router state for the first entry. */
  state?: unknown
}

/** Renders `ui` inside a memory router at `path`, with the session provider and a faked session. */
export function renderAt(path: string, ui: ReactNode, options: RenderOptions = {}): RenderResult {
  if (options.account !== undefined) server.use(sessionHandler(options.account))
  return render(
    <MemoryRouter initialEntries={[{ pathname: path.split('?')[0], search: path.includes('?') ? `?${path.split('?')[1]}` : '', state: options.state }]}>
      <SessionProvider>
        {ui}
        <LocationProbe />
      </SessionProvider>
    </MemoryRouter>,
  )
}

/** Renders the whole app (every route) at `path`. */
export async function renderApp(path: string, options: RenderOptions = {}): Promise<RenderResult> {
  const { AppRoutes } = await import('../App.tsx')
  return renderAt(path, <AppRoutes />, options)
}
