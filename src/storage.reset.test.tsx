import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { App } from './App'
import { applyReset } from './storage'
import { seed, SIBLING_KEY, STORAGE_KEY, storedRaw } from './test/storage-fixtures'

/**
 * TASK-005 acceptance tests — the reset escape hatch (REQ-005 AC10, RVW-118).
 *
 * `applyReset()` is the single home for the reset reader; `App` calls it once before the
 * first `load()`. The parameter is matched exactly, only the app's own key is removed, and
 * `history.replaceState` strips the parameter so the effect is genuinely one-shot.
 */

/** Put the test document on a given query string. */
function visit(search: string): void {
  window.history.replaceState({}, '', `/${search}`)
}

const STORED = [{ id: 'a', company: 'Acme', role: 'Trainer', status: 'pending' }]

describe('TST-028 ?reset removes only this app key, once', () => {
  afterEach(() => {
    visit('')
  })

  it('TST-028 removes the app key, spares the sibling key, strips the parameter and does not re-clear', () => {
    seed(STORED)
    window.localStorage.setItem(SIBLING_KEY, '{"keep":true}')
    visit('?reset')

    applyReset()

    // Only the app's own key: `clear()` on the shared Pages origin would wipe every
    // sibling project's data.
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(window.localStorage.getItem(SIBLING_KEY)).toBe('{"keep":true}')

    // The parameter is stripped, so a reload, bookmark or shared link cannot re-wipe.
    expect(window.location.search).toBe('')

    // A second run must not clear data written after the reset.
    seed([{ id: 'b', company: 'Globex', role: 'Analyst', status: 'pending' }])
    applyReset()
    expect(storedRaw()).not.toBeNull()
  })

  it('TST-028 clears nothing when the URL has no reset parameter', () => {
    seed(STORED)
    window.localStorage.setItem(SIBLING_KEY, '{"keep":true}')
    visit('')

    applyReset()

    expect(storedRaw()).not.toBeNull()
    expect(window.localStorage.getItem(SIBLING_KEY)).toBe('{"keep":true}')
  })

  it('TST-028 App invokes the reset reader before its first load', () => {
    seed(STORED)
    visit('?reset')

    render(<App />)

    // The wiring half of AC10: nobody but App calls applyReset, and it must run before the
    // stored payload is read — otherwise the reset would clear data already on screen.
    expect(window.location.search).toBe('')
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(screen.getByText('No applications to show — add one above.')).toBeTruthy()
  })
})
