import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Application } from './domain/applications'
import { save } from './storage'
import { blockStorage, failSetItem } from './test/storage-fixtures'

/**
 * TASK-005 acceptance tests — the write path (REQ-005 AC9, DES-007, DEC-011).
 *
 * A failed write is returned, never thrown into a React event handler: with DEC-005's
 * append-only growth, an unreported quota failure is silent data loss.
 */

const LIST: readonly Application[] = [
  { id: 'a', company: 'Acme', role: 'Trainer', status: 'pending' },
]

describe('TST-027 a failed save is returned, never thrown', () => {
  const restores: Array<() => void> = []

  afterEach(() => {
    while (restores.length > 0) restores.pop()?.()
  })

  it('TST-027 returns {ok:false, reason:"quota"} when setItem throws QuotaExceededError', () => {
    restores.push(failSetItem(new DOMException('quota', 'QuotaExceededError')))

    expect(() => save(LIST)).not.toThrow()
    expect(save(LIST)).toEqual({ ok: false, reason: 'quota' })
  })

  it('TST-027 returns {ok:false, reason:"unavailable"} for a generic store failure', () => {
    // A SecurityError is the shape a blocked store throws; it is not a quota failure and
    // must not be reported as one (the banner's fixed strings depend on the distinction).
    restores.push(failSetItem(new DOMException('blocked by policy', 'SecurityError')))

    expect(() => save(LIST)).not.toThrow()
    expect(save(LIST)).toEqual({ ok: false, reason: 'unavailable' })
  })

  it('TST-027 degrades when the window.localStorage getter itself throws (RVW-139)', async () => {
    // Mechanism is named by the strategy: install the throwing getter, reset the module
    // registry, then dynamically import — a static ESM import would prove nothing about
    // import time, because the app would already have blanked if the module had touched
    // the store at module scope. The module is obtained inside the try for this reason.
    restores.push(blockStorage(new DOMException('blocked', 'SecurityError')))

    vi.resetModules()
    const fresh = await import('./storage')

    expect(() => fresh.load()).not.toThrow()
    expect(fresh.load()).toEqual([])
    expect(() => fresh.save(LIST)).not.toThrow()
    expect(fresh.save(LIST)).toEqual({ ok: false, reason: 'unavailable' })
  })
})
