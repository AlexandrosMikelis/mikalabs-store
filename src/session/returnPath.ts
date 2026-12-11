/**
 * Accepts a return address only when it is a path inside the store: it must start with exactly one
 * "/" and contain no backslash or control character. Anything else (another site, a scheme, a
 * protocol-relative address) is refused, so a crafted link cannot send a person elsewhere after
 * they sign in.
 */
export function safeReturnPath(next: string | null): string | null {
  if (next === null || next === '') return null
  if (!next.startsWith('/') || next.startsWith('//')) return null
  if (next.includes('\\')) return null
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(next)) return null
  return next
}
