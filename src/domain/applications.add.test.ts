import { describe, expect, it } from 'vitest'

import { addApplication, type Application } from './applications'

/**
 * TST-001 — An accepted draft produces an application with status Pending
 *
 * Validates: REQ-001 (AC1, AC6)
 * Scenario: Both fields valid → one application added, at the end, with `status: 'pending'`
 * Given: an empty list; draft `{ company: "Acme", role: "Trainer" }`
 * When: `addApplication([], draft, "id-1")`
 * Then: `ok: true`; `list.length === 1`; `list[0]` matches
 *       `{ id: "id-1", company: "Acme", role: "Trainer", status: "pending" }`
 * Edge cases: input list is not mutated; adding to a non-empty list appends rather than replaces
 * Level: unit
 */
describe('TST-001 addApplication accepts a valid draft (REQ-001 AC1, AC6)', () => {
  it('TST-001 appends one application at the end with status pending', () => {
    const result = addApplication([], { company: 'Acme', role: 'Trainer' }, 'id-1')

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected the draft to be accepted')

    expect(result.list).toHaveLength(1)
    expect(result.list[0]).toEqual({
      id: 'id-1',
      company: 'Acme',
      role: 'Trainer',
      status: 'pending',
    })
  })

  it('TST-001 does not mutate the input list', () => {
    const list: Application[] = [
      { id: 'id-a', company: 'Globex', role: 'Analyst', status: 'applied' },
      { id: 'id-b', company: 'Initech', role: 'Designer', status: 'pending' },
    ]
    const snapshot = structuredClone(list)

    const result = addApplication(list, { company: 'Acme', role: 'Trainer' }, 'id-1')

    expect(result.ok).toBe(true)
    expect(list).toEqual(snapshot)
    expect(list).toHaveLength(2)
    if (!result.ok) throw new Error('expected the draft to be accepted')
    expect(result.list).not.toBe(list)
  })

  it('TST-001 appends to a non-empty list rather than replacing it', () => {
    const list: Application[] = [
      { id: 'id-a', company: 'Globex', role: 'Analyst', status: 'applied' },
      { id: 'id-b', company: 'Initech', role: 'Designer', status: 'pending' },
    ]

    const result = addApplication(list, { company: 'Acme', role: 'Trainer' }, 'id-c')

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected the draft to be accepted')
    expect(result.list).toHaveLength(3)
    expect(result.list.slice(0, 2)).toEqual(list)
    expect(result.list[2]).toEqual({
      id: 'id-c',
      company: 'Acme',
      role: 'Trainer',
      status: 'pending',
    })
  })
})

/**
 * TST-002 — An empty company is refused and the list is unchanged
 *
 * Validates: REQ-001 (AC2)
 * Scenario: company `""`, role `"Trainer"`
 * Given: a list holding 2 applications
 * When: `addApplication(list, { company: "", role: "Trainer" }, "id-x")`
 * Then: `ok: false`; `errors.company` is a non-empty message; the list is unchanged
 * Edge cases: `errors.role` absent (only the offending field is reported)
 * Level: unit
 */
describe('TST-002 addApplication refuses an empty company (REQ-001 AC2)', () => {
  const list: Application[] = [
    { id: 'id-a', company: 'Globex', role: 'Analyst', status: 'applied' },
    { id: 'id-b', company: 'Initech', role: 'Designer', status: 'pending' },
  ]

  it('TST-002 refuses and leaves the list unchanged', () => {
    const snapshot = structuredClone(list)

    const result = addApplication(list, { company: '', role: 'Trainer' }, 'id-x')

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected the draft to be refused')
    expect(result.errors.company).toBeTruthy()
    expect(result.errors.company?.length).toBeGreaterThan(0)
    expect('list' in result).toBe(false)
    expect(list).toEqual(snapshot)
  })

  it('TST-002 reports only the offending field', () => {
    const result = addApplication(list, { company: '', role: 'Trainer' }, 'id-x')

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected the draft to be refused')
    expect(result.errors.role).toBeUndefined()
  })
})

/**
 * TST-003 — An empty role is refused and the list is unchanged
 *
 * Validates: REQ-001 (AC3)
 * Scenario: company `"Acme"`, role `""`
 * Given: a list holding 2 applications
 * When: `addApplication(list, { company: "Acme", role: "" }, "id-x")`
 * Then: `ok: false`; `errors.role` is a non-empty message; the list is unchanged
 * Edge cases: both fields empty → both errors reported in one result
 * Level: unit
 */
describe('TST-003 addApplication refuses an empty role (REQ-001 AC3)', () => {
  const list: Application[] = [
    { id: 'id-a', company: 'Globex', role: 'Analyst', status: 'applied' },
    { id: 'id-b', company: 'Initech', role: 'Designer', status: 'pending' },
  ]

  it('TST-003 refuses and leaves the list unchanged', () => {
    const snapshot = structuredClone(list)

    const result = addApplication(list, { company: 'Acme', role: '' }, 'id-x')

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected the draft to be refused')
    expect(result.errors.role).toBeTruthy()
    expect(result.errors.role?.length).toBeGreaterThan(0)
    expect(list).toEqual(snapshot)
  })

  it('TST-003 reports both errors in one result when both fields are empty', () => {
    const result = addApplication(list, { company: '', role: '' }, 'id-x')

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected the draft to be refused')
    expect(result.errors.company).toBeTruthy()
    expect(result.errors.role).toBeTruthy()
  })

  // RVW-035: AC4 (trimming) and AC5 (the 80 bound) were only ever exercised through
  // `validateDraft`; these pass the same cases through the append path the form calls.
  it('TST-003 refuses a whitespace-only role through addApplication (RVW-046)', () => {
    const snapshot = structuredClone(list)

    const result = addApplication(list, { company: 'Acme', role: '   ' }, 'id-x')

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected the draft to be refused')
    expect(result.errors).toEqual({ role: 'Role is required' })
    expect('list' in result).toBe(false)
    expect(list).toEqual(snapshot)
  })

  it('TST-003 refuses an 81-character role through addApplication, list unchanged (RVW-046)', () => {
    const snapshot = structuredClone(list)

    const result = addApplication(list, { company: 'Acme', role: 'a'.repeat(81) }, 'id-x')

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected the draft to be refused')
    expect(result.errors).toEqual({ role: 'Role must be 80 characters or fewer' })
    expect('list' in result).toBe(false)
    expect(list).toEqual(snapshot)
  })

  it('TST-003 accepts an exactly 80-character role through addApplication (RVW-046)', () => {
    const result = addApplication(list, { company: 'Acme', role: 'a'.repeat(80) }, 'id-x')

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected the draft to be accepted')
    expect(result.list).toHaveLength(3)
    expect(result.list[2].role).toBe('a'.repeat(80))
  })
})
