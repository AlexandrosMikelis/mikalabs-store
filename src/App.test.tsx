import { render, screen } from '@testing-library/react'
import { App } from './App.tsx'
import { sessionHandler } from './test/handlers.ts'
import { server } from './test/server.ts'

test('renders_theStoreName', async () => {
  server.use(sessionHandler(null))
  render(<App />)
  expect(await screen.findByText('MIKA LABS')).toBeInTheDocument()
  expect(screen.getByText('Store')).toBeInTheDocument()
})
