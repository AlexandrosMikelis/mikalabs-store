import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { setHandle as saveHandle, updateProfile } from '../../api/account.ts'
import { ApiError } from '../../api/http.ts'
import type { Account } from '../../api/types.ts'
import { PATHS } from '../../routes.ts'
import { useSession } from '../../session/SessionProvider.tsx'
import { Button } from '../../ui/Button.tsx'
import { TextField } from '../../ui/Field.tsx'
import { messageFor } from '../../ui/messages.ts'
import { Notice } from '../../ui/Notice.tsx'
import { useAccountAction } from './useAccountAction.ts'
import { HANDLE_MAX, HANDLE_MIN, useHandleAvailability } from './useHandleAvailability.ts'

const RULE = `Use ${HANDLE_MIN} to ${HANDLE_MAX} characters: letters, numbers and single hyphens.`
const TAKEN = 'That handle is taken or reserved.'

function isWelcome(state: unknown): boolean {
  return typeof state === 'object' && state !== null && (state as { welcome?: unknown }).welcome === true
}

export function Handle() {
  const { account, setAccount } = useSession()
  const welcome = isWelcome(useLocation().state)
  if (account === null) return null
  return <HandleForm account={account} onSaved={setAccount} welcome={welcome} />
}

/**
 * Choose or change the handle. On the first visit after verifying (`welcome`) it also shows the
 * display name, because a name typed at sign-up may not be the person's own choice.
 */
function HandleForm({ account, onSaved, welcome }: { account: Account; onSaved(account: Account): void; welcome: boolean }) {
  const current = account.profile.handle
  const [handle, setHandle] = useState(current ?? '')
  const [displayName, setDisplayName] = useState(account.profile.displayName)
  const [nameError, setNameError] = useState<string>()
  const [saved, setSaved] = useState(false)
  const availability = useHandleAvailability(handle, current)
  const navigate = useNavigate()

  const name = displayName.trim()
  const nameChanged = welcome && name !== account.profile.displayName
  const handleChanged = handle !== '' && handle !== current

  const action = useAccountAction(async () => {
    let profile = account.profile
    if (nameChanged) {
      profile = await updateProfile({ displayName: name, bio: profile.bio, website: profile.website, links: profile.links })
      onSaved({ ...account, profile })
    }
    if (handleChanged) {
      profile = await saveHandle(handle)
      onSaved({ ...account, profile })
    }
    if (welcome) navigate(PATHS.profile)
    else setSaved(true)
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSaved(false)
    if (welcome && name === '') {
      setNameError('Enter a display name.')
      return
    }
    setNameError(undefined)
    void action.submit()
  }

  const refusedAsTaken = action.error instanceof ApiError && action.error.problem.code === 'HANDLE_TAKEN'
  const handleError = availability === 'invalid' ? RULE : availability === 'taken' || refusedAsTaken ? TAKEN : undefined
  const blocked = availability === 'invalid' || availability === 'taken'
  const nothingToSave = !handleChanged && !nameChanged
  const showNotice = action.error !== null && !refusedAsTaken

  return (
    <>
      <h1>{welcome ? 'Choose your handle.' : 'Handle.'}</h1>
      <p className="account-lead">
        {welcome ? 'Your account is ready. Pick the name your public page will use. ' : null}
        Your handle is the short name in your public address.
      </p>
      {saved && action.error === null ? <Notice tone="success">Saved.</Notice> : null}
      {showNotice ? <Notice tone="error">{messageFor(action.error)}</Notice> : null}
      <form onSubmit={onSubmit} noValidate>
        {welcome ? (
          <TextField label="Display name" name="displayName" autoComplete="name" maxLength={60} required value={displayName} onChange={setDisplayName} error={nameError} />
        ) : null}
        <TextField
          label="Handle"
          name="handle"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={HANDLE_MAX}
          hint={handleError === undefined ? RULE : undefined}
          value={handle}
          onChange={(value) => {
            setSaved(false)
            action.clear()
            setHandle(value.toLowerCase())
          }}
          error={handleError}
        />
        <p className="handle-preview">
          <span className="mono">store.mikalaboratories.com/u/{handle === '' ? 'your-handle' : handle}</span>
          <span className="handle-status" aria-live="polite">
            {availability === 'checking' ? 'Checking…' : availability === 'available' && !refusedAsTaken ? 'Available.' : ''}
          </span>
        </p>
        <div className="form-actions">
          <Button type="submit" busy={action.busy} disabled={blocked || nothingToSave}>
            {welcome ? 'Save and continue' : 'Save handle'}
          </Button>
          {welcome ? <Link to={PATHS.profile}>Skip for now</Link> : null}
        </div>
      </form>
    </>
  )
}
