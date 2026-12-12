/** Every address the store answers. `scripts/postbuild.mjs` keeps a matching list (a test checks it). */
export const PATHS = {
  home: '/',
  signUp: '/sign-up',
  checkEmail: '/check-email',
  verifyEmail: '/verify-email',
  signIn: '/sign-in',
  authCallback: '/auth/callback',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  account: '/account',
  profile: '/account/profile',
  handle: '/account/handle',
  password: '/account/password',
  deleteAccount: '/account/delete',
} as const

/** Addresses that get their own `index.html` in the static build: everything but the home page. */
export const STATIC_ROUTES: string[] = Object.values(PATHS).filter((path) => path !== PATHS.home)
