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
 * Scenario: property-style check across generated, deliberately uneven distributions
 * Given: lists whose statuses are drawn from a seeded generator (plus a fixed uneven case)
 * When: counts are computed
 * Then: for each of the four statuses `counts[status] === list.filter(a => a.status === status).length`,
 *       and `total === list.length` for a well-formed list
 * Edge cases: a status value outside the four (defensive): excluded from both the four counts
 *             and `total` — protects the storage-read boundary (DEC-008)
 * Level: unit
 */
describe('TST-007 counts can never disagree with the rows', () => {
  /** Deterministic PRNG (mulberry32) so a failing generated list is reproducible, no dependency. */
  function seededRandom(seed: number): () => number {
    let state = seed >>> 0
    return () => {
      state = (state + 0x6d2b79f5) >>> 0
      let value = state
      value = Math.imul(value ^ (value >>> 15), value | 1)
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
      return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296
    }
  }

  /** A list of `size` entries whose statuses are drawn from the seed — arbitrary distribution. */
  function generatedList(size: number, seed: number): Application[] {
    const random = seededRandom(seed)
    return Array.from({ length: size }, (_, index) => ({
      id: `id-${seed}-${index}`,
      company: `Company ${index}`,
      role: `Role ${index}`,
      status: STATUS_ORDER[Math.floor(random() * STATUS_ORDER.length)],
    }))
  }

  /** The property: every status count equals the rows carrying it, and total equals the length. */
  function expectCountsToAgree(list: Application[]): void {
    const counts = countByStatus(list)

    for (const status of STATUS_ORDER) {
      expect(counts[status], `count for "${status}"`).toBe(
        list.filter((application) => application.status === status).length,
      )
    }
    expect(counts.total).toBe(list.length)
    expect(counts.pending + counts.applied + counts.interview + counts.offer).toBe(counts.total)
  }

  it('TST-007 counts a deliberately uneven distribution per status rather than a forced balance', () => {
    // 49 rows, almost all pending: the loop this replaces could only ever produce 2/2/2.
    const list: Application[] = [
      ...Array.from({ length: 47 }, (_, index) => ({
        id: `pending-${index}`,
        company: `Acme ${index}`,
        role: 'Trainer',
        status: 'pending' as const,
      })),
      { id: 'applied-1', company: 'Globex', role: 'Analyst', status: 'applied' as const },
      { id: 'interview-1', company: 'Initech', role: 'Designer', status: 'interview' as const },
    ]

    const counts = countByStatus(list)

    expect(counts).toEqual({ pending: 47, applied: 1, interview: 1, offer: 0, total: 49 })
    expectCountsToAgree(list)
  })

  it('TST-007 agrees with the rows on 20 generated lists of varying size', () => {
    const sizes = Array.from({ length: 20 }, (_, seed) => (seed * 13) % 61)

    for (const [seed, size] of sizes.entries()) {
      expectCountsToAgree(generatedList(size, seed + 1))
    }
  })

  it('TST-007 agrees with the rows on a 500-entry generated list', () => {
    const list = generatedList(500, 42)

    expectCountsToAgree(list)

    const sum = countByStatus(list)
    expect(sum.total).toBe(500)
  })

  it('TST-007 excludes a status outside the four from both the counts and the total', () => {
    // A value the type system forbids but browser storage could carry (DEC-008): the
    // defensive case protects the sprint-2 read boundary, where such an entry is dropped.
    // `total` counts only entries a chip accounts for (RVW-091), so it is 2 here, not 3.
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
    // The invariant holds without exception: the four counts sum to `total`.
    expect(counts.pending + counts.applied + counts.interview + counts.offer).toBe(counts.total)
    // The unknown entry is counted by no chip, so it is excluded from the total as well.
    expect(counts.total).toBe(2)
  })
})
