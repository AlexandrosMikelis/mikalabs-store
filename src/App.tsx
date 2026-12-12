import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AccountLayout } from './layout/AccountLayout.tsx'
import { SiteLayout } from './layout/SiteLayout.tsx'
import { Titled } from './layout/Titled.tsx'
import { DeleteAccount } from './pages/account/DeleteAccount.tsx'
import { Handle } from './pages/account/Handle.tsx'
import { Password } from './pages/account/Password.tsx'
import { Profile } from './pages/account/Profile.tsx'
import { AuthCallback } from './pages/auth/AuthCallback.tsx'
import { CheckEmail } from './pages/auth/CheckEmail.tsx'
import { ForgotPassword } from './pages/auth/ForgotPassword.tsx'
import { ResetPassword } from './pages/auth/ResetPassword.tsx'
import { SignIn } from './pages/auth/SignIn.tsx'
import { SignUp } from './pages/auth/SignUp.tsx'
import { VerifyEmail } from './pages/auth/VerifyEmail.tsx'
import { Home } from './pages/Home.tsx'
import { NotFound } from './pages/NotFound.tsx'
import { PATHS } from './routes.ts'
import { RequireAnon, RequireAuth } from './session/guards.tsx'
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
        <Route
          element={
            <RequireAuth>
              <AccountLayout />
            </RequireAuth>
          }
        >
          <Route
            path={PATHS.profile}
            element={
              <Titled title="Profile">
                <Profile />
              </Titled>
            }
          />
          <Route
            path={PATHS.handle}
            element={
              <Titled title="Handle">
                <Handle />
              </Titled>
            }
          />
          <Route
            path={PATHS.password}
            element={
              <Titled title="Password">
                <Password />
              </Titled>
            }
          />
          <Route
            path={PATHS.deleteAccount}
            element={
              <Titled title="Delete account">
                <DeleteAccount />
              </Titled>
            }
          />
        </Route>
        <Route path="*" element={notFound} />
      </Route>
      <Route
        path={PATHS.signUp}
        element={
          <RequireAnon>
            <Titled title="Create an account">
              <SignUp />
            </Titled>
          </RequireAnon>
        }
      />
      <Route
        path={PATHS.signIn}
        element={
          <RequireAnon>
            <Titled title="Sign in">
              <SignIn />
            </Titled>
          </RequireAnon>
        }
      />
      <Route
        path={PATHS.authCallback}
        element={
          <Titled title="Signing you in">
            <AuthCallback />
          </Titled>
        }
      />
      <Route
        path={PATHS.forgotPassword}
        element={
          <RequireAnon>
            <Titled title="Forgot your password?">
              <ForgotPassword />
            </Titled>
          </RequireAnon>
        }
      />
      <Route
        path={PATHS.resetPassword}
        element={
          <Titled title="Choose a new password">
            <ResetPassword />
          </Titled>
        }
      />
      <Route
        path={PATHS.verifyEmail}
        element={
          <Titled title="Choose a password">
            <VerifyEmail />
          </Titled>
        }
      />
      <Route
        path={PATHS.checkEmail}
        element={
          <RequireAnon>
            <Titled title="Check your email">
              <CheckEmail />
            </Titled>
          </RequireAnon>
        }
      />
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
