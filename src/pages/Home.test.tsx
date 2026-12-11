import { screen, within } from '@testing-library/react'
import { expectNoA11yViolations } from '../test/a11y.ts'
import { anAccount } from '../test/handlers.ts'
import { renderApp } from '../test/render.tsx'

const main = () => within(screen.getByRole('main'))

test('home_signedOut_hasBothButtons', async () => {
  await renderApp('/', { account: null })
  expect(await main().findByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/sign-up')
  expect(main().getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in')
  expect(main().getByRole('heading', { level: 1 })).toHaveTextContent('Opening soon.')
})

test('home_signedIn_hasYourAccount', async () => {
  await renderApp('/', { account: anAccount() })
  expect(await main().findByRole('link', { name: 'Your account' })).toHaveAttribute('href', '/account/profile')
  expect(main().queryByRole('link', { name: 'Create an account' })).not.toBeInTheDocument()
})

test('home_hasNoInventedNumbersOrPrices', async () => {
  await renderApp('/', { account: null })
  await main().findByRole('link', { name: 'Create an account' })
  expect(screen.getByRole('main').textContent).not.toMatch(/[0-9€$]/)
})

test('home_passesAxe', async () => {
  const { container } = await renderApp('/', { account: null })
  await main().findByRole('link', { name: 'Create an account' })
  await expectNoA11yViolations(container)
})
