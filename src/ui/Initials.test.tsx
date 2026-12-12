import { render } from '@testing-library/react'
import { Initials, initialsOf } from './Initials.tsx'

test.each([
  ['Ada Lovelace', 'AL'],
  ['ada', 'A'],
  ['  ', '?'],
  ['Ada B. Lovelace', 'AB'],
  ['', '?'],
  ['émile zola', 'ÉZ'],
])('initialsOf(%j) is %j', (name, expected) => {
  expect(initialsOf(name)).toBe(expected)
})

test('initials_isDecorative', () => {
  const { container } = render(<Initials name="Ada Lovelace" />)
  expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
  expect(container).toHaveTextContent('AL')
})
