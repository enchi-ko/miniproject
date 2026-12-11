import { afterEach, describe, expect, it } from 'vitest'

import {
  CURRENT_VERSION,
  ENTRY_LIMIT,
  load,
  readQuarantine,
  save,
  serialize,
  applyReset,
} from './storage'
import type { Status } from './domain/applications'
import {
  failSetItemFor,
  QUARANTINE_KEY,
  seed,
  seedEnvelope,
  seedRaw,
  storedQuarantine,
  storedRaw,
  STORAGE_KEY,
} from './test/storage-fixtures'

/**
 * TASK-014 acceptance tests — the storage contract v2 (REQ-005 AC11–AC13, REQ-102,
 * DES-010..DES-012, DEC-015).
 *
 * Each `it` carries its TST id in the name; the Given/When/Then above it is copied from
 * `docs/sprints/sprint-03/test-strategy.md`. The key and envelope version are written as
 * literals, not imported from `src/storage.ts`: these tests pin the contract, so they must
 * not echo whatever the implementation happens to export (same convention as
 * `src/test/storage-fixtures.ts`).
 *
 * Run before the implementation: every case below fails, and each failure names the missing
 * behaviour rather than a module-resolution error, which is why the fixtures are literals.
 */

/** A valid entry; mirror image of the `Application` contract. */
function valid(index: number, status: Status = 'pending') {
  return {
    id: `ok-${index}`,
    company: `Company ${index}`,
    role: `Role ${index}`,
    status,
  }
}

/** The parsed stored value, for shape assertions. */
function storedJson(): unknown {
  return JSON.parse(storedRaw() ?? 'null')
}

describe('TST-040 a v1 payload migrates and still loads', () => {
  it('TST-040 reads a bare array as v1, returns every entry, and the next save writes v2', () => {
    // Sprint 2 wrote the bare array; the key name was never bumped (REQ-005 AC11).
    seed([valid(0), valid(1), valid(2, 'applied')])

    const loaded = load()

    expect(loaded.applications.map((application) => application.id)).toEqual([
      'ok-0',
      'ok-1',
      'ok-2',
    ])
    expect(loaded.notice).toBeNull()

    expect(save(loaded.applications)).toEqual({ ok: true })

    // The migration is on write (DES-010): the next save persists the v2 envelope.
    expect(storedJson()).toEqual({
      v: 2,
      applications: loaded.applications,
    })
  })
})

describe('TST-041 a payload newer than the code is unreadable and is not overwritten', () => {
  it('TST-041 classifies v:3 as unreadable and refuses every write, byte-identically', () => {
    const newer = JSON.stringify({ v: 3, applications: [valid(0)] })
    seedRaw(newer)

    const loaded = load()

    expect(loaded.applications).toEqual([])
    expect(loaded.notice).toBe('unreadable')

    // The downgrade case: a newer user opening an old tab must not lose data (DES-010).
    expect(save([valid(1)])).toEqual({ ok: false, reason: 'unreadable' })
    expect(storedRaw()).toBe(newer)
  })
})

describe('TST-042 a malformed envelope is unreadable, not empty', () => {
  /**
   * Each payload below is an envelope the running code cannot trust. The list is the six
   * fixtures DES-010 names plus the missing `applications` array and the absent `v`.
   */
  const malformed: ReadonlyArray<readonly [string, string]> = [
    ['v as the string "2"', JSON.stringify({ v: '2', applications: [valid(0)] })],
    ['v as 2.5', JSON.stringify({ v: 2.5, applications: [valid(0)] })],
    ['v as -1', JSON.stringify({ v: -1, applications: [valid(0)] })],
    ['v as 1e9', JSON.stringify({ v: 1e9, applications: [valid(0)] })],
    ['v as null', JSON.stringify({ v: null, applications: [valid(0)] })],
    ['v absent', JSON.stringify({ applications: [valid(0)] })],
    ['applications not an array', JSON.stringify({ v: 2, applications: { 0: valid(0) } })],
    ['applications absent', JSON.stringify({ v: 2 })],
  ]

  for (const [label, payload] of malformed) {
    it(`TST-042 classifies ${label} as unreadable and renders nothing from it`, () => {
      seedRaw(payload)

      const loaded = load()

      expect(loaded.notice).toBe('unreadable')
      expect(loaded.applications).toEqual([])
      // The raw bytes are preserved rather than discarded (DES-011).
      expect(storedQuarantine()).toBe(payload)
    })
  }

  it('TST-042 ignores an unknown extra key inside a known version and stays pollution-free', () => {
    // Forward compatibility (DES-010): an additive key is a no-op for this reader. JSON.parse
    // defines `__proto__` as an own data property; only merging the envelope into a default
    // (Object.assign / spread) would invoke the setter — which DES-010 forbids.
    seedRaw(
      `{"v":2,"applications":[${JSON.stringify(valid(0))}],"__proto__":{"polluted":true}}`,
    )

    const loaded = load()

    expect(loaded.notice).toBeNull()
    expect(loaded.applications.map((application) => application.id)).toEqual(['ok-0'])
    expect(Object.hasOwn(Object.prototype, 'polluted')).toBe(false)
    expect(storedQuarantine()).toBeNull()
  })

  it('TST-042 keeps stores with an unknown status inside a valid envelope in the partial class', () => {
    // REQ-005 AC3/AC4: entry-level failures are the partial-invalid class, never AC12's
    // unreadable class — the envelope itself was readable, so no notice is emitted.
    seedEnvelope([valid(0), { ...valid(1), status: 'hired' }])

    const loaded = load()

    expect(loaded.notice).toBeNull()
    expect(loaded.applications.map((application) => application.id)).toEqual(['ok-0'])
    expect(storedQuarantine()).toBeNull()
  })
})

describe('TST-043 the quarantine is written once and never overwritten', () => {
  it('TST-043 keeps the first unreadable bytes when a second unreadable payload arrives', () => {
    seedRaw('first unreadable payload{')
    expect(load().notice).toBe('unreadable')
    expect(storedQuarantine()).toBe('first unreadable payload{')

    seedRaw('second unreadable payload{')
    expect(load().notice).toBe('unreadable')

    // First copy wins: the earliest recoverable bytes are the ones a human wants.
    expect(storedQuarantine()).toBe('first unreadable payload{')
  })
})

describe('TST-044 a failed quarantine blocks writes instead of destroying the payload', () => {
  const restores: Array<() => void> = []

  afterEach(() => {
    while (restores.length > 0) restores.pop()?.()
  })

  it('TST-044 returns reason "unreadable", leaves the payload untouched, and unblocks on the next load', () => {
    // Only the quarantine write fails (quota): the primary payload is still writable, so
    // nothing but the guard itself stops the destruction AC12 forbids.
    restores.push(failSetItemFor(QUARANTINE_KEY, new DOMException('quota', 'QuotaExceededError')))

    seedRaw('not json{')
    expect(load().notice).toBe('unreadable')
    expect(storedQuarantine()).toBeNull()

    expect(save([valid(0)])).toEqual({ ok: false, reason: 'unreadable' })
    expect(storedRaw()).toBe('not json{')

    // The next load retries the copy; when it succeeds, writes unblock (DES-011 "Retry").
    while (restores.length > 0) restores.pop()?.()
    expect(load().notice).toBe('unreadable')
    expect(storedQuarantine()).toBe('not json{')
    expect(save([valid(0)])).toEqual({ ok: true })
  })
})

describe('TST-049 ?reset keeps the quarantine; ?reset=all clears both', () => {
  const restores: Array<() => void> = []

  afterEach(() => {
    while (restores.length > 0) restores.pop()?.()
    window.history.replaceState({}, '', '/')
  })

  /** Put the test document on a given query string. */
  function visit(search: string): void {
    window.history.replaceState({}, '', `/${search}`)
  }

  it('TST-049 ?reset clears the primary key only, ?reset=all clears both, sibling key survives both', () => {
    seedEnvelope([valid(0)])
    window.localStorage.setItem(QUARANTINE_KEY, 'poison{')
    window.localStorage.setItem('otherproject.data', '{"keep":true}')

    visit('?reset')
    applyReset()

    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
    // The preserved copy is the point of the whole mechanism — an ordinary reset keeps it.
    expect(window.localStorage.getItem(QUARANTINE_KEY)).toBe('poison{')
    expect(window.localStorage.getItem('otherproject.data')).toBe('{"keep":true}')
    expect(window.location.search).toBe('')

    seedEnvelope([valid(1)])
    visit('?reset=all')
    applyReset()

    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(window.localStorage.getItem(QUARANTINE_KEY)).toBeNull()
    // Still removeItem-only: a sibling project's data is never collateral (RVW-118).
    expect(window.localStorage.getItem('otherproject.data')).toBe('{"keep":true}')
    expect(window.location.search).toBe('')
  })
})

/**
 * New internals introduced by TASK-014, pinned directly: the constants the contract hangs
 * on, the one serializer, the read-only quarantine accessor, and the discarded count that
 * the over-cap notice quotes.
 */
describe('TASK-014 internals', () => {
  it('pins the version and the quarantine key the contract names', () => {
    expect(CURRENT_VERSION).toBe(2)
    expect(QUARANTINE_KEY).toBe('jobtrack.v1.applications.unreadable')
  })

  it('serialize is the one producer of the stored shape', () => {
    const list = [valid(0)]

    expect(JSON.parse(serialize(list))).toEqual({ v: CURRENT_VERSION, applications: list })
  })

  it('readQuarantine returns the preserved bytes and never invents a value', () => {
    expect(readQuarantine()).toBeNull()

    seedRaw('poison{')
    expect(load().notice).toBe('unreadable')
    expect(readQuarantine()).toBe('poison{')
  })

  it('counts the entries the read-side cap discarded', () => {
    seedEnvelope(Array.from({ length: ENTRY_LIMIT + 1 }, (_, index) => valid(index)))

    const loaded = load()

    expect(loaded.applications).toHaveLength(ENTRY_LIMIT)
    expect(loaded.notice).toBe('over-cap')
    expect(loaded.discarded).toBe(1)
  })

  it('announces nothing when invalid entries are dropped but the cap is not reached', () => {
    // Entries dropped by validation are the partial-invalid class (REQ-005 AC3/AC4), not a
    // read-side loss to announce.
    seedEnvelope([valid(0), { id: 'junk', status: 'hired' }])

    const loaded = load()

    expect(loaded.notice).toBeNull()
    expect(loaded.discarded).toBeUndefined()
  })
})

describe('RVW-194 a second, different unreadable payload is not reported as preserved', () => {
  it('does not claim a copy it does not hold, and blocks the write', () => {
    seedRaw('{"broken"')
    const first = load()
    expect(first.quarantined).toBe(true)

    // A different payload arrives; the quarantine still holds the FIRST bytes.
    seedRaw('{"also":"broken"')
    const second = load()

    expect(second.quarantined).toBe(false)
    expect(save([])).toEqual({ ok: false, reason: 'unreadable' })
    expect(storedQuarantine()).toBe('{"broken"')
  })
})

describe('RVW-196 the discarded count includes entries past the raw scan limit', () => {
  it('never under-reports loss for a store larger than RAW_SCAN_LIMIT', () => {
    const entries = Array.from({ length: 1200 }, (_, index) => ({
      id: `ok-${index}`, company: 'Acme', role: 'Trainer', status: 'pending',
    }))
    seedEnvelope(entries)

    const result = load()

    expect(result.notice).toBe('over-cap')
    // 1200 valid, 500 retained => 700 dropped. A count of 500 would understate it.
    expect(result.discarded).toBe(700)
  })
})
