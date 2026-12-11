import { render, screen } from '@testing-library/react'
import { App } from './App.tsx'

test('renders_theStoreName', () => {
  render(<App />)
  expect(screen.getByText('MIKA LABS')).toBeInTheDocument()
  expect(screen.getByText('Store')).toBeInTheDocument()
})
