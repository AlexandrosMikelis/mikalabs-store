import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { Account } from '../../api/types.ts'
import { API, anAccount, problem } from '../../test/handlers.ts'
import { renderApp } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

const noHandle: Account = anAccount({ profile: { handle: null, displayName: 'Ada Lovelace', bio: null, website: null, links: [] } })
const handle = () => screen.getByLabelText('Handle')
const save = () => screen.getByRole('button', { name: /save/i })

function availability(available: boolean | 'error') {
  server.use(
    http.get(`${API}/handles/:handle/available`, ({ params }) =>
      available === 'error' ? problem(429, 'RATE_LIMITED') : HttpResponse.json({ handle: params.handle, available }),
    ),
  )
}

function handleSaves() {
  const seen: { body?: unknown } = {}
  server.use(
    http.put(`${API}/me/handle`, async ({ request }) => {
      seen.body = await request.json()
      const body = seen.body as { handle: string }
      return HttpResponse.json({ ...noHandle.profile, handle: body.handle })
    }),
  )
  return seen
}

async function open(account: Account = noHandle, state?: unknown) {
  await renderApp('/account/handle', { account, state })
  await screen.findByRole('heading', { level: 1 })
}

test('handle_typedUppercase_isLowercased', async () => {
  availability(true)
  await open()
  await userEvent.type(handle(), 'Grace-H')
  expect(handle()).toHaveValue('grace-h')
  expect(screen.getByText('store.mikalaboratories.com/u/grace-h')).toBeInTheDocument()
})

test('handle_available_canBeSaved', async () => {
  availability(true)
  const seen = handleSaves()
  await open()
  await userEvent.type(handle(), 'grace')
  expect(await screen.findByText('Available.')).toBeInTheDocument()

  await userEvent.click(save())

  expect(await screen.findByRole('status')).toHaveTextContent('Saved.')
  expect(seen.body).toEqual({ handle: 'grace' })
})

test('handle_invalid_showsRule_andCannotBeSaved', async () => {
  await open()
  await userEvent.type(handle(), 'a--b')
  expect(handle()).toHaveAccessibleDescription(/3 to 30 characters/)
  expect(handle()).toHaveAttribute('aria-invalid', 'true')
  expect(save()).toBeDisabled()
})

test('handle_takenOnCheck_cannotBeSaved', async () => {
  availability(false)
  await open()
  await userEvent.type(handle(), 'grace')
  await waitFor(() => expect(handle()).toHaveAccessibleDescription(/taken or reserved/))
  expect(save()).toBeDisabled()
})

test('availability_error_isUnknown_andSaveStillWorks', async () => {
  availability('error')
  const seen = handleSaves()
  await open()
  await userEvent.type(handle(), 'grace')
  await waitFor(() => expect(save()).toBeEnabled())

  await userEvent.click(save())

  await screen.findByRole('status')
  expect(seen.body).toEqual({ handle: 'grace' })
})

test('handle_taken_showsTakenOrReserved', async () => {
  availability(true)
  server.use(http.put(`${API}/me/handle`, () => problem(409, 'HANDLE_TAKEN')))
  await open()
  await userEvent.type(handle(), 'admin')
  await screen.findByText('Available.')
  await userEvent.click(save())

  await waitFor(() => expect(handle()).toHaveAccessibleDescription(/That handle is taken or reserved\./))
})

test('handle_existing_isPrefilled_andSaveDisabledUntilChanged', async () => {
  await open(anAccount())
  expect(handle()).toHaveValue('ada')
  expect(save()).toBeDisabled()
  expect(screen.queryByLabelText('Display name')).not.toBeInTheDocument()
})

test('handle_welcome_showsNameField_andSkip', async () => {
  await open(noHandle, { welcome: true })
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Choose your handle.')
  expect(screen.getByLabelText('Display name')).toHaveValue('Ada Lovelace')
  expect(screen.getByRole('link', { name: /skip for now/i })).toHaveAttribute('href', '/account/profile')
})

test('handle_welcome_savesChangedName', async () => {
  availability(true)
  const seen = handleSaves()
  let profileBody: unknown
  server.use(
    http.put(`${API}/me/profile`, async ({ request }) => {
      profileBody = await request.json()
      return HttpResponse.json({ ...noHandle.profile, ...(profileBody as object) })
    }),
  )
  await open(noHandle, { welcome: true })
  await userEvent.clear(screen.getByLabelText('Display name'))
  await userEvent.type(screen.getByLabelText('Display name'), 'Grace Hopper')
  await userEvent.type(handle(), 'grace')
  await screen.findByText('Available.')

  await userEvent.click(save())

  await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/account/profile'))
  expect(profileBody).toEqual({ displayName: 'Grace Hopper', bio: null, website: null, links: [] })
  expect(seen.body).toEqual({ handle: 'grace' })
})
