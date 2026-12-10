import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { App } from '../App'
import type { Application, Status } from '../domain/applications'

/**
 * Five applications in append order: oldest first, as the domain stores them.
 * TST-009 previously seeded only Pending/Applied; `interview` and `offer` rows were added
 * at FIX so all four status labels are exercised in the rendered rows, not only in chips
 * (RVW-027/RVW-047).
 */
const SEED: Application[] = [
  { id: 'id-1', company: 'Acme', role: 'Trainer', status: 'pending' },
  { id: 'id-2', company: 'Globex', role: 'Analyst', status: 'applied' },
  { id: 'id-3', company: 'Initech', role: 'Designer', status: 'pending' },
  { id: 'id-4', company: 'Vertex', role: 'Engineer', status: 'interview' },
  { id: 'id-5', company: 'Northwind', role: 'Manager', status: 'offer' },
]

const STATUS_LABELS_IN_SEED = ['Pending', 'Applied', 'Interview', 'Offer']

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

/** Parse a rendered colour — `rgb(r, g, b)` as jsdom reports it, or `#rrggbb`. */
function parseColor(value: string): [number, number, number] {
  const rgb = value.trim().match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/)
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])]

  const hex = value.trim().match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  if (hex) return [parseInt(hex[1], 16), parseInt(hex[2], 16), parseInt(hex[3], 16)]

  throw new Error(`unparsable colour "${value}"`)
}

/** WCAG 2.x contrast ratio between two rendered colours. */
function contrastRatio(foreground: string, background: string): number {
  const relativeLuminance = (value: string): number => {
    const channels = parseColor(value).map((channel) => {
      const scaled = channel / 255
      return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
  }

  const lighter = Math.max(relativeLuminance(foreground), relativeLuminance(background))
  const darker = Math.min(relativeLuminance(foreground), relativeLuminance(background))
  return (lighter + 0.05) / (darker + 0.05)
}

/**
 * TST-009 — The list and chips render from one list
 *
 * Validates: REQ-002 (AC1, AC2, AC3, AC4)
 * Components: `App` → `ApplicationList`, `StatusChips`
 * Scenario: render with 5 applications (2 Pending, 1 Applied, 1 Interview, 1 Offer) and with none
 * Setup: Testing Library + jsdom; a seeded array passed as props (no storage, no UI path needed)
 * Steps:
 *   1. Render with 5 applications.
 *   2. Assert each row shows company, role and status.
 *   3. Assert the five chips read Pending 2 / Applied 1 / Interview 1 / Offer 1 / Total applications 5.
 *   4. Re-render with an empty list; assert all five read 0 and the empty-state message is shown.
 * Expected: rows and chips always agree — the counts are derived at render (DES-003)
 * Teardown: unmount
 * Level: integration
 */
describe('TST-009 the list and chips render from one list', () => {
  it('TST-009 renders one row per application with company, role and status', () => {
    render(<App initialApplications={SEED} />)

    const list = screen.getByRole('region', { name: 'Applications' })
    const rows = within(list).getAllByRole('listitem')

    expect(rows).toHaveLength(5)
    expect(textOf(rows[0])).toContain('Northwind')
    expect(textOf(rows[0])).toContain('Manager')
    expect(textOf(rows[0])).toContain('Offer')
    expect(textOf(rows[1])).toContain('Vertex')
    expect(textOf(rows[1])).toContain('Engineer')
    expect(textOf(rows[1])).toContain('Interview')
    expect(textOf(rows[2])).toContain('Initech')
    expect(textOf(rows[2])).toContain('Designer')
    expect(textOf(rows[2])).toContain('Pending')
    expect(textOf(rows[3])).toContain('Globex')
    expect(textOf(rows[3])).toContain('Analyst')
    expect(textOf(rows[3])).toContain('Applied')
    expect(textOf(rows[4])).toContain('Acme')
    expect(textOf(rows[4])).toContain('Trainer')
    expect(textOf(rows[4])).toContain('Pending')

    // All four status labels are exercised by rows, not only by the chips. From sprint 2 the
    // current status is the first half of each control's visible label ("Pending to Applied"),
    // and Offer is plain text (DES-006), so the labels are asserted inside the row text.
    expect(within(list).getAllByRole('button')).toHaveLength(4)
    for (const label of STATUS_LABELS_IN_SEED) {
      expect(rows.some((row) => textOf(row).includes(label))).toBe(true)
    }
  })

  it('TST-009 renders the list newest-first without reversing the stored array', () => {
    render(<App initialApplications={SEED} />)

    const list = screen.getByRole('region', { name: 'Applications' })
    const rows = within(list).getAllByRole('listitem')

    // The seed is append-ordered (Acme … Northwind); the render is reversed (RVW-012).
    expect(textOf(rows[0])).toContain('Northwind')
    expect(textOf(rows[4])).toContain('Acme')

    // Rendering must not mutate the array it was given: oldest still first in the data.
    expect(SEED.map((application) => application.company)).toEqual([
      'Acme',
      'Globex',
      'Initech',
      'Vertex',
      'Northwind',
    ])
  })

  /**
   * Amended for sprint 2 (REQ-004 AC3 / DES-006) — sprint 1 asserted the status was never a
   * control, precisely so it did not look clickable while nothing happened on click (RVW-013).
   * The card now reverses that: the status *is* the control, except at Offer, where absence is
   * honest and a control that does nothing is not. The sprint-1 guarantee is preserved where it
   * still applies (the terminal row) instead of being silently dropped.
   */
  it('TST-009 renders Offer as plain text and the earlier statuses as advance controls (DES-006)', () => {
    render(<App initialApplications={SEED} />)

    const list = screen.getByRole('region', { name: 'Applications' })
    const rows = within(list).getAllByRole('listitem')

    // Offer (newest-first row 0) is terminal: no control, no disabled control.
    expect(within(rows[0]).queryAllByRole('button')).toHaveLength(0)
    expect(rows[0].querySelector('button, [role="button"], [aria-disabled]')).toBeNull()
    expect(textOf(rows[0])).toContain('Offer')

    // Every row before Offer exposes exactly one advance button.
    expect(within(list).getAllByRole('button')).toHaveLength(4)
    for (const row of rows.slice(1)) {
      expect(within(row).getAllByRole('button')).toHaveLength(1)
    }

    // Rows are focus targets after the terminal transition (RVW-126), never tab stops, and
    // no link is introduced alongside the button.
    for (const row of rows) {
      expect(row.getAttribute('tabindex')).toBe('-1')
    }
    const tabbable = [...list.querySelectorAll<HTMLElement>('[tabindex]')].filter(
      (element) => element.tabIndex >= 0,
    )
    expect(tabbable).toHaveLength(0)
    expect(list.querySelectorAll('a, [role="link"]')).toHaveLength(0)
  })

  it('TST-009 reads the five chips as Pending 2 / Applied 1 / Interview 1 / Offer 1 / Total applications 5', () => {
    render(<App initialApplications={SEED} />)

    expect(textOf(chip('pending'))).toMatch(/^Pending 2$/)
    expect(textOf(chip('applied'))).toMatch(/^Applied 1$/)
    expect(textOf(chip('interview'))).toMatch(/^Interview 1$/)
    expect(textOf(chip('offer'))).toMatch(/^Offer 1$/)
    expect(textOf(chip('total'))).toMatch(/^Total applications 5$/)

    // No chip is muted while every status has at least one row.
    for (const status of ['pending', 'applied', 'interview', 'offer']) {
      expect(chip(status).getAttribute('data-muted')).toBe('false')
    }
  })

  it('TST-009 emphasises Pending and separates Total from the statuses with a decorative divider', () => {
    render(<App initialApplications={SEED} />)

    // Pending carries the stronger weight; the others do not.
    expect(chip('pending').getAttribute('data-emphasis')).toBe('true')
    expect(chip('applied').getAttribute('data-emphasis')).toBe('false')

    // Total is never among the four status chips. The divider is decorative (RVW-025), so
    // the position is asserted from the chips themselves — not from a separator role.
    const region = screen.getByRole('region', { name: 'Status counts' })
    const chips = [...region.querySelectorAll('[data-status]')]
    expect(chips).toHaveLength(5)
    expect(chips.at(-2)).toBe(chip('offer'))
    expect(chips.at(-1)).toBe(chip('total'))

    const divider = region.querySelector('[aria-hidden="true"]')
    expect(divider).not.toBeNull()
    expect((divider as HTMLElement).nextElementSibling).toBe(chip('total'))
    expect((divider as HTMLElement).getAttribute('role')).toBeNull()
  })

  it('TST-009 keeps rendered chip text above 4.5:1 and the divider above 3:1 (RVW-027/RVW-047/RVW-074)', () => {
    // Measured from the rendered elements' computed colours, not from exported constants:
    // a palette change that breaks a floor must fail this test.
    render(<App initialApplications={SEED} />)

    for (const status of ['pending', 'applied', 'interview', 'offer', 'total']) {
      const styles = getComputedStyle(chip(status))
      expect(
        contrastRatio(styles.color, styles.backgroundColor),
        `chip "${status}" text contrast`,
      ).toBeGreaterThanOrEqual(4.5)
    }

    // The divider is non-text UI: its own floor is 3:1 against the chip background.
    const region = screen.getByRole('region', { name: 'Status counts' })
    const divider = region.querySelector<HTMLElement>('[aria-hidden="true"]')
    if (!divider) throw new Error('no divider rendered')
    const chipSurface = getComputedStyle(chip('total')).backgroundColor

    expect(
      contrastRatio(getComputedStyle(divider).backgroundColor, chipSurface),
      'divider contrast against the chip surface',
    ).toBeGreaterThanOrEqual(3)
  })

  it('TST-009 keeps the muted chip colour above the 4.5:1 floor', () => {
    // RVW-011/RVW-014 — muted is a colour choice, never an opacity reduction, so the
    // contrast floor survives. Measured on a chip whose count is zero.
    render(<App />)

    const muted = getComputedStyle(chip('interview'))
    expect(contrastRatio(muted.color, muted.backgroundColor)).toBeGreaterThanOrEqual(4.5)
    expect(chip('interview').getAttribute('data-muted')).toBe('true')
  })

  it('TST-009 recomputes the chips from the same array when a row is added', () => {
    render(<App initialApplications={SEED} />)

    const form = screen.getByRole('form', { name: 'Add an application' })
    fireEvent.change(within(form).getByLabelText(/Company/), { target: { value: 'Umbrella' } })
    fireEvent.change(within(form).getByLabelText(/Role/), { target: { value: 'Analyst' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Add' }))

    // One array feeds both views (DES-003): the new row is newest-first at the top and
    // the chips move by exactly one, with no stored counter to drift.
    const rows = within(screen.getByRole('region', { name: 'Applications' })).getAllByRole('listitem')
    expect(rows).toHaveLength(6)
    expect(textOf(rows[0])).toContain('Umbrella')
    expect(textOf(chip('pending'))).toMatch(/^Pending 3$/)
    expect(textOf(chip('total'))).toMatch(/^Total applications 6$/)
  })

  it('TST-009 shows five zero chips and the empty state when there is nothing to list', () => {
    render(<App />)

    expect(textOf(chip('pending'))).toMatch(/^Pending 0$/)
    expect(textOf(chip('applied'))).toMatch(/^Applied 0$/)
    expect(textOf(chip('interview'))).toMatch(/^Interview 0$/)
    expect(textOf(chip('offer'))).toMatch(/^Offer 0$/)
    expect(textOf(chip('total'))).toMatch(/^Total applications 0$/)

    // Zero chips are muted; Pending keeps its emphasis even at zero.
    for (const status of ['pending', 'applied', 'interview', 'offer']) {
      expect(chip(status).getAttribute('data-muted')).toBe('true')
    }
    expect(chip('pending').getAttribute('data-emphasis')).toBe('true')

    const list = screen.getByRole('region', { name: 'Applications' })
    expect(within(list).queryAllByRole('listitem')).toHaveLength(0)
    // Sprint 2 (TASK-005, preview RVW-125): the copy is neutral — "No applications to
    // show" — because the previous wording asserted a first run, which is confidently
    // wrong after a discarded payload. TST-034 pins the same full string; this assertion
    // follows the approved preview amendment rather than the superseded sprint-1 copy.
    expect(within(list).getByText('No applications to show — add one above.')).toBeTruthy()
  })
})

/**
 * RVW-052 — an out-of-contract status renders instead of blanking the cell.
 *
 * Reachable only from browser storage (sprint 2), where a tampered blob can carry any
 * string. `STATUS_LABELS[status]` returned `undefined` for such a value — and `__proto__`
 * inherited instead of owning, so it could blank the page. The list now reads `labelFor`.
 * Level: integration
 */
describe('RVW-052 the list renders a status outside the contract instead of an empty cell', () => {
  it('RVW-052 shows the raw value for an unknown status and a fallback for an empty one', () => {
    const outOfContract: Application[] = [
      { id: 'x-1', company: 'Acme', role: 'Trainer', status: '__proto__' as unknown as Status },
      { id: 'x-2', company: 'Globex', role: 'Analyst', status: 'rejected' as unknown as Status },
      { id: 'x-3', company: 'Initech', role: 'Designer', status: '' as unknown as Status },
    ]

    render(<App initialApplications={outOfContract} />)

    const list = screen.getByRole('region', { name: 'Applications' })
    const rows = within(list).getAllByRole('listitem')

    // Newest first: Initech (empty status), Globex (rejected), Acme (__proto__).
    expect(textOf(rows[0])).toContain('Unknown')
    expect(textOf(rows[1])).toContain('rejected')
    expect(textOf(rows[2])).toContain('__proto__')

    // The count still agrees with what a chip can account for: no counted entries.
    expect(textOf(chip('total'))).toMatch(/^Total applications 0$/)
  })
})

/** RVW-073 — a long unbroken value wraps inside its grid column instead of overflowing. */
describe('RVW-073 long unbroken values wrap inside their column', () => {
  it('RVW-073 sets overflow-wrap: anywhere on the company and role cells', () => {
    const longValue = 'a'.repeat(120)
    const list: Application[] = [
      // Offer is terminal, so the status renders as a plain-text span (DES-006) and the row
      // keeps its three cells; the company/role overflow rule is the same for every row.
      { id: 'long-1', company: longValue, role: longValue, status: 'offer' },
    ]

    render(<App initialApplications={list} />)

    const row = within(screen.getByRole('region', { name: 'Applications' })).getByRole('listitem')
    const cells = [...row.querySelectorAll('span')]

    expect(cells).toHaveLength(3)
    for (const cell of cells.slice(0, 2)) {
      expect(getComputedStyle(cell).overflowWrap).toBe('anywhere')
    }
  })
})
