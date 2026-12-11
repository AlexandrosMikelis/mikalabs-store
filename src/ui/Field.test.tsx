import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expectNoA11yViolations } from '../test/a11y.ts'
import { TextArea, TextField } from './Field.tsx'

test('textField_labelIsBound_andTypingCallsOnChange', async () => {
  function Harness() {
    const [value, setValue] = useState('')
    return <TextField label="Email" name="email" value={value} onChange={setValue} />
  }
  render(<Harness />)
  await userEvent.type(screen.getByLabelText('Email'), 'a@b.test')
  expect(screen.getByLabelText('Email')).toHaveValue('a@b.test')
})

test('textField_error_isLinkedAndInvalid', () => {
  render(<TextField label="Email" name="email" value="" onChange={() => {}} error="Enter your email." hint="We send a link." />)
  const input = screen.getByLabelText('Email')
  expect(input).toHaveAttribute('aria-invalid', 'true')
  expect(input).toHaveAccessibleDescription('We send a link. Enter your email.')
})

test('textField_withoutError_isNotInvalid', () => {
  render(<TextField label="Email" name="email" value="" onChange={() => {}} />)
  expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid')
})

test('textField_passesAxe', async () => {
  const { container } = render(
    <form aria-label="Example">
      <TextField label="Email" name="email" type="email" value="" onChange={() => {}} error="Enter your email." />
      <TextArea label="Bio" name="bio" value="" onChange={() => {}} maxLength={500} />
    </form>,
  )
  await expectNoA11yViolations(container)
})

test('textArea_showsRemainingCount', () => {
  render(<TextArea label="Bio" name="bio" value="hello" onChange={() => {}} maxLength={500} />)
  expect(screen.getByText('5 / 500')).toBeInTheDocument()
})
