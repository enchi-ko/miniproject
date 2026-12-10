import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom keeps one document per test file; unmount rendered trees after each test so
// the component tests (TST-009, TST-010) never see a previous render.
afterEach(() => {
  cleanup()
})
