import { useState, type FormEvent } from 'react'
import { updateProfile } from '../../api/account.ts'
import type { Account, ProfileLink, ProfileUpdate } from '../../api/types.ts'
import { useSession } from '../../session/SessionProvider.tsx'
import { Button } from '../../ui/Button.tsx'
import { TextArea, TextField } from '../../ui/Field.tsx'
import { fieldErrorsFrom, messageFor } from '../../ui/messages.ts'
import { Notice } from '../../ui/Notice.tsx'
import { useAccountAction } from './useAccountAction.ts'

const MAX_LINKS = 3
const HTTPS = /^https:\/\/\S+$/
const MUST_BE_HTTPS = 'The address must start with https://'

/** The server stores the bio as one paragraph: line breaks and tabs become single spaces. */
function onePara(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

/** What the form would send: trimmed, empty text as null, empty link rows dropped. */
function toUpdate(displayName: string, bio: string, website: string, links: ProfileLink[]): ProfileUpdate {
  return {
    displayName: displayName.trim(),
    bio: onePara(bio) === '' ? null : onePara(bio),
    website: website.trim() === '' ? null : website.trim(),
    links: links
      .map((link) => ({ label: link.label.trim(), url: link.url.trim() }))
      .filter((link) => link.label !== '' || link.url !== ''),
  }
}

function sameAsSaved(update: ProfileUpdate, account: Account): boolean {
  const saved = account.profile
  return JSON.stringify(update) === JSON.stringify({ displayName: saved.displayName, bio: saved.bio, website: saved.website, links: saved.links })
}

function check(update: ProfileUpdate): Record<string, string> {
  const errors: Record<string, string> = {}
  if (update.displayName === '') errors.displayName = 'Enter a display name.'
  if (update.website !== null && !HTTPS.test(update.website)) errors.website = MUST_BE_HTTPS
  update.links.forEach((link, index) => {
    if (link.label === '' || link.url === '') errors[`links[${index}].url`] = 'Give both a label and an address, or clear both.'
    else if (!HTTPS.test(link.url)) errors[`links[${index}].url`] = MUST_BE_HTTPS
  })
  return errors
}

export function Profile() {
  const { account, setAccount } = useSession()
  if (account === null) return null
  return <ProfileForm account={account} onSaved={setAccount} />
}

function ProfileForm({ account, onSaved }: { account: Account; onSaved(account: Account): void }) {
  const [displayName, setDisplayName] = useState(account.profile.displayName)
  const [bio, setBio] = useState(account.profile.bio ?? '')
  const [website, setWebsite] = useState(account.profile.website ?? '')
  const [links, setLinks] = useState<ProfileLink[]>(account.profile.links)
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState(false)

  const update = toUpdate(displayName, bio, website, links)
  const unchanged = sameAsSaved(update, account)

  const action = useAccountAction(async () => {
    const profile = await updateProfile(update)
    onSaved({ ...account, profile })
    // Show what was saved: rows dropped as empty disappear, text is trimmed.
    setDisplayName(profile.displayName)
    setBio(profile.bio ?? '')
    setWebsite(profile.website ?? '')
    setLinks(profile.links)
    setSaved(true)
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSaved(false)
    const errors = check(update)
    setLocalErrors(errors)
    if (Object.keys(errors).length === 0) void action.submit()
  }

  function setLink(index: number, change: Partial<ProfileLink>) {
    setLinks((current) => current.map((link, i) => (i === index ? { ...link, ...change } : link)))
  }

  const serverErrors = fieldErrorsFrom(action.error)
  const errors = { ...serverErrors, ...localErrors }
  const showNotice = action.error !== null && Object.keys(serverErrors).length === 0

  return (
    <>
      <h1>Profile.</h1>
      <p className="account-lead">Shown on your public page once the store opens.</p>
      {saved && action.error === null ? <Notice tone="success">Saved.</Notice> : null}
      {showNotice ? <Notice tone="error">{messageFor(action.error)}</Notice> : null}
      <form onSubmit={onSubmit} noValidate>
        <TextField label="Display name" name="displayName" autoComplete="name" maxLength={60} required value={displayName} onChange={setDisplayName} error={errors.displayName} />
        <TextArea label="Bio" name="bio" maxLength={500} hint="One paragraph. Line breaks are saved as spaces." value={bio} onChange={setBio} error={errors.bio} />
        <TextField label="Website" name="website" type="url" inputMode="url" autoCapitalize="none" spellCheck={false} maxLength={300} hint="Optional. Must start with https://" value={website} onChange={setWebsite} error={errors.website} />

        <fieldset className="links">
          <legend>Links</legend>
          <p className="field-hint">Up to {MAX_LINKS}. Each needs a label and an https address.</p>
          {links.map((link, index) => (
            <div className="link-row" key={index}>
              <TextField label={`Link ${index + 1} label`} name={`links[${index}].label`} maxLength={40} value={link.label} onChange={(label) => setLink(index, { label })} error={errors[`links[${index}].label`]} />
              <TextField label={`Link ${index + 1} address`} name={`links[${index}].url`} type="url" inputMode="url" autoCapitalize="none" spellCheck={false} maxLength={300} value={link.url} onChange={(url) => setLink(index, { url })} error={errors[`links[${index}].url`]} />
              <Button variant="link" aria-label={`Remove link ${index + 1}`} onClick={() => setLinks((current) => current.filter((_, i) => i !== index))}>
                Remove
              </Button>
            </div>
          ))}
          {links.length < MAX_LINKS ? (
            <Button variant="outline" className="btn-small" onClick={() => setLinks((current) => [...current, { label: '', url: '' }])}>
              Add a link
            </Button>
          ) : null}
        </fieldset>

        <Button type="submit" busy={action.busy} disabled={unchanged}>
          Save profile
        </Button>
      </form>
    </>
  )
}
