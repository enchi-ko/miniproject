import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { App } from '../App'
import type { Status } from '../domain/applications'
import {
  failSetItemFor,
  QUARANTINE_KEY,
  seedEnvelope,
  seedRaw,
  storedQuarantine,
  storedRaw,
  STORAGE_KEY,
} from '../test/storage-fixtures'

/**
 * TASK-014 acceptance tests — the storage contract v2 through the rendered `App`
 * (REQ-005 AC12–AC14, REQ-102, DES-011..DES-013, DEC-015).
 *
 * The unit half lives in `src/storage.contract.test.ts`; these assert what the user sees:
 * the load notice, the quarantine affordances, the over-cap announcement, and the two-tab
 * seam. Every render uses **no seed prop**, so the real storage path runs (RVW-133).
 */

/** A valid entry; mirror image of the `Application` contract. */
function valid(index: number, status: Status = 'pending') {
  return { id: `ok-${index}`, company: `Company ${index}`, role: `Role ${index}`, status }
}

/** The rendered rows, newest first, inside the applications region. */
function rows(scope: HTMLElement = document.body): HTMLElement[] {
  const list = within(scope).getByRole('region', { name: 'Applications' })
  return within(list).queryAllByRole('listitem')
}

/** Collapse whitespace so "Pending 2" reads the same however JSX spaced it. */
function textOf(element: HTMLElement): string {
  return (element.textContent ?? '').replace(/\s+/g, ' ').trim()
}

/** Create an application through the real form (REQ-001 AC1). */
function addViaForm(company: string, role: string, scope: HTMLElement = document.body): void {
  const form = within(scope).getByRole('form', { name: 'Add an application' })
  fireEvent.change(within(form).getByLabelText(/Company/), { target: { value: company } })
  fireEvent.change(within(form).getByLabelText(/Role/), { target: { value: role } })
  fireEvent.click(within(form).getByRole('button', { name: 'Add' }))
}

/**
 * The load notice is its own region (DES-012): `role="status"` (polite), above the chips,
 * deliberately distinct from the save banner's `role="alert"`. `null` before it exists.
 */
function storageNotice(scope: HTMLElement = document.body): HTMLElement | null {
  return within(scope).queryByRole('status', { name: 'Storage notice' })
}

/** A `storage` event as another tab's write would deliver it. */
function foreignWrite(key: string, newValue: string | null, oldValue: string | null): void {
  act(() => {
    window.dispatchEvent(
      new StorageEvent('storage', {
        key,
        newValue,
        oldValue,
        storageArea: window.localStorage,
        url: window.location.href,
      }),
    )
  })
}

/**
 * TST-045 — The unreadable notice survives an unrelated save and clears only on
 * acknowledgement
 *
 * Validates: REQ-005 (AC12) · Enforces: DES-012
 * Given: the app loaded an unreadable payload and showed the notice
 * When: an application is added successfully (the write succeeds because the quarantine exists)
 * Then: the notice is **still rendered**; it disappears only when she dismisses it, and the
 *       dismissal names the quarantine key
 * Level: integration
 */
describe('TST-045 the unreadable notice survives an unrelated save', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('TST-045 keeps the notice across a successful add, then clears it on an acknowledgement that names the quarantine key', () => {
    const unreadable = 'a payload this build cannot read{'
    seedRaw(unreadable)

    render(<App />)

    const notice = storageNotice()
    expect(notice).not.toBeNull()
    expect(textOf(notice!)).toContain('could not be read')
    // The notice is not the save banner: different region, different role, different remedy.
    expect(screen.queryByRole('alert')).toBeNull()

    // Writing is allowed because the quarantine copy succeeded (DES-011) — and the notice
    // must NOT be cleared by that incidental success (DES-012, security pass HIGH).
    addViaForm('Acme', 'Trainer')
    expect(rows()).toHaveLength(1)
    expect(storageNotice()).not.toBeNull()
    expect(textOf(storageNotice()!)).toContain('could not be read')
    expect(storedQuarantine()).toBe(unreadable)
    expect(screen.queryByRole('alert')).toBeNull()

    // The dismissal names the consequence and the key; it removes the notice, not the copy.
    fireEvent.click(
      within(storageNotice()!).getByRole('button', { name: /jobtrack\.v1\.applications\.unreadable/ }),
    )
    expect(storageNotice()).toBeNull()
    expect(storedQuarantine()).toBe(unreadable)
  })

  it('TST-045 offers a one-click copy of the quarantined value and no restore', () => {
    const unreadable = '[{"id":"half-writ'
    seedRaw(unreadable)
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    render(<App />)

    const notice = storageNotice()
    expect(notice).not.toBeNull()
    fireEvent.click(within(notice!).getByRole('button', { name: 'Copy saved data' }))

    // The value copied is the preserved bytes, not the parsed state.
    expect(writeText).toHaveBeenCalledWith(unreadable)
    // Recoverability is an action plus a read — there is deliberately no restore button
    // (DES-011: a wrong restore is worse than a read).
    expect(within(notice!).queryByRole('button', { name: /restore/i })).toBeNull()
  })
})

/**
 * TST-046 — Loading more entries than the cap announces the loss
 *
 * Validates: REQ-005 (AC13), REQ-102 · Enforces: DES-012
 * Given: a store holding 700 valid entries
 * When: the app loads
 * Then: 500 rows render, the notice states the retained and discarded counts, and a write is
 *       refused with `reason: 'cap'` leaving the payload unchanged
 * Level: integration
 */
describe('TST-046 loading more entries than the cap announces the loss', () => {
  // 20 s, like TST-014's 500-row case: jsdom is 5–10× slower than a browser at DOM
  // construction and coverage instrumentation multiplies that. Only the harness timeout
  // is raised — every assertion below is unchanged.
  it(
    'TST-046 renders 500 rows, announces retained/discarded, and refuses the write with "cap"',
    () => {
      seedEnvelope(Array.from({ length: 700 }, (_, index) => valid(index)))
      const before = storedRaw()

      render(<App />)

      expect(rows()).toHaveLength(500)

      const notice = storageNotice()
      expect(notice).not.toBeNull()
      // Retained 500, discarded 200 — both numbers are in the copy, no silent loss (RVW-183).
      expect(textOf(notice!)).toContain('500')
      expect(textOf(notice!)).toContain('200')

      addViaForm('Umbrella', 'Recruiter')

      const alert = screen.getByRole('alert')
      expect(textOf(alert)).toContain('maximum of 500 applications')
      // DEC-013: refusal over trimming — the stored payload is byte-identical.
      expect(storedRaw()).toBe(before)
      expect(rows()).toHaveLength(501)
    },
    20_000,
  )
})

/**
 * TST-047 — A foreign write surfaces a reload prompt and never causes a write
 *
 * Validates: REQ-005 (AC14), REQ-102 · Enforces: DES-013
 * Given: two mounted instances over one store, the second holding a stale array
 * When: the first writes
 * Then: the second renders "changed in another tab — reload", it does **not** call `save()`,
 *       and no loop of writes occurs
 * Level: integration
 */
describe('TST-047 a foreign write surfaces a reload prompt and never causes a write', () => {
  it('TST-047 shows the prompt on the tab with unpersisted intent, writes nothing, and replaces the array on acknowledgement', () => {
    seedEnvelope([{ id: 'old', company: 'OldCo', role: 'Trainer', status: 'pending' }])
    const oldValue = storedRaw()

    // Two mounted instances over one store. Tab B is the one with unpersisted intent.
    const first = render(<App />)
    const second = render(<App />)

    const form = within(second.container).getByRole('form', { name: 'Add an application' })
    fireEvent.change(within(form).getByLabelText(/Company/), { target: { value: 'Draft' } })
    expect(within(second.container).getByDisplayValue('Draft')).toBeTruthy()

    const foreign = JSON.stringify({
      v: 2,
      applications: [
        { id: 'old', company: 'OldCo', role: 'Trainer', status: 'pending' },
        { id: 'foreign', company: 'ForeignCo', role: 'Analyst', status: 'applied' },
      ],
    })
    window.localStorage.setItem(STORAGE_KEY, foreign)
    foreignWrite(STORAGE_KEY, foreign, oldValue)

    // B keeps its array and asks for a reload; A (no intent) re-reads silently.
    const prompt = within(second.container).getByText(/changed in another tab/i)
    expect(prompt).toBeTruthy()
    expect(rows(second.container)).toHaveLength(1)
    expect(within(second.container).queryByText('ForeignCo')).toBeNull()
    expect(rows(first.container)).toHaveLength(2)

    // Never write from the listener: the store still holds exactly the foreign value, so
    // there is no event-driven write and no loop (DES-013).
    expect(storedRaw()).toBe(foreign)

    // Acknowledgement replaces the array — the loss is surfaced, not merged.
    fireEvent.click(within(second.container).getByRole('button', { name: /reload to see it/i }))
    expect(rows(second.container)).toHaveLength(2)
    expect(within(second.container).getByText('ForeignCo')).toBeTruthy()
    expect(within(second.container).queryByText(/changed in another tab/i)).toBeNull()
    expect(storedRaw()).toBe(foreign)
  })
})

/**
 * TST-048 — A reset in another tab is an event, not "no change"
 *
 * Validates: REQ-005 (AC14) · Enforces: DES-013
 * Given: a `storage` event whose `newValue` is `null`
 * When: the listener handles it
 * Then: the tab re-reads, shows the empty state, and names the reset — it does not ignore
 *       the event
 * Level: integration (the strategy says unit; DES-013 puts the listener in `App`, so the
 *       handler can only be exercised through a render — recorded as a register note)
 */
describe('TST-048 a reset in another tab is an event, not "no change"', () => {
  it('TST-048 re-reads an emptied store and names the reset', () => {
    seedEnvelope([valid(0)])
    const oldValue = storedRaw()
    render(<App />)
    expect(rows()).toHaveLength(1)

    window.localStorage.removeItem(STORAGE_KEY)
    foreignWrite(STORAGE_KEY, null, oldValue)

    expect(rows()).toHaveLength(0)
    expect(screen.getByText(/reset in another tab/i)).toBeTruthy()
    expect(screen.getByText('No applications to show — add one above.')).toBeTruthy()
  })
})

/**
 * RVW-150 — A seeded App does not write to the real store
 *
 * TASK-014 acceptance criterion: "A seeded App does not write to the real store." The seed
 * prop is a test-only seam (RVW-133); its guard existed on the read path only, so mutating a
 * seeded `App` wrote the fixtures into `localStorage` and could overwrite a real list.
 * Level: integration
 */
describe('RVW-150 a seeded App does not write to the real store', () => {
  it('RVW-150 leaves the store untouched when a seeded App adds and advances a row', () => {
    render(
      <App initialApplications={[{ id: 'a', company: 'Acme', role: 'Trainer', status: 'pending' }]} />,
    )

    addViaForm('Globex', 'Analyst')
    fireEvent.click(screen.getByRole('button', { name: 'Advance Acme from Pending to Applied' }))

    expect(storedRaw()).toBeNull()
  })
})

/**
 * TST-044 — The integration half: a failed quarantine blocks the session with fixed copy
 *
 * Validates: REQ-005 (AC12) · Enforces: DES-011/DES-012, DEC-015
 * Given: `setItem` throws only for the quarantine key (quota)
 * When: the app loads an unreadable payload and an application is added
 * Then: the notice says no copy could be kept, the save banner carries the fourth reason,
 *       and neither the primary payload nor a copy was overwritten
 * Level: integration
 */
describe('TST-044 a failed quarantine blocks the session instead of destroying the payload', () => {
  const restores: Array<() => void> = []

  afterEach(() => {
    while (restores.length > 0) restores.pop()?.()
  })

  it('TST-044 renders the no-copy notice, refuses the write with the "unreadable" copy, and leaves the payload untouched', () => {
    restores.push(failSetItemFor(QUARANTINE_KEY, new DOMException('quota', 'QuotaExceededError')))
    const unreadable = 'a payload this build cannot read{'
    seedRaw(unreadable)

    render(<App />)

    const notice = storageNotice()
    expect(notice).not.toBeNull()
    // The copy says what is true: this browser refused to keep one. It must not claim a
    // copy exists (DES-012's first draft did).
    expect(textOf(notice!)).toContain('refused to keep a copy')
    expect(storedQuarantine()).toBeNull()

    addViaForm('Acme', 'Trainer')

    // The row stays on screen for this session (REQ-005 AC9) and the write is refused with
    // the fourth reason, not silently attempted.
    expect(rows()).toHaveLength(1)
    const alert = screen.getByRole('alert')
    expect(textOf(alert)).toContain('Nothing already stored has been overwritten')
    expect(storedRaw()).toBe(unreadable)
    expect(storedQuarantine()).toBeNull()
  })
})

describe('RVW-190 an advance after an over-cap load cannot erase the dropped entries', () => {
  it('refuses the write with the cap reason and leaves the payload byte-identical', () => {
    // 700 valid entries load as 500; an advance writes save(500), which is UNDER the cap and
    // therefore passed the length guard. The session guard is what stops the erasure.
    const entries = Array.from({ length: 700 }, (_, index) => valid(index))
    seedEnvelope(entries)
    const before = storedRaw()

    render(<App />)
    expect(rows()).toHaveLength(500)

    const advance = within(rows()[0]).getByRole('button')
    fireEvent.click(advance)

    expect(screen.getByRole('alert')).toBeTruthy()
    expect(storedRaw()).toBe(before)
    // RVW-190 follow-up: a blocked session must not announce a success it did not have.
    expect(screen.queryByText(/^Added /)).toBeNull()
  }, 20000)
})
