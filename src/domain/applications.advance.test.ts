import { describe, expect, it } from 'vitest'

import { advanceApplication, type Application } from './applications'

/**
 * TST-020 — `advanceApplication` changes at most one entry, the first match
 *
 * Validates: REQ-004 (AC4), DEC-011, RVW-116
 * Component: `advanceApplication`
 * Given: a list with 3 applications, one targeted by id
 * When: `advanceApplication(list, id)` is called
 * Then: exactly one entry changes; the others are deep-equal to before, in the same order
 * Edge cases: unknown id → unchanged copy; entry at `offer` → unchanged (idempotent); a list
 *             containing two entries with the same id → only the first advances (a `map`
 *             implementation that advances both must fail this)
 * Level: unit
 */

/** Append-ordered fixture: the domain stores oldest first; display reverses elsewhere. */
const LIST: Application[] = [
  { id: 'id-a', company: 'Acme', role: 'Trainer', status: 'pending' },
  { id: 'id-b', company: 'Globex', role: 'Analyst', status: 'applied' },
  { id: 'id-c', company: 'Initech', role: 'Designer', status: 'interview' },
]

/** Deep snapshot so mutation of the input is detectable after the call. */
function snapshot(list: readonly Application[]): Application[] {
  return list.map((application) => ({ ...application }))
}

describe('TST-020 advanceApplication changes at most one entry, the first match', () => {
  it('TST-020 advances exactly the targeted entry and leaves the others deep-equal in order', () => {
    const before = snapshot(LIST)

    const result = advanceApplication(LIST, 'id-b')

    // Exactly one entry differs; the two untouched rows keep every field and their position.
    expect(result).toHaveLength(LIST.length)
    expect(result.map((application) => application.id)).toEqual(LIST.map((application) => application.id))
    expect(result[0]).toEqual(LIST[0])
    expect(result[1]).toEqual({ ...LIST[1], status: 'interview' })
    expect(result[2]).toEqual(LIST[2])

    const changed = result.filter(
      (application, index) => JSON.stringify(application) !== JSON.stringify(LIST[index]),
    )
    expect(changed).toHaveLength(1)

    // The input is never mutated (invariant on the domain contract).
    expect(LIST).toEqual(before)
  })

  it('TST-020 returns the list unchanged for an unknown id', () => {
    const before = snapshot(LIST)

    const result = advanceApplication(LIST, 'no-such-id')

    expect(result).toEqual(LIST)
    expect(LIST).toEqual(before)
  })

  it('TST-020 is idempotent at offer — a terminal entry is unchanged', () => {
    const atOffer: Application[] = [
      { id: 'id-o', company: 'Umbrella', role: 'Recruiter', status: 'offer' },
    ]

    expect(advanceApplication(atOffer, 'id-o')).toEqual(atOffer)
  })

  it('TST-020 advances only the FIRST entry when two entries share an id (a map implementation fails)', () => {
    // Rows are keyed by id and the advance selects its target by identifier (DEC-011). A
    // duplicate can only arrive through storage in sprint 2, and `list.map(a => a.id === id
    // ? advance(a) : a)` would advance BOTH — breaching REQ-004 AC4 and handing React
    // duplicate keys. The first occurrence must advance, the later one must not.
    const duplicates: Application[] = [
      { id: 'dup', company: 'Acme', role: 'Trainer', status: 'pending' },
      { id: 'dup', company: 'Globex', role: 'Analyst', status: 'pending' },
      { id: 'id-x', company: 'Initech', role: 'Designer', status: 'applied' },
    ]

    const result = advanceApplication(duplicates, 'dup')

    expect(result[0]).toEqual({ ...duplicates[0], status: 'applied' })
    expect(result[1]).toEqual(duplicates[1])
    expect(result[2]).toEqual(duplicates[2])
  })

  it('TST-020 handles an empty list without throwing', () => {
    expect(advanceApplication([], 'anything')).toEqual([])
  })
})
