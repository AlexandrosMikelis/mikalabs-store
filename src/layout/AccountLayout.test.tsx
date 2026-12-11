import { screen, waitFor, within } from '@testing-library/react'
import { anAccount } from '../test/handlers.ts'
import { renderApp } from '../test/render.tsx'

const menu = () => within(screen.getByRole('navigation', { name: 'Account' }))
const ready = () => screen.findByRole('navigation', { name: 'Account' })

test('accountLayout_marksCurrentItem', async () => {
  await renderApp('/account/profile', { account: anAccount() })
  await ready()
  expect(menu().getByRole('link', { name: 'Profile' })).toHaveAttribute('aria-current', 'page')
  expect(menu().getByRole('link', { name: 'Handle' })).not.toHaveAttribute('aria-current')
  expect(menu().getByRole('link', { name: 'Password' })).toHaveAttribute('href', '/account/password')
  expect(menu().getByRole('link', { name: 'Delete account' })).toHaveAttribute('href', '/account/delete')
})

test('accountLayout_showsWhoIsSignedIn', async () => {
  await renderApp('/account/profile', { account: anAccount() })
  await ready()
  expect(screen.getByRole('main')).toHaveTextContent('name@example.test')
})

test('accountLayout_signedOut_redirectsToSignInWithNext', async () => {
  await renderApp('/account/profile', { account: null })
  await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/sign-in?next=%2Faccount%2Fprofile'))
})

test('accountLayout_hasNoSellerEntries', async () => {
  await renderApp('/account/profile', { account: anAccount() })
  await ready()
  expect(menu().getAllByRole('link').map((link) => link.textContent)).toEqual(['Profile', 'Handle', 'Password', 'Delete account'])
  expect(screen.getByRole('main').textContent).not.toMatch(/agents|payouts/i)
})
