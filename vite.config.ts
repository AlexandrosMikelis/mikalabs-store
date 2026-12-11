import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/**
 * The host (GitHub Pages) cannot send response headers, so the built page carries its own
 * content security policy. It is added at build time only: the dev server needs inline scripts.
 */
function contentSecurityPolicy(apiBaseUrl: string): Plugin {
  const policy = [
    "default-src 'self'",
    `connect-src 'self' ${apiBaseUrl}`,
    "img-src 'self' data:",
    "style-src 'self'",
    "script-src 'self'",
    "font-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ')
  return {
    name: 'store-content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
    ],
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [react(), contentSecurityPolicy(env.VITE_API_BASE_URL ?? '')],
    server: { port: 5174, strictPort: true },
    preview: { port: 5174, strictPort: true },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['src/test/setup.ts'],
      css: false,
      env: { VITE_API_BASE_URL: 'http://api.test' },
    },
  }
})
