import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom keeps one document per test file; unmount rendered trees after each test so
// the component tests (TST-009, TST-010) never see a previous render.
afterEach(() => {
  cleanup()

  // Sprint 2 (TASK-005): `App` now reads and writes the real `localStorage`, which jsdom
  // also keeps per test file. A case that seeds or writes the store would otherwise leak
  // into the next case — the sprint-1 tests render `<App />` and expect an empty store.
  // Every key is removed individually: `clear()` is deliberately not used anywhere in this
  // project (REQ-005 AC10 forbids it on the shared Pages origin).
  const { length } = window.localStorage
  const keys = Array.from({ length }, (_, index) => window.localStorage.key(index))
  for (const key of keys) {
    if (key !== null) window.localStorage.removeItem(key)
  }
})
