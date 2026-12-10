import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { App } from '../App'
import type { Application } from '../domain/applications'
import { CHIP_PALETTE } from './StatusChips'

/** Three applications in append order: oldest first, as the domain stores them. */
const SEED: Application[] = [
  { id: 'id-1', company: 'Acme', role: 'Trainer', status: 'pending' },
  { id: 'id-2', company: 'Globex', role: 'Analyst', status: 'applied' },
  { id: 'id-3', company: 'Initech', role: 'Designer', status: 'pending' },
]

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

/** WCAG 2.x contrast ratio between two sRGB hex colours. */
function contrastRatio(foreground: string, background: string): number {
  const relativeLuminance = (hex: string): number => {
    const channels = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255)
    const [r, g, b] = channels.map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    )
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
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
 * Scenario: render with 3 applications (2 Pending, 1 Applied) and with none
 * Setup: Testing Library + jsdom; a seeded array passed as props (no storage, no UI path needed)
 * Steps:
 *   1. Render with 3 applications.
 *   2. Assert each row shows company, role and status.
 *   3. Assert the five chips read Pending 2 / Applied 1 / Interview 0 / Offer 0 / Total applications 3.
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

    expect(rows).toHaveLength(3)
    expect(textOf(rows[0])).toContain('Initech')
    expect(textOf(rows[0])).toContain('Designer')
    expect(textOf(rows[0])).toContain('Pending')
    expect(textOf(rows[1])).toContain('Globex')
    expect(textOf(rows[1])).toContain('Analyst')
    expect(textOf(rows[1])).toContain('Applied')
    expect(textOf(rows[2])).toContain('Acme')
    expect(textOf(rows[2])).toContain('Trainer')
    expect(textOf(rows[2])).toContain('Pending')
  })

  it('TST-009 renders the list newest-first without reversing the stored array', () => {
    render(<App initialApplications={SEED} />)

    const list = screen.getByRole('region', { name: 'Applications' })
    const rows = within(list).getAllByRole('listitem')

    // The seed is append-ordered (Acme, Globex, Initech); the render is reversed (RVW-012).
    expect(textOf(rows[0])).toContain('Initech')
    expect(textOf(rows[2])).toContain('Acme')

    // Rendering must not mutate the array it was given: oldest still first in the data.
    expect(SEED.map((application) => application.company)).toEqual(['Acme', 'Globex', 'Initech'])
  })

  it('TST-009 renders the status as plain text, not as a control', () => {
    render(<App initialApplications={SEED} />)

    const list = screen.getByRole('region', { name: 'Applications' })
    const status = within(list).getAllByText('Pending')[0]

    // RVW-013: nothing inert may look clickable — no button/link role, no click handler,
    // no button semantics on the status cell.
    expect(within(list).queryAllByRole('button')).toHaveLength(0)
    expect(within(list).queryAllByRole('link')).toHaveLength(0)
    expect(status.getAttribute('role')).toBeNull()
    expect(status.getAttribute('onclick')).toBeNull()
    expect(status.getAttribute('tabindex')).toBeNull()
    expect(status.tagName).toBe('SPAN')
  })

  it('TST-009 reads the five chips as Pending 2 / Applied 1 / Interview 0 / Offer 0 / Total applications 3', () => {
    render(<App initialApplications={SEED} />)

    expect(textOf(chip('pending'))).toMatch(/^Pending 2$/)
    expect(textOf(chip('applied'))).toMatch(/^Applied 1$/)
    expect(textOf(chip('interview'))).toMatch(/^Interview 0$/)
    expect(textOf(chip('offer'))).toMatch(/^Offer 0$/)
    expect(textOf(chip('total'))).toMatch(/^Total applications 3$/)
  })

  it('TST-009 mutes the zero-count chips, emphasises Pending, and separates Total with a divider', () => {
    render(<App initialApplications={SEED} />)

    // RVW-011 — zero chips are muted, live chips are not.
    expect(chip('interview').getAttribute('data-muted')).toBe('true')
    expect(chip('offer').getAttribute('data-muted')).toBe('true')
    expect(chip('pending').getAttribute('data-muted')).toBe('false')
    expect(chip('applied').getAttribute('data-muted')).toBe('false')

    // Pending carries the stronger weight; the others do not.
    expect(chip('pending').getAttribute('data-emphasis')).toBe('true')
    expect(chip('applied').getAttribute('data-emphasis')).toBe('false')

    // Total sits after a divider, never among the four status chips.
    const separator = screen.getByRole('separator')
    expect(separator.nextElementSibling).toBe(chip('total'))
    expect(separator.previousElementSibling).toBe(chip('offer'))
  })

  it('TST-009 keeps the muted chip colour at or above the 4.5:1 contrast floor', () => {
    // RVW-011/RVW-014 — muted is a colour choice, never an opacity reduction, so the
    // contrast floor survives. Measured against the chip's own background.
    expect(contrastRatio(CHIP_PALETTE.mutedText, CHIP_PALETTE.background)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(CHIP_PALETTE.text, CHIP_PALETTE.background)).toBeGreaterThanOrEqual(4.5)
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
    expect(rows).toHaveLength(4)
    expect(textOf(rows[0])).toContain('Umbrella')
    expect(textOf(chip('pending'))).toMatch(/^Pending 3$/)
    expect(textOf(chip('total'))).toMatch(/^Total applications 4$/)
  })

  it('TST-009 shows five zero chips and the empty state when there is nothing to list', () => {
    render(<App />)

    expect(textOf(chip('pending'))).toMatch(/^Pending 0$/)
    expect(textOf(chip('applied'))).toMatch(/^Applied 0$/)
    expect(textOf(chip('interview'))).toMatch(/^Interview 0$/)
    expect(textOf(chip('offer'))).toMatch(/^Offer 0$/)
    expect(textOf(chip('total'))).toMatch(/^Total applications 0$/)

    const list = screen.getByRole('region', { name: 'Applications' })
    expect(within(list).queryAllByRole('listitem')).toHaveLength(0)
    expect(within(list).getByText('No applications yet — add your first one above.')).toBeTruthy()
  })
})
