import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { Account, Profile } from '../../api/types.ts'
import { expectNoA11yViolations } from '../../test/a11y.ts'
import { API, aSession, anAccount, problem } from '../../test/handlers.ts'
import { renderApp } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

const save = () => screen.getByRole('button', { name: /save profile/i })
const field = (label: string) => screen.getByLabelText(label)

const full: Account = anAccount({
  profile: {
    handle: 'ada',
    displayName: 'Ada Lovelace',
    bio: 'Builds engines.',
    website: 'https://example.test',
    links: [{ label: 'Notes', url: 'https://example.test/notes' }],
  },
})

/** Records what the page sends to PUT /me/profile and echoes it back as the saved profile. */
function profileSaves(handle: string | null = 'ada') {
  const seen: { body?: unknown } = {}
  server.use(
    http.put(`${API}/me/profile`, async ({ request }) => {
      seen.body = await request.json()
      return HttpResponse.json({ handle, ...(seen.body as object) } as Profile)
    }),
  )
  return seen
}

async function open(account: Account = full) {
  const view = await renderApp('/account/profile', { account })
  await screen.findByRole('heading', { level: 1, name: 'Profile.' })
  return view
}

test('profile_prefillsFromAccount', async () => {
  await open()
  expect(field('Display name')).toHaveValue('Ada Lovelace')
  expect(field('Bio')).toHaveValue('Builds engines.')
  expect(field('Website')).toHaveValue('https://example.test')
  expect(field('Link 1 label')).toHaveValue('Notes')
  expect(field('Link 1 address')).toHaveValue('https://example.test/notes')
  expect(save()).toBeDisabled()
})

test('profile_save_sendsNullForEmptyBioAndWebsite_dropsEmptyLinkRows', async () => {
  const seen = profileSaves()
  await open()
  await userEvent.clear(field('Bio'))
  await userEvent.clear(field('Website'))
  await userEvent.clear(field('Link 1 label'))
  await userEvent.clear(field('Link 1 address'))
  await userEvent.clear(field('Display name'))
  await userEvent.type(field('Display name'), '  Ada L  ')

  await userEvent.click(save())

  expect(await screen.findByRole('status')).toHaveTextContent('Saved.')
  expect(seen.body).toEqual({ displayName: 'Ada L', bio: null, website: null, links: [] })
})

test('profile_httpWebsite_isRefusedBeforeSending', async () => {
  const seen = profileSaves()
  await open()
  await userEvent.clear(field('Website'))
  await userEvent.type(field('Website'), 'http://example.test')
  await userEvent.click(save())

  expect(field('Website')).toHaveAccessibleDescription(/must start with https:\/\//)
  expect(seen.body).toBeUndefined()
})

test('profile_emptyDisplayName_isRefusedBeforeSending', async () => {
  const seen = profileSaves()
  await open()
  await userEvent.clear(field('Display name'))
  await userEvent.click(save())
  expect(field('Display name')).toHaveAccessibleDescription(/enter a display name/i)
  expect(seen.body).toBeUndefined()
})

test('profile_halfFilledLink_isRefusedBeforeSending', async () => {
  const seen = profileSaves()
  await open()
  await userEvent.clear(field('Link 1 address'))
  await userEvent.click(save())
  expect(field('Link 1 address')).toHaveAccessibleDescription(/both a label and an address/i)
  expect(seen.body).toBeUndefined()
})

test('profile_fourthLink_cannotBeAdded', async () => {
  await open()
  const add = () => screen.queryByRole('button', { name: /add a link/i })
  await userEvent.click(add()!)
  await userEvent.click(add()!)
  expect(field('Link 3 label')).toBeInTheDocument()
  expect(add()).not.toBeInTheDocument()
})

test('profile_removeLink_removesThatRow', async () => {
  const seen = profileSaves()
  await open()
  await userEvent.click(screen.getByRole('button', { name: 'Remove link 1' }))
  expect(screen.queryByLabelText('Link 1 label')).not.toBeInTheDocument()
  await userEvent.click(save())
  await screen.findByRole('status')
  expect(seen.body).toMatchObject({ links: [] })
})

test('profile_serverFieldErrors_areShown', async () => {
  server.use(
    http.put(`${API}/me/profile`, () =>
      problem(400, 'VALIDATION_FAILED', { errors: [{ field: 'links[0].url', code: 'Pattern', message: 'must be an https address' }] }),
    ),
  )
  await open()
  await userEvent.type(field('Bio'), ' More.')
  await userEvent.click(save())

  await waitFor(() => expect(field('Link 1 address')).toHaveAccessibleDescription('must be an https address'))
})

test('profile_saved_updatesHeaderInitials', async () => {
  profileSaves()
  await open()
  await userEvent.clear(field('Display name'))
  await userEvent.type(field('Display name'), 'Grace Hopper')
  await userEvent.click(save())

  await screen.findByRole('status')
  expect(within(screen.getByRole('banner')).getByRole('button', { name: /account menu/i })).toHaveTextContent('GH')
  expect(save()).toBeDisabled()
})

test('profile_sessionExpired_goesToSignIn', async () => {
  let expired = false
  server.use(
    http.get(`${API}/session`, () => HttpResponse.json(aSession(expired ? null : full))),
    http.put(`${API}/me/profile`, () => {
      expired = true
      return problem(401, 'UNAUTHENTICATED')
    }),
  )
  await renderApp('/account/profile')
  await screen.findByRole('heading', { level: 1, name: 'Profile.' })
  await userEvent.type(field('Bio'), ' More.')
  await userEvent.click(save())

  await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/sign-in?next=%2Faccount%2Fprofile'))
})

test('profile_passesAxe', async () => {
  const { container } = await open()
  await expectNoA11yViolations(container)
})

test('profile_bioLineBreaks_areSentAsSpaces', async () => {
  const seen = profileSaves()
  await open()
  await userEvent.clear(field('Bio'))
  await userEvent.type(field('Bio'), 'First line.{Enter}{Enter}Second line.')
  await userEvent.click(save())

  await screen.findByRole('status')
  expect(seen.body).toMatchObject({ bio: 'First line. Second line.' })
  expect(field('Bio')).toHaveAccessibleDescription(/one paragraph/i)
})
