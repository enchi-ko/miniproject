import { describe, expect, it } from 'vitest'

import { countByStatus, type Status } from './domain/applications'
import { load } from './storage'
import { seed, seedRaw } from './test/storage-fixtures'

/**
 * TASK-005 acceptance tests — the validated read path (REQ-005 AC2–AC7, DEC-008, DEC-011).
 *
 * Each `it` carries its TST id in the name; the Given/When/Then above it is copied from
 * `docs/sprints/sprint-02/test-strategy.md` so the executed check and the declared scenario
 * cannot drift apart. The payloads are written straight to jsdom's `localStorage` under
 * the contract key, as the Test Data section specifies.
 */

/** A valid stored entry; mirror image of the `Application` contract. */
function valid(index: number, status: Status = 'pending') {
  return {
    id: `ok-${index}`,
    company: `Company ${index}`,
    role: `Role ${index}`,
    status,
  }
}

/**
 * TST-021 — An unreadable payload degrades to the empty state
 *
 * Validates: REQ-005 (AC2)
 * Component: `storage.load()`
 * Given: `localStorage` holding `"not json{"`, and separately `"null"`, `"{}"` and `"\u0000"`
 * When: `load()` runs
 * Then: it returns an empty `applications` list, classifies the payload `unreadable`
 *       (AC12's class, not AC4's partial-invalid one), and throws nothing
 * Level: unit
 */
describe('TST-021 an unreadable payload degrades to the empty state', () => {
  const payloads: ReadonlyArray<readonly [string, string]> = [
    ['invalid JSON', 'not json{'],
    ['the JSON literal null', 'null'],
    ['a JSON object instead of an array', '{}'],
    ['a NUL character', '\u0000'],
  ]

  for (const [label, payload] of payloads) {
    it(`TST-021 returns [] and throws nothing for ${label}`, () => {
      seedRaw(payload)

      expect(() => load()).not.toThrow()
      expect(load().applications).toEqual([])
      expect(load().notice).toBe('unreadable')
    })
  }
})

/**
 * TST-022 — One entry with an unknown status is dropped; the valid ones survive
 *
 * Validates: REQ-005 (AC3), DEC-008
 * Component: `storage.load()`
 * Given: a payload of N valid entries plus one with `status: "hired"` (and separately `"__proto__"`)
 * When: `load()` runs
 * Then: the invalid entry is absent, the N valid are present in order, and `countByStatus`
 *       over the result accounts for exactly N
 * Edge cases (RVW-134): a payload with an **own `__proto__` key** must leave
 *       `Object.prototype` unpolluted and surface the entry with exactly the four contract
 *       fields. The static scan in TST-038 cannot catch spread-into-defaults, so the
 *       behaviour must be asserted here
 * Level: unit
 */
describe('TST-022 one entry with an unknown status is dropped; the valid ones survive', () => {
  it('TST-022 drops a "hired" status but keeps the N valid entries in order', () => {
    seed([valid(0), { ...valid(1), status: 'hired' }, valid(2)])

    const loaded = load().applications

    expect(loaded.map((application) => application.id)).toEqual(['ok-0', 'ok-2'])
    expect(countByStatus(loaded).total).toBe(2)
  })

  it('TST-022 drops a "__proto__" status rather than reading it as a label', () => {
    seed([valid(0), { ...valid(1), status: '__proto__' }, valid(2)])

    const loaded = load().applications

    expect(loaded.map((application) => application.id)).toEqual(['ok-0', 'ok-2'])
    expect(countByStatus(loaded).total).toBe(2)
  })

  it('TST-022 leaves Object.prototype unpolluted and surfaces exactly the four contract fields', () => {
    // JSON.parse defines `__proto__` as an own data property; merging the parsed object
    // into a fresh default (Object.assign / spread) would invoke the setter instead.
    seedRaw(
      '[{"__proto__":{"polluted":true},"id":"a","company":"Acme","role":"Trainer","status":"pending"}]',
    )

    const loaded = load().applications

    expect(({} as { polluted?: unknown }).polluted).toBeUndefined()
    expect(Object.hasOwn(Object.prototype, 'polluted')).toBe(false)
    expect(loaded).toHaveLength(1)
    expect(loaded[0]).toEqual({
      id: 'a',
      company: 'Acme',
      role: 'Trainer',
      status: 'pending',
    })
    expect(Object.keys(loaded[0]).sort()).toEqual(['company', 'id', 'role', 'status'])
  })
})

/**
 * TST-023 — A payload where every entry is invalid yields an empty state
 *
 * Validates: REQ-005 (AC4)
 * Component: `storage.load()`
 * Given: 5 entries each violating a different rule
 * When: `load()` runs
 * Then: `[]`, no exception
 * Level: unit
 */
describe('TST-023 a payload where every entry is invalid yields an empty state', () => {
  it('TST-023 returns [] when five entries each violate a different rule', () => {
    seed([
      'not an object',
      null,
      ['an array entry'],
      { ...valid(0), id: 'bad-status', status: 'hired' },
      { ...valid(0), id: '', company: 'Acme', role: 'Trainer' },
      { id: 'missing-company', role: 'Trainer', status: 'pending' },
    ])

    expect(() => load()).not.toThrow()
    expect(load().applications).toEqual([])
    // AC4: an all-invalid *entry* set is not the unreadable class — the envelope was
    // readable, so no notice is emitted.
    expect(load().notice).toBeNull()
  })
})

/**
 * TST-024 — The field rules are re-applied on read
 *
 * Validates: REQ-005 (AC5), REQ-001 (AC5)
 * Component: `storage.load()` over `validateDraft`'s predicate
 * Given: entries with `company: ""`, `"   "`, and one of 81 UTF-16 code units; plus the
 *        **`role` branch** of the same three cases, plus `company: "  Acme  "` (must
 *        return trimmed as `"Acme"` — no untrimmed value escapes)
 * When: `load()` runs
 * Then: each is dropped; an entry at exactly 80 code units is kept
 * Level: unit
 */
describe('TST-024 the field rules are re-applied on read', () => {
  it('TST-024 drops empty, whitespace-only and over-long fields and keeps the trimmed values', () => {
    seed([
      { ...valid(0), id: 'empty-company', company: '' },
      { ...valid(0), id: 'blank-company', company: '   ' },
      { ...valid(0), id: 'long-company', company: 'a'.repeat(81) },
      { ...valid(0), id: 'empty-role', role: '' },
      { ...valid(0), id: 'blank-role', role: '   ' },
      { ...valid(0), id: 'long-role', role: 'a'.repeat(81) },
      { ...valid(0), id: 'trimmed', company: '  Acme  ', role: '  Trainer  ' },
      { ...valid(0), id: 'boundary', company: 'a'.repeat(80), role: 'b'.repeat(80) },
    ])

    const loaded = load().applications

    expect(loaded.map((application) => application.id)).toEqual(['trimmed', 'boundary'])
    expect(loaded[0]).toMatchObject({ company: 'Acme', role: 'Trainer' })
    // The 80-unit entry survives the same predicate that drops the 81-unit one.
    expect(loaded[1].company).toHaveLength(80)
    expect(loaded[1].role).toHaveLength(80)
  })
})

/**
 * TST-025 — `id` must be a non-empty unique string of ≤ 64 characters
 *
 * Validates: REQ-005 (AC6), DEC-011
 * Component: `storage.load()`
 * Given: payloads with an empty id, a duplicate id, a 65-character id, and an id
 *        containing a control character
 * When: `load()` runs
 * Then: each offending entry is dropped; on a duplicate the **first** is kept and later
 *       ones dropped
 * Level: unit
 */
describe('TST-025 id must be a non-empty unique string of 64 characters or fewer', () => {
  it('TST-025 drops empty, over-long and control-character ids and keeps the first duplicate', () => {
    seed([
      { ...valid(0), id: '', company: 'EmptyId' },
      { ...valid(0), id: 'dup', company: 'FirstKept' },
      { ...valid(0), id: 'dup', company: 'SecondDropped' },
      { ...valid(0), id: 'c'.repeat(65), company: 'OverLong' },
      { ...valid(0), id: 'ctl\u0007', company: 'ControlChar' },
      { ...valid(0), id: 'ok', company: 'Kept' },
    ])

    const loaded = load().applications

    expect(loaded.map((application) => application.id)).toEqual(['dup', 'ok'])
    // Deterministic: the first occurrence wins, not the last.
    expect(loaded[0].company).toBe('FirstKept')
    expect(loaded[1].company).toBe('Kept')
  })
})

/**
 * TST-026 — The cap keeps the first 500 *valid* entries, in both orderings
 *
 * Validates: REQ-005 (AC7), RVW-110
 * Component: `storage.load()`
 * Given: (a) 500 junk entries followed by 10 valid; (b) 10 valid followed by 500 junk;
 *        (c) 501 valid
 * When: `load()` runs
 * Then: (a) 10 survive, (b) 10 survive, (c) exactly 500 survive **and they are the first
 *       500** — assert the first valid `id` is present and the 501st is absent, so a
 *       keep-the-last-500 implementation fails. Capping before validation fails (a)
 *       outright, which is the defect RVW-110 caught
 * Edge cases (deterministic, no wall-clock): 999 junk + 1 valid → 1 rendered; the
 *       raw scan limit (1000) junk + 1 valid → **0 rendered**, which pins both the
 *       bound's value and its position relative to validation
 * Level: unit
 */
describe('TST-026 the cap keeps the first 500 valid entries, in both orderings', () => {
  /** An entry that fails validation on its status and on both required fields. */
  function junk(index: number) {
    return { id: `junk-${index}`, status: 'hired' }
  }

  it('TST-026 (a) keeps the 10 valid entries behind 500 junk entries', () => {
    const junkEntries = Array.from({ length: 500 }, (_, index) => junk(index))
    const validEntries = Array.from({ length: 10 }, (_, index) => valid(index))

    seed([...junkEntries, ...validEntries])

    const loaded = load().applications

    expect(loaded.map((application) => application.id)).toEqual(
      Array.from({ length: 10 }, (_, index) => `ok-${index}`),
    )
  })

  it('TST-026 (b) keeps the 10 valid entries in front of 500 junk entries', () => {
    const validEntries = Array.from({ length: 10 }, (_, index) => valid(index))
    const junkEntries = Array.from({ length: 500 }, (_, index) => junk(index))

    seed([...validEntries, ...junkEntries])

    expect(load().applications.map((application) => application.id)).toEqual(
      Array.from({ length: 10 }, (_, index) => `ok-${index}`),
    )
  })

  it('TST-026 (c) keeps exactly the first 500 of 501 valid entries', () => {
    seed(Array.from({ length: 501 }, (_, index) => valid(index)))

    const loaded = load().applications
    const ids = loaded.map((application) => application.id)

    expect(loaded).toHaveLength(500)
    expect(ids[0]).toBe('ok-0')
    expect(ids).not.toContain('ok-500')
  })

  it('TST-026 keeps 1 valid entry behind 999 junk entries (inside the raw scan bound)', () => {
    const junkEntries = Array.from({ length: 999 }, (_, index) => junk(index))

    seed([...junkEntries, valid(0)])

    expect(load().applications.map((application) => application.id)).toEqual(['ok-0'])
  })

  it('TST-026 renders nothing when 1000 junk entries fill the raw scan bound', () => {
    const junkEntries = Array.from({ length: 1000 }, (_, index) => junk(index))

    seed([...junkEntries, valid(0)])

    // The scan stops at 1000 raw entries, so the valid entry behind them is never seen.
    // This pins both the bound (1000, not 500) and its position before validation:
    // capping the raw list at 500 first would make case (a) above render zero.
    expect(load().applications).toEqual([])
  })
})
