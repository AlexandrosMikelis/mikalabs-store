import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { STATIC_ROUTES } from '../src/routes.ts'
import { ROUTES, writeStaticRoutes } from './postbuild.mjs'

test('postbuild_writesIndexForEveryRoute_and404', () => {
  const dist = mkdtempSync(join(tmpdir(), 'store-dist-'))
  try {
    writeFileSync(join(dist, 'index.html'), '<!doctype html><title>store</title>')
    mkdirSync(join(dist, 'assets'))

    writeStaticRoutes(dist, ROUTES)

    for (const file of ['sign-in/index.html', 'verify-email/index.html', 'account/profile/index.html', 'account/index.html', '404.html']) {
      expect(existsSync(join(dist, file)), file).toBe(true)
      expect(readFileSync(join(dist, file), 'utf8')).toBe('<!doctype html><title>store</title>')
    }
  } finally {
    rmSync(dist, { recursive: true, force: true })
  }
})

test('postbuild_routeList_matchesTheAppsRoutes', () => {
  expect([...ROUTES].sort()).toEqual([...STATIC_ROUTES].sort())
})

test('postbuild_refusesARouteThatLeavesTheFolder', () => {
  const dist = mkdtempSync(join(tmpdir(), 'store-dist-'))
  try {
    writeFileSync(join(dist, 'index.html'), 'x')
    expect(() => writeStaticRoutes(dist, ['/../outside'])).toThrow(/route/i)
  } finally {
    rmSync(dist, { recursive: true, force: true })
  }
})
