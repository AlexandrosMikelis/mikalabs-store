/**
 * The address typed at sign-up, kept so the next page can offer "send it again". It lives in this
 * module's memory only: not in browser storage and not in history state, both of which would
 * survive a refresh. After a refresh it is gone and the page asks for the address again.
 */
let remembered: string | null = null

export function rememberEmail(email: string | null): void {
  remembered = email
}

export function rememberedEmail(): string | null {
  return remembered
}
