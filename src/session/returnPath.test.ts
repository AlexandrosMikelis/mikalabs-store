import { safeReturnPath } from './returnPath.ts'

test.each([
  ['/account/handle', '/account/handle'],
  ['/account/profile?x=1', '/account/profile?x=1'],
  ['//evil.example', null],
  ['https://evil.example', null],
  ['/\\evil', null],
  ['/account\\..\\evil', null],
  ['javascript:alert(1)', null],
  ['account/profile', null],
  ['/account/\nprofile', null],
  ['', null],
  [null, null],
])('safeReturnPath(%j) is %j', (input, expected) => {
  expect(safeReturnPath(input)).toBe(expected)
})
