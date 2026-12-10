import { describe, expect, it } from 'vitest'

import { STATUS_ORDER } from './applications'

// Scaffold sanity check: the domain contract surface TASK-002/TASK-003 build on.
// Behaviour tests (TST-001..TST-008) arrive with those tasks.
describe('domain/applications scaffold', () => {
  it('exposes the four statuses in the DEC-005 chain order', () => {
    expect(STATUS_ORDER).toEqual(['pending', 'applied', 'interview', 'offer'])
  })

  it('keeps STATUS_ORDER immutable at runtime', () => {
    expect(Object.isFrozen(STATUS_ORDER)).toBe(true)
  })
})
