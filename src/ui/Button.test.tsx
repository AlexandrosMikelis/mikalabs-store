import { render, screen } from '@testing-library/react'
import { Button } from './Button.tsx'

test('button_busy_isDisabledAndAriaBusy', () => {
  render(<Button busy>Save profile</Button>)
  const button = screen.getByRole('button', { name: /save profile/i })
  expect(button).toBeDisabled()
  expect(button).toHaveAttribute('aria-busy', 'true')
})

test('button_notBusy_isEnabled_andDefaultsToTypeButton', () => {
  render(<Button>Save profile</Button>)
  const button = screen.getByRole('button', { name: 'Save profile' })
  expect(button).toBeEnabled()
  expect(button).toHaveAttribute('type', 'button')
  expect(button).not.toHaveAttribute('aria-busy')
})

test('button_variant_setsClass', () => {
  render(<Button variant="danger">Delete account</Button>)
  expect(screen.getByRole('button')).toHaveClass('btn', 'btn-danger')
})
