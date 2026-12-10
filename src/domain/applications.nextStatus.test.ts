import { describe, expect, it } from 'vitest'

import { nextStatus, STATUS_ORDER, type Status } from './applications'

/**
 * TST-019 — `nextStatus` implements exactly the four transitions
 *
 * Validates: REQ-004 (AC2)
 * Component: `domain/applications.ts` — `nextStatus`
 * Given: each of the four statuses
 * When: `nextStatus` is called
 * Then: pending→applied, applied→interview, interview→offer, offer→null, and no other
 *       mapping exists
 * Edge cases: the function is total — no input throws, no input returns an untested value
 * Level: unit
 */
describe('TST-019 nextStatus implements exactly the four transitions', () => {
  it('TST-019 maps each status one step along the DEC-005 chain', () => {
    expect(nextStatus('pending')).toBe('applied')
    expect(nextStatus('applied')).toBe('interview')
    expect(nextStatus('interview')).toBe('offer')
  })

  it('TST-019 returns null at offer, so Offer is terminal', () => {
    // Absence is the contract, not a no-op mapping (DES-006): there is no fifth status.
    expect(nextStatus('offer')).toBeNull()
  })

  it('TST-019 is total over the four statuses and returns no value outside the contract', () => {
    const expected: Record<Status, Status | null> = {
      pending: 'applied',
      applied: 'interview',
      interview: 'offer',
      offer: null,
    }

    // The table is exactly the four statuses the whole app agrees on.
    expect(STATUS_ORDER).toHaveLength(4)

    for (const status of STATUS_ORDER) {
      // Total: no input throws.
      expect(() => nextStatus(status), `nextStatus(${status}) threw`).not.toThrow()

      const next = nextStatus(status)
      // Exactly the mapping declared above — no extra transition exists.
      expect(next, `nextStatus(${status})`).toBe(expected[status])

      // Any non-null value is a status it is legal to render; nothing else escapes.
      if (next !== null) expect(STATUS_ORDER).toContain(next)
    }
  })
})
