/** The first letters of the first two words of a name, upper-cased; "?" when there is no name. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  return words
    .slice(0, 2)
    .map((word) => Array.from(word)[0]?.toLocaleUpperCase() ?? '')
    .join('')
}

/** A circle with the person's initials. There are no profile pictures. Decorative: the name is nearby. */
export function Initials({ name, size = 'small' }: { name: string; size?: 'small' | 'large' }) {
  return (
    <span className={`initials initials-${size}`} aria-hidden="true">
      {initialsOf(name)}
    </span>
  )
}
