import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/**
 * The production CSP (DES-009 / DEC-010).
 *
 * GitHub Pages cannot set response headers, so the policy has to live in a
 * `<meta http-equiv>` — which in turn cannot express `frame-ancestors` or `report-uri`.
 * The set below is narrow on purpose: `default-src`/`script-src` `'self'` only,
 * `object-src`/`base-uri`/`form-action` `'none'`, and `style-src 'self'` **without**
 * `'unsafe-inline'`. React writes `style` props through the CSSOM, and `style-src`
 * governs markup attributes and `<style>` elements, not the CSSOM — so the inline style
 * objects this app uses are not a violation (RVW-114). `'unsafe-inline'` is added only
 * if a real violation appears at runtime, and then DEC-010 is amended rather than the
 * concession being slipped in here.
 */
const CONTENT_SECURITY_POLICY =
  "default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; img-src 'self' data:; style-src 'self'"

/**
 * Injects the CSP into the built `index.html` only (DES-009 / DEC-010).
 *
 * A tag descriptor with `injectTo: 'head-prepend'`, not a string replace: Vite emits its
 * own module `<script>` into `<head>` during the build, so a naive replace can land the
 * policy *after* the governed content and then it enforces nothing — the browser applies
 * a meta policy from the point it is parsed (RVW-112). `head-prepend` puts it first.
 * `apply: 'build'` keeps it out of dev, where Vite's HMR needs inline script and a
 * websocket that this policy would block.
 *
 * TST-037 asserts the result on `dist/index.html`, so a future build change cannot drop
 * the tag or move it behind the script silently.
 */
function contentSecurityPolicy(): Plugin {
  return {
    name: 'jobtrack:csp-meta',
    apply: 'build',
    transformIndexHtml() {
      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
          injectTo: 'head-prepend',
        },
      ]
    },
  }
}

// GitHub Pages serves this repository at https://enchi-ko.github.io/miniproject/,
// so every emitted asset URL must be prefixed with the repository subpath (REQ-003 AC2).
export default defineConfig({
  base: '/miniproject/',
  plugins: [react(), contentSecurityPolicy()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
  test: {
    // No `globals: true`: every spec imports its helpers from 'vitest' explicitly, and
    // tsconfig no longer declares `vitest/globals` — one consistent choice (RVW-028).
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      reportsDirectory: './coverage',
      // Line coverage against the shipped sources (REQ-003 / test strategy).
      // `src/main.tsx` stays included on purpose: it is the unexercised entry point, and
      // excluding it would inflate the number the floor is supposed to defend (RVW-093).
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**'],
      // The 60% floor from config.yaml `testing.coverage.minimum` is enforced here, so a
      // regression fails the run instead of being noticed by a reader (RVW-093).
      thresholds: {
        lines: 60,
        statements: 60,
      },
    },
  },
})
