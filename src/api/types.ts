/** Shapes of the accounts API. The server's DTO records in mikalabs-server are the authority. */

export type ProfileLink = { label: string; url: string }

export type Profile = {
  handle: string | null
  displayName: string
  bio: string | null
  website: string | null
  links: ProfileLink[]
}

export type Account = {
  id: string
  email: string
  hasPassword: boolean
  providers: string[]
  memberSince: string
  profile: Profile
}

export type Session = {
  authenticated: boolean
  account: Account | null
  csrfToken: string
  providers: string[]
}

export type FieldError = { field: string; code: string; message: string }

/** The server's problem document, reduced to what the store reads. */
export type Problem = {
  status: number
  code: string
  detail?: string
  requestId?: string
  errors?: FieldError[]
}

export type ProfileUpdate = {
  displayName: string
  bio: string | null
  website: string | null
  links: ProfileLink[]
}
