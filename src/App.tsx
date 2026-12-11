import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { SiteLayout } from './layout/SiteLayout.tsx'
import { Titled } from './layout/Titled.tsx'
import { Home } from './pages/Home.tsx'
import { NotFound } from './pages/NotFound.tsx'
import { PATHS } from './routes.ts'
import { RequireAuth } from './session/guards.tsx'
import { SessionProvider } from './session/SessionProvider.tsx'

const notFound = (
  <Titled title="Page not found">
    <NotFound />
  </Titled>
)

/** Every address of the store. Kept apart from the router so tests can mount it in memory. */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route
          path={PATHS.home}
          element={
            <Titled>
              <Home />
            </Titled>
          }
        />
        <Route path={PATHS.account} element={<Navigate to={PATHS.profile} replace />} />
        <Route path={PATHS.profile} element={<RequireAuth>{notFound}</RequireAuth>} />
        <Route path="*" element={notFound} />
      </Route>
    </Routes>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <AppRoutes />
      </SessionProvider>
    </BrowserRouter>
  )
}
