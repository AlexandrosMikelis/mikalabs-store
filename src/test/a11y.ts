import axe from 'axe-core'

/** Runs axe on the rendered markup. Colour contrast is skipped: jsdom cannot compute it. */
export async function expectNoA11yViolations(container: Element): Promise<void> {
  const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
}
