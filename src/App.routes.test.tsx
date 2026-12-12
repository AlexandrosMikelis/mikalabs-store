import { screen, waitFor } from '@testing-library/react'
import { anAccount } from './test/handlers.ts'
import { renderApp } from './test/render.tsx'

test('routes_unknownPath_showsNotFound', async () => {
  await renderApp('/nope', { account: null })
  expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Page not found.')
  expect(screen.getByRole('main')).toContainElement(screen.getByRole('link', { name: /back to the store/i }))
})

test('routes_account_redirectsToProfile', async () => {
  await renderApp('/account', { account: anAccount() })
  await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/account/profile'))
})

test('routes_setDocumentTitle', async () => {
  await renderApp('/nope', { account: null })
  await waitFor(() => expect(document.title).toBe('Page not found · MIKA Labs Store'))
})

test('routes_home_titleIsTheStoreName', async () => {
  await renderApp('/', { account: null })
  await waitFor(() => expect(document.title).toBe('MIKA Labs Store'))
})
