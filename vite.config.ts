import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// GitHub Pages serves this repository at https://enchi-ko.github.io/miniproject/,
// so every emitted asset URL must be prefixed with the repository subpath (REQ-003 AC2).
export default defineConfig({
  base: '/miniproject/',
  plugins: [react()],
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
