import { describe, expect, it } from 'vitest'

import { countByStatus, STATUS_ORDER, type Application, type Status } from './applications'

/** The five keys every count result must carry — four statuses plus the total. */
const EXPECTED_KEYS = ['pending', 'applied', 'interview', 'offer', 'total']

/**
 * TST-006 — Counts are derived per status including zeros, plus a total
 *
 * Validates: REQ-002 (AC1, AC2, AC4)
 * Component: `countByStatus`
 * Scenario: mixed-status list and empty list
 * Given: 3 applications — 2 `pending`, 1 `applied`
 * When: `countByStatus(list)`
 * Then: `{ pending: 2, applied: 1, interview: 0, offer: 0, total: 3 }` — all four keys present
 * Edge cases: empty list → all zeros and `total: 0`; a list of 500 entries → `total` equals list length
 * Level: unit
 */
describe('TST-006 countByStatus counts every status including zeros, plus a total', () => {
  it('TST-006 reads { pending: 2, applied: 1, interview: 0, offer: 0, total: 3 } for the mixed list', () => {
    const list: Application[] = [
      { id: 'id-1', company: 'Acme', role: 'Trainer', status: 'pending' },
      { id: 'id-2', company: 'Globex', role: 'Analyst', status: 'applied' },
      { id: 'id-3', company: 'Initech', role: 'Designer', status: 'pending' },
    ]

    expect(countByStatus(list)).toEqual({
      pending: 2,
      applied: 1,
      interview: 0,
      offer: 0,
      total: 3,
    })
  })

  it('TST-006 always carries all four status keys plus total, even when they are zero', () => {
    const counts = countByStatus([])

    expect(Object.keys(counts).sort()).toEqual([...EXPECTED_KEYS].sort())
    expect(counts).toEqual({ pending: 0, applied: 0, interview: 0, offer: 0, total: 0 })
  })

  it('TST-006 counts every status of a 500-entry list and totals its length', () => {
    const list: Application[] = Array.from({ length: 500 }, (_, index) => ({
      id: `id-${index}`,
      company: `Company ${index}`,
      role: `Role ${index}`,
      status: STATUS_ORDER[index % STATUS_ORDER.length],
    }))

    const counts = countByStatus(list)

    expect(counts.total).toBe(500)
    expect(counts.pending + counts.applied + counts.interview + counts.offer).toBe(500)
    expect(counts.pending).toBe(125)
    expect(counts.applied).toBe(125)
    expect(counts.interview).toBe(125)
    expect(counts.offer).toBe(125)
  })

  it('TST-006 derives the counts without mutating the list it reads', () => {
    const list: Application[] = [
      { id: 'id-1', company: 'Acme', role: 'Trainer', status: 'offer' },
      { id: 'id-2', company: 'Globex', role: 'Analyst', status: 'interview' },
    ]
    const snapshot = structuredClone(list)

    countByStatus(list)

    expect(list).toEqual(snapshot)
  })
})

/**
 * TST-007 — Counts can never disagree with the rows
 *
 * Validates: REQ-002 (AC4)
 * Component: `countByStatus` + list data
 * Scenario: property-style check across generated lists
 * Given: any list of 0–100 applications with arbitrary statuses
 * When: counts are computed
 * Then: the sum of the four status counts equals `total`, and `total` equals `list.length`
 * Edge cases: a status value outside the four (defensive): the entry is excluded from counts
 *             rather than inventing a fifth key — protects the storage-read boundary (DEC-008)
 * Level: unit
 */
describe('TST-007 counts can never disagree with the rows', () => {
  // Deterministic generation (test data: statuses cycled by index, offset per size) so
  // any failure is reproducible rather than seed-dependent.
  for (let size = 0; size <= 100; size += 1) {
    it(`TST-007 sums to total and to the list length for a list of ${size} entries`, () => {
      const list: Application[] = Array.from({ length: size }, (_, index) => ({
        id: `id-${size}-${index}`,
        company: `Company ${index}`,
        role: `Role ${index}`,
        status: STATUS_ORDER[(index + size) % STATUS_ORDER.length],
      }))

      const counts = countByStatus(list)
      const sumOfStatuses = counts.pending + counts.applied + counts.interview + counts.offer

      expect(sumOfStatuses).toBe(counts.total)
      expect(counts.total).toBe(list.length)
    })
  }

  it('TST-007 excludes a status outside the four instead of inventing a fifth key', () => {
    // A value the type system forbids but browser storage could carry (DEC-008): the
    // defensive case protects the sprint-2 read boundary, where such an entry is dropped.
    const unknownStatus = 'rejected' as unknown as Status
    const list: Application[] = [
      { id: 'id-1', company: 'Acme', role: 'Trainer', status: 'pending' },
      { id: 'id-2', company: 'Globex', role: 'Analyst', status: unknownStatus },
      { id: 'id-3', company: 'Initech', role: 'Designer', status: 'applied' },
    ]

    const counts = countByStatus(list)

    expect(Object.keys(counts).sort()).toEqual([...EXPECTED_KEYS].sort())
    expect('rejected' in counts).toBe(false)
    expect(counts.pending).toBe(1)
    expect(counts.applied).toBe(1)
    expect(counts.interview).toBe(0)
    expect(counts.offer).toBe(0)
    // `total` is the list length by contract (design.md interface); the unknown entry is
    // outside the four, so it is never a fifth key and never counted in a status.
    expect(counts.total).toBe(3)
  })
})
