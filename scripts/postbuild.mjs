// Static hosts answer only for files that exist. This writes a copy of the app's page at every
// address the store has, so email links, bookmarks and refreshes open with a normal answer, and a
// 404.html so any other address still loads the app (which then shows "Page not found").
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Must match STATIC_ROUTES in src/routes.ts; scripts/postbuild.test.mjs checks that it does. */
export const ROUTES = [
  '/sign-up',
  '/check-email',
  '/verify-email',
  '/sign-in',
  '/auth/callback',
  '/forgot-password',
  '/reset-password',
  '/account',
  '/account/profile',
  '/account/handle',
  '/account/password',
  '/account/delete',
]

export function writeStaticRoutes(distDir, routes) {
  const root = resolve(distDir)
  const source = join(root, 'index.html')
  for (const route of routes) {
    const target = resolve(root, `.${route}`, 'index.html')
    if (!target.startsWith(root + sep)) throw new Error(`Route leaves the build folder: ${route}`)
    mkdirSync(dirname(target), { recursive: true })
    copyFileSync(source, target)
  }
  copyFileSync(source, join(root, '404.html'))
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  writeStaticRoutes('dist', ROUTES)
  console.log(`postbuild: wrote ${ROUTES.length} route pages and 404.html`)
}
