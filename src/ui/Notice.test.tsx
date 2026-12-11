import { render, screen } from '@testing-library/react'
import { Notice } from './Notice.tsx'

test('notice_error_hasAlertRole', () => {
  render(<Notice tone="error">Something went wrong.</Notice>)
  expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.')
})

test('notice_success_hasStatusRole', () => {
  render(<Notice tone="success">Saved.</Notice>)
  expect(screen.getByRole('status')).toHaveTextContent('Saved.')
})

test('notice_info_hasNoLiveRole_andShowsTitle', () => {
  render(<Notice tone="info" title="Check your email">We sent a link.</Notice>)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(screen.getByText('Check your email')).toBeInTheDocument()
})
