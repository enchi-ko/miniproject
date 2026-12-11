import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { App } from '../App'
import type { Application } from '../domain/applications'
import { theme } from '../styles/theme'

/**
 * TASK-004 acceptance tests — the advance control (REQ-004, DES-006, preview RVW-120..126).
 *
 * Each `it` carries its TST id in the name; the Given/When/Then above it is copied from
 * `docs/sprints/sprint-02/test-strategy.md` so the executed check and the declared scenario
 * cannot drift apart. Everything is exercised through the rendered `App`, because the
 * advance path is exactly where the domain rule and the UI meet.
 */

/** The rendered rows, newest first, inside the applications region. */
function rows(): HTMLElement[] {
  const list = screen.getByRole('region', { name: 'Applications' })
  return within(list).getAllByRole('listitem')
}

/** Collapse whitespace so "Pending 2" reads the same however JSX spaced it. */
function textOf(element: HTMLElement): string {
  return (element.textContent ?? '').replace(/\s+/g, ' ').trim()
}

/** The chip for one status (or the Total chip) inside the counts region. */
function chip(status: string): HTMLElement {
  const region = screen.getByRole('region', { name: 'Status counts' })
  const element = region.querySelector<HTMLElement>(`[data-status="${status}"]`)
  if (!element) throw new Error(`no chip rendered for status "${status}"`)
  return element
}

/** Create an application through the real form (REQ-001 AC1), not through the seed prop. */
function addViaForm(company: string, role: string): void {
  const form = screen.getByRole('form', { name: 'Add an application' })
  fireEvent.change(within(form).getByLabelText(/Company/), { target: { value: company } })
  fireEvent.change(within(form).getByLabelText(/Role/), { target: { value: role } })
  fireEvent.click(within(form).getByRole('button', { name: 'Add' }))
}

/** One row at a given status, for the scenarios that start mid-chain. */
function at(status: Application['status']): Application {
  return { id: `seed-${status}`, company: 'Acme', role: 'Trainer', status }
}

/**
 * TST-029 — Activating the control advances the row and the chips
 *
 * Validates: REQ-004 (AC1, AC5)
 * Given: `App` rendered with **no seed prop**; 3 applications created **through the form**
 *        and one advanced via its control (this also discharges REQ-002 AC1's end-to-end
 *        debt, RVW-133)
 * When: Acme's advance control is activated
 * Then: Acme shows Applied; the chips read Pending 1 / Applied 2 / Interview 0 / Offer 0 /
 *       Total applications 3; the two untouched rows keep their text, status and rendered
 *       position (position is a render property, so only the integration level can assert
 *       it — RVW-132)
 * Level: integration
 */
describe('TST-029 activating the control advances the row and the chips', () => {
  it('TST-029 advances Acme Pending → Applied and recounts the five chips', () => {
    render(<App />)

    addViaForm('Acme', 'Trainer')
    addViaForm('Globex', 'Analyst')
    addViaForm('Initech', 'Designer')

    // Establish the Given state of REQ-004 AC1 / TST-029 — a 3-application list with
    // 2 Pending and 1 Applied — before Acme is the one advanced. The form alone can only
    // create Pending rows (REQ-001 AC1), so Globex is advanced first.
    fireEvent.click(screen.getByRole('button', { name: 'Advance Globex from Pending to Applied' }))
    expect(textOf(chip('pending'))).toBe('Pending 2')
    expect(textOf(chip('applied'))).toBe('Applied 1')

    // Newest-first: Initech, Globex, Acme (RVW-012).
    const before = rows()
    expect(before).toHaveLength(3)
    expect(textOf(before[0])).toContain('Initech')
    expect(textOf(before[1])).toContain('Globex')
    expect(textOf(before[2])).toContain('Acme')
    const untouchedBefore = before.slice(0, 2).map(textOf)

    // The control's accessible name identifies both the application and the target.
    fireEvent.click(screen.getByRole('button', { name: 'Advance Acme from Pending to Applied' }))

    // The chips recompute from the one array — no stored counter (REQ-002 AC4/AC5).
    expect(textOf(chip('pending'))).toBe('Pending 1')
    expect(textOf(chip('applied'))).toBe('Applied 2')
    expect(textOf(chip('interview'))).toBe('Interview 0')
    expect(textOf(chip('offer'))).toBe('Offer 0')
    expect(textOf(chip('total'))).toBe('Total applications 3')

    const after = rows()
    expect(after).toHaveLength(3)

    // Untouched rows keep their text, status and rendered position: Initech stays Pending,
    // Globex (already advanced to establish the Given) stays Applied.
    expect(after.slice(0, 2).map(textOf)).toEqual(untouchedBefore)
    expect(textOf(after[0])).toContain('Pending')
    expect(textOf(after[1])).toContain('Applied')

    // Acme is Applied now, and its control targets the next status.
    expect(textOf(after[2])).toContain('Acme')
    expect(textOf(after[2])).toContain('Applied')
    expect(
      within(after[2]).getByRole('button', { name: 'Advance Acme from Applied to Interview' }),
    ).toBeTruthy()
  })
})

/**
 * TST-030 — The full chain reaches Offer, and Offer exposes no control
 *
 * Validates: REQ-004 (AC3)
 * Given: an application at Pending
 * When: its control is activated three times
 * Then: it reaches Offer; after that the row renders **no button** (assert the absence of an
 *       advance control and that the status text remains — REQ-002 AC3)
 * Level: integration
 */
describe('TST-030 the full chain reaches Offer and Offer exposes no control', () => {
  it('TST-030 walks Pending → Applied → Interview → Offer and then renders no advance control', () => {
    render(<App initialApplications={[at('pending')]} />)

    fireEvent.click(screen.getByRole('button', { name: 'Advance Acme from Pending to Applied' }))
    expect(
      screen.getByRole('button', { name: 'Advance Acme from Applied to Interview' }),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Advance Acme from Applied to Interview' }))
    expect(
      screen.getByRole('button', { name: 'Advance Acme from Interview to Offer' }),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Advance Acme from Interview to Offer' }))

    const row = rows()[0]

    // Absence, not a disabled or no-op control (DES-006): nothing to activate at all.
    expect(within(row).queryAllByRole('button')).toHaveLength(0)
    expect(row.querySelector('button, [role="button"], [aria-disabled]')).toBeNull()

    // The status itself is still readable — plain text now, not an empty cell.
    expect(textOf(row)).toContain('Offer')
    expect(textOf(chip('offer'))).toBe('Offer 1')
    expect(textOf(chip('interview'))).toBe('Interview 0')
  })
})

/**
 * TST-031 — The control is keyboard-operable with an informative name
 *
 * Validates: REQ-004 (AC6)
 * Given: the rendered list
 * When: tabbing to a control and activating with Enter (and separately Space)
 * Then: `document.activeElement` is the control, its accessible name contains the company
 *       and the target status, and a focus indicator is **observable in jsdom** — the
 *       component sets an inline `outline` on focus, asserted via `style.outline` (jsdom
 *       applies no `:focus-visible` cascade, so a stylesheet-only indicator would overclaim —
 *       RVW-135). Visual confirmation stays in the browser campaign
 * Level: integration
 */
describe('TST-031 the control is keyboard-operable with an informative name', () => {
  it('TST-031 takes focus, carries company + target status in its name, and shows an inline focus outline', () => {
    render(<App initialApplications={[at('pending')]} />)

    const control = screen.getByRole('button', { name: 'Advance Acme from Pending to Applied' })

    // Reachable by Tab: it is a native button and therefore in the tab order (`tabIndex 0`),
    // not a div with a JavaScript key handler.
    expect(control.tagName).toBe('BUTTON')
    expect(control.tabIndex).toBe(0)

    // Focus lands on the control.
    act(() => {
      control.focus()
    })
    expect(document.activeElement).toBe(control)

    // The accessible name names the application and the target status.
    const accessibleName = control.getAttribute('aria-label') ?? ''
    expect(accessibleName).toContain('Acme')
    expect(accessibleName).toContain('Applied')

    // Label-in-name (RVW-120): the visible label is a contiguous substring of the name.
    expect(accessibleName).toContain(textOf(control))
    expect(textOf(control)).toBe('Pending to Applied')

    // The focus ring is an inline outline, so jsdom can observe it (RVW-135).
    expect(control.style.outline).not.toBe('')
    expect(control.style.outline).not.toBe('none')
  })

  it('TST-031 is a native button, so Enter and Space activate it (jsdom cannot synthesise key activation)', () => {
    render(<App initialApplications={[at('pending')]} />)

    const control = screen.getByRole('button', { name: 'Advance Acme from Pending to Applied' })

    // A native <button type="button"> maps both Enter and Space to `click` in a real browser.
    // jsdom implements no such default action for key events, so a keydown-driven assertion
    // here would test jsdom rather than the app; the native semantics plus the click path
    // below are what can be observed honestly. The browser check stays in the campaign.
    expect(control.tagName).toBe('BUTTON')
    expect(control.getAttribute('type')).toBe('button')

    fireEvent.click(control)
    expect(
      screen.getByRole('button', { name: 'Advance Acme from Applied to Interview' }),
    ).toBeTruthy()
  })
})

/**
 * TST-032 — Focus lands on the row after Interview → Offer
 *
 * Validates: REQ-004 (AC7), RVW-126
 * Given: an application at Interview, with its control focused
 * When: the control is activated
 * Then: the row (`li[tabindex="-1"]`) **is** `document.activeElement` — not `document.body` —
 *       and the row's inline focus `outline` is set (same jsdom mechanism as TST-031,
 *       RVW-135); visual confirmation in the browser campaign
 * Level: integration
 */
describe('TST-032 focus lands on the row after Interview → Offer', () => {
  it('TST-032 moves focus to the row and shows the row focus outline', () => {
    render(<App initialApplications={[at('interview')]} />)

    const control = screen.getByRole('button', { name: 'Advance Acme from Interview to Offer' })
    act(() => {
      control.focus()
    })
    expect(document.activeElement).toBe(control)

    fireEvent.click(control)

    const row = rows()[0]
    expect(row.getAttribute('tabindex')).toBe('-1')

    // The focused button unmounted; focus must not fall to <body> (RVW-126).
    expect(document.activeElement).not.toBe(document.body)
    expect(document.activeElement).toBe(row)

    // The row shows where the user is, observable as an inline outline.
    expect(row.style.outline).not.toBe('')
    expect(row.style.outline).not.toBe('none')
  })
})

/**
 * TST-036 — An advanced row is announced
 *
 * Validates: REQ-004 (AC1) — announcement behaviour is pinned by TASK-004 and preview
 *           RVW-124, not by AC1 itself
 * Given: the live region from sprint 1
 * When: an advance succeeds
 * Then: the region contains "Acme advanced to Applied" and the new pending count
 * Level: integration
 */
describe('TST-036 an advanced row is announced', () => {
  it('TST-036 announces the advance and the new pending count in the existing live region', () => {
    render(
      <App
        initialApplications={[
          { id: 'a', company: 'Acme', role: 'Trainer', status: 'pending' },
          { id: 'b', company: 'Globex', role: 'Analyst', status: 'pending' },
          { id: 'c', company: 'Initech', role: 'Designer', status: 'pending' },
        ]}
      />,
    )

    const region = screen.getByRole('status')
    expect(textOf(region)).toBe('')

    fireEvent.click(screen.getByRole('button', { name: 'Advance Acme from Pending to Applied' }))

    // Pinned to the preview's exact wording (RVW-124): the row's new status and the count
    // she is checking, in the region that already announced additions (RVW-075).
    expect(textOf(region)).toBe('Acme advanced to Applied. Pending 2.')

    // The announcement agrees with the chips it quotes.
    expect(textOf(chip('pending'))).toBe('Pending 2')
  })
})

/**
 * TST-052 / RVW-121 — Two visual grammars: the control is a bordered button, the chips stay
 * inert pills
 *
 * The gap was stated in the preview so it could not converge into "five inert pills and N
 * confusing ones": the advance control is bordered in `theme.text`, has a pointer cursor, a
 * hover background and a focus ring (TST-031), while a chip has none of those.
 *
 * Register note (RVW-159, reconciled at sprint-3 PRODUCE): this test pins the **state** the
 * component drives from `mouseenter`/`mouseleave`, not a CSS `:hover` rule. jsdom applies no
 * `:hover` cascade, so a stylesheet-only hover affordance would be unobservable here; the
 * visual confirmation stays in the browser campaign. The id was missing until sprint 3, which
 * is why the register carried an untagged test.
 * Level: integration
 */
describe('TST-052 the advance control and the chips keep two visual grammars', () => {
  it('TST-052 styles the control as a bordered theme.text button and leaves the chips inert', () => {
    render(<App initialApplications={[at('pending')]} />)

    const control = screen.getByRole('button', { name: 'Advance Acme from Pending to Applied' })
    const controlStyle = getComputedStyle(control)

    // Bordered, in the body text colour — not the muted status colour.
    expect(controlStyle.borderStyle).toBe('solid')
    expect(controlStyle.borderColor).not.toBe('')
    expect(controlStyle.color).toBe(getComputedStyle(chip('pending')).color)
    expect(controlStyle.cursor).toBe('pointer')

    // Inline styles cannot express :hover, so the component drives it from state.
    const restingBackground = controlStyle.backgroundColor
    fireEvent.mouseEnter(control)
    expect(getComputedStyle(control).backgroundColor).not.toBe(restingBackground)
    fireEvent.mouseLeave(control)
    expect(getComputedStyle(control).backgroundColor).toBe(restingBackground)

    // A chip is a pill: no pointer cursor and no hover response.
    const pendingChip = chip('pending')
    expect(getComputedStyle(pendingChip).cursor).not.toBe('pointer')
    const chipBackground = getComputedStyle(pendingChip).backgroundColor
    fireEvent.mouseEnter(pendingChip)
    expect(getComputedStyle(pendingChip).backgroundColor).toBe(chipBackground)

    // The two shapes are distinct by construction, not by accident (RVW-121).
    expect(theme.radiusControl).not.toBe(theme.radiusPill)
  })
})
