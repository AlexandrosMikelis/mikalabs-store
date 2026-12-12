import { screen, waitFor } from '@testing-library/react'
import { expectNoA11yViolations } from '../../test/a11y.ts'
import { anAccount, sessionWithProviders } from '../../test/handlers.ts'
import { renderApp } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

const location = () => screen.getByTestId('location')

async function openSignIn(providers: string[], path = '/sign-in') {
  server.use(sessionWithProviders(null, providers))
  const view = await renderApp(path)
  await screen.findByRole('heading', { level: 1, name: 'Sign in.' })
  return view
}

test('signIn_noProviders_drawsNoButtonsAndNoDivider', async () => {
  await openSignIn([])
  expect(screen.queryByRole('link', { name: /continue with/i })).not.toBeInTheDocument()
  expect(screen.queryByText('or')).not.toBeInTheDocument()
})

test('signIn_providersOn_linkToTheServersStartAddress', async () => {
  await openSignIn(['google', 'github'])
  expect(screen.getByRole('link', { name: 'Continue with Google' })).toHaveAttribute('href', 'http://api.test/oauth2/authorization/google')
  expect(screen.getByRole('link', { name: 'Continue with GitHub' })).toHaveAttribute('href', 'http://api.test/oauth2/authorization/github')
  expect(screen.getByText('or')).toBeInTheDocument()
})

test('signIn_onlyOneProviderOn_drawsOnlyThatOne', async () => {
  await openSignIn(['github'])
  expect(screen.getByRole('link', { name: 'Continue with GitHub' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Continue with Google' })).not.toBeInTheDocument()
})

test('signIn_unknownProviderName_isIgnored', async () => {
  await openSignIn(['evil/../x', 'facebook'])
  expect(screen.queryByRole('link', { name: /continue with/i })).not.toBeInTheDocument()
  expect(screen.queryByText('or')).not.toBeInTheDocument()
})

test('signUp_providersOn_showsTheSameButtons', async () => {
  server.use(sessionWithProviders(null, ['google', 'github']))
  await renderApp('/sign-up')
  await screen.findByRole('heading', { level: 1, name: 'Create an account.' })
  expect(screen.getByRole('link', { name: 'Continue with Google' })).toHaveAttribute('href', 'http://api.test/oauth2/authorization/google')
  expect(screen.getByRole('link', { name: 'Continue with GitHub' })).toHaveAttribute('href', 'http://api.test/oauth2/authorization/github')
})

test('signIn_withProviders_passesAxe', async () => {
  const { container } = await openSignIn(['google', 'github'])
  await expectNoA11yViolations(container)
})

test.each([
  ['provider_email_unverified', /no verified email address/i],
  ['account_disabled', /can’t be signed in to/i],
  ['provider_denied', /cancelled/i],
  ['provider_failed', /couldn’t sign you in that way/i],
])('signIn_error_%s_showsItsMessage_andLeavesTheAddressClean', async (code, message) => {
  await openSignIn(['google'], `/sign-in?error=${code}&next=%2Faccount%2Fhandle`)
  expect(await screen.findByRole('alert')).toHaveTextContent(message)
  await waitFor(() => expect(location()).toHaveTextContent(/^\/sign-in\?next=%2Faccount%2Fhandle$/))
  // The message stays after the address is cleaned.
  expect(screen.getByRole('alert')).toHaveTextContent(message)
})

test('signIn_unknownErrorCode_showsNothing_andIsRemoved', async () => {
  await openSignIn(['google'], '/sign-in?error=%3Cb%3Ehello')
  await waitFor(() => expect(location()).toHaveTextContent(/^\/sign-in$/))
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(screen.queryByText(/hello/)).not.toBeInTheDocument()
})

test('authCallback_signedInWithHandle_goesToProfile', async () => {
  await renderApp('/auth/callback', { account: anAccount() })
  await waitFor(() => expect(location()).toHaveTextContent(/^\/account\/profile$/))
})

test('authCallback_signedInWithoutHandle_goesToTheWelcomeStep', async () => {
  const account = anAccount({ hasPassword: false, providers: ['google'] })
  account.profile = { ...account.profile, handle: null }
  await renderApp('/auth/callback', { account })
  await waitFor(() => expect(location()).toHaveTextContent(/^\/account\/handle$/))
  expect(screen.getByTestId('location-state')).toHaveTextContent('{"welcome":true}')
})

test('authCallback_notSignedIn_goesToSignInWithTheGeneralFailure', async () => {
  await renderApp('/auth/callback', { account: null })
  expect(await screen.findByRole('alert')).toHaveTextContent(/couldn’t sign you in that way/i)
  await waitFor(() => expect(location()).toHaveTextContent(/^\/sign-in$/))
})
