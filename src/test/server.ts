import { setupServer } from 'msw/node'

/** One MSW server for the whole test run. Tests add handlers with `server.use(...)`. */
export const server = setupServer()
