import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { App } from '../App'
import { blockStorage, failSetItem, seed } from '../test/storage-fixtures'

/**
 * TASK-005 acceptance tests — persistence through the rendered `App` (REQ-005 AC1, AC3,
 * AC8, AC9; DES-008; preview RVW-122/123/125).
 *
 * These are the integration half of the persistence contract: the unit specs assert what
 * `load()` and `save()` return, these assert what the user sees. Every render uses **no
 * seed prop**, so the real storage path runs (RVW-133).
 */

/** The rendered rows, newest first, inside the applications region (empty when none). */
function rows(): HTMLElement[] {
  const list = screen.getByRole('region', { name: 'Applications' })
  return within(list).queryAllByRole('listitem')
}

/** The chip for one status (or the Total chip) inside the counts region. */
function chip(status: string): HTMLElement {
  const region = screen.getByRole('region', { name: 'Status counts' })
  const element = region.querySelector<HTMLElement>(`[data-status="${status}"]`)
  if (!element) throw new Error(`no chip rendered for status "${status}"`)
  return element
}

/** Collapse whitespace so "Pending 2" reads the same however JSX spaced it. */
function textOf(element: HTMLElement): string {
  return (element.textContent ?? '').replace(/\s+/g, ' ').trim()
}

/** Create an application through the real form (REQ-001 AC1). */
function addViaForm(company: string, role: string): void {
  const form = screen.getByRole('form', { name: 'Add an application' })
  fireEvent.change(within(form).getByLabelText(/Company/), { target: { value: company } })
  fireEvent.change(within(form).getByLabelText(/Role/), { target: { value: role } })
  fireEvent.click(within(form).getByRole('button', { name: 'Add' }))
}

const FOLLOWING = Node.DOCUMENT_POSITION_FOLLOWING

/** The two fixed strings, pinned to the preview's wording (RVW-122) — no interpolation. */
const QUOTA_MESSAGE =
  "Could not save — this browser's storage is full. This change will be lost when you reload; your earlier applications are still saved."
const UNAVAILABLE_MESSAGE =
  'Could not save — this browser is blocking storage (private windows often do). This change will be lost when you reload; your earlier applications are still saved.'

/**
 * TST-033 — Reload restores applications and statuses
 *
 * Validates: REQ-005 (AC1)
 * Given: `App` rendered with **no seed prop**; 2 applications added, 1 advanced
 * When: the component unmounts and a fresh `App` renders over the same `localStorage`
 * Then: both applications are present with their exact statuses
 * Note: this is a **labelled proxy** for a browser reload; the authoritative check is
 *       TASK-007's live-URL acceptance
 * Level: integration
 */
describe('TST-033 reload restores applications and statuses', () => {
  it('TST-033 restores both applications and the advanced status after unmount and fresh render', () => {
    const view = render(<App />)

    addViaForm('Acme', 'Trainer')
    addViaForm('Globex', 'Analyst')
    fireEvent.click(screen.getByRole('button', { name: 'Advance Acme from Pending to Applied' }))

    expect(rows()).toHaveLength(2)

    view.unmount()

    // A fresh App with no seed: the same real store is read back (the proxy for a reload).
    render(<App />)

    const restored = rows()
    expect(restored).toHaveLength(2)
    // Newest-first: Globex added last, so it renders first and stays Pending.
    expect(textOf(restored[0])).toContain('Globex')
    expect(textOf(restored[0])).toContain('Analyst')
    expect(textOf(restored[0])).toContain('Pending')
    expect(textOf(restored[1])).toContain('Acme')
    expect(textOf(restored[1])).toContain('Trainer')
    expect(textOf(restored[1])).toContain('Applied')

    // The counts agree with what survived, so nothing was restored only visually.
    expect(textOf(chip('pending'))).toBe('Pending 1')
    expect(textOf(chip('applied'))).toBe('Applied 1')
    expect(textOf(chip('total'))).toBe('Total applications 2')
  })
})

/**
 * TST-034 — An empty store renders the empty state
 *
 * Validates: REQ-005 (AC8)
 * Given: `localStorage` empty
 * When: `App` renders
 * Then: five zero chips and the **full** neutral empty-state string "No applications to
 *       show — add one above." (exact match: a substring assertion would silently tolerate
 *       copy drift), no banner, no error
 * Level: integration
 */
describe('TST-034 an empty store renders the empty state', () => {
  it('TST-034 renders five zero chips, the neutral empty-state copy and no banner', () => {
    render(<App />)

    expect(textOf(chip('pending'))).toBe('Pending 0')
    expect(textOf(chip('applied'))).toBe('Applied 0')
    expect(textOf(chip('interview'))).toBe('Interview 0')
    expect(textOf(chip('offer'))).toBe('Offer 0')
    expect(textOf(chip('total'))).toBe('Total applications 0')

    // Full-string match: "No applications to show" alone would tolerate copy drift.
    expect(screen.getByText('No applications to show — add one above.')).toBeTruthy()
    expect(screen.queryByText('No applications yet — add your first one above.')).toBeNull()

    expect(rows()).toHaveLength(0)
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

/**
 * TST-035 — A failed save shows the banner and keeps the row
 *
 * Validates: REQ-005 (AC9), DES-008, RVW-119
 * Given: a `setItem` stub that throws quota
 * When: an application is added
 * Then: the row is present, a `role="alert"` banner sits **between the chips and the list**,
 *       and its text names the cause, the consequence and that earlier data is intact
 * Edge cases (RVW-136): a second failure re-announces; the banner clears after the next
 *       successful save; and a case where the `localStorage` getter throws → the **second**
 *       fixed string renders, with the row still present
 * Level: integration
 */
describe('TST-035 a failed save shows the banner and keeps the row', () => {
  it('TST-035 shows the quota banner between the chips and the list and keeps the row', () => {
    const restore = failSetItem(new DOMException('quota', 'QuotaExceededError'))
    try {
      render(<App />)

      addViaForm('Umbrella', 'Recruiter')

      // The row stays visible for this session — a failed write is not rolled back.
      expect(rows()).toHaveLength(1)
      expect(textOf(rows()[0])).toContain('Umbrella')

      const banner = screen.getByRole('alert')
      expect(textOf(banner)).toBe(QUOTA_MESSAGE)
      // Cause, consequence, and the reassurance that earlier data survives.
      expect(textOf(banner)).toContain('storage is full')
      expect(textOf(banner)).toContain('lost when you reload')
      expect(textOf(banner)).toContain('earlier applications are still saved')

      // Placement (RVW-123): after the chips, before the list.
      const chips = screen.getByRole('region', { name: 'Status counts' })
      const list = screen.getByRole('region', { name: 'Applications' })
      expect(chips.compareDocumentPosition(banner) & FOLLOWING).toBeTruthy()
      expect(banner.compareDocumentPosition(list) & FOLLOWING).toBeTruthy()
    } finally {
      restore()
    }
  })

  it('TST-035 re-announces on a second failure and clears the banner on the next successful save', () => {
    const restore = failSetItem(new DOMException('quota', 'QuotaExceededError'))
    try {
      render(<App />)

      addViaForm('Acme', 'Trainer')
      expect(screen.getAllByRole('alert')).toHaveLength(1)
      const firstBanner = screen.getByRole('alert')

      // A repeat failure must be announced again, and that requires a DOM mutation: the
      // banner is keyed on a failure counter, so the node is REPLACED. The previous version
      // of this test asserted only "one node with the same text", which holds whether or not
      // anything is re-announced — it documented a mechanism the app did not have (RVW-141).
      addViaForm('Globex', 'Analyst')
      expect(screen.getAllByRole('alert')).toHaveLength(1)
      expect(screen.getByRole('alert')).not.toBe(firstBanner)
      expect(textOf(screen.getByRole('alert'))).toBe(QUOTA_MESSAGE)
      expect(rows()).toHaveLength(2)
    } finally {
      restore()
    }

    // The next successful save clears it — not a timer, not a dismissal.
    addViaForm('Initech', 'Designer')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(rows()).toHaveLength(3)
  })

  it('TST-035 shows the blocking-storage copy when the localStorage getter itself throws', () => {
    const restore = blockStorage(new DOMException('blocked', 'SecurityError'))
    try {
      render(<App />)

      addViaForm('Acme', 'Trainer')

      // A blocked store is not an unreadable payload: the load degrades silently to the
      // empty state, and the failure surfaces only when a save cannot complete.
      expect(rows()).toHaveLength(1)
      expect(textOf(screen.getByRole('alert'))).toBe(UNAVAILABLE_MESSAGE)
    } finally {
      restore()
    }
  })
})

/**
 * TST-039 — A dropped entry is absent from the rendered list and the counts
 *
 * Validates: REQ-005 (AC3) — the integration half
 * Given: a payload of 3 valid entries plus one with `status: "hired"`
 * When: `App` renders (no seed prop)
 * Then: 3 rows render, the invalid entry is nowhere in the DOM, and the four chip counts
 *       plus Total account for exactly 3
 * Level: integration
 */
describe('TST-039 a dropped entry is absent from the rendered list and the counts', () => {
  it('TST-039 renders the 3 valid entries and leaves the invalid one out of the DOM', () => {
    seed([
      { id: 'a', company: 'Acme', role: 'Trainer', status: 'pending' },
      { id: 'b', company: 'Globex', role: 'Analyst', status: 'applied' },
      { id: 'c', company: 'Initech', role: 'Designer', status: 'interview' },
      { id: 'dropped', company: 'HiredCorp', role: 'Manager', status: 'hired' },
    ])

    render(<App />)

    expect(rows()).toHaveLength(3)
    expect(screen.queryByText('HiredCorp')).toBeNull()
    expect(document.body.textContent).not.toContain('HiredCorp')

    expect(textOf(chip('pending'))).toBe('Pending 1')
    expect(textOf(chip('applied'))).toBe('Applied 1')
    expect(textOf(chip('interview'))).toBe('Interview 1')
    expect(textOf(chip('offer'))).toBe('Offer 0')
    expect(textOf(chip('total'))).toBe('Total applications 3')
  })
})
