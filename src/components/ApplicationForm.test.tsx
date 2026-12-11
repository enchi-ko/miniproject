import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { App } from '../App'

/**
 * TST-010 — A refused submission shows an inline error and keeps what was typed
 *
 * Validates: REQ-001 (AC2, AC4, AC5), DES-004, preview RVW-007/008/009/010
 * Components: `App` → `ApplicationForm`
 * Scenario: submit with company empty, role filled
 * Setup: Testing Library + jsdom
 * Steps:
 *   1. Type "Trainer" into Role, leave Company empty, press Add.
 *   2. Assert "Company is required" is rendered inside the form, associated with the
 *      Company input (`aria-describedby`), and no row was added.
 *   3. Assert Role still holds "Trainer".
 *   4. Type one character into Company; assert the message for Company is gone.
 * Expected: refusal is visible, non-destructive, and not sticky
 * Level: integration
 */
describe('TST-010 a refused submission is visible, non-destructive and not sticky', () => {
  it('TST-010 shows the inline error under Company, keeps both values, and clears on keystroke', () => {
    render(<App />)

    const form = screen.getByRole('form', { name: 'Add an application' })
    const companyInput = within(form).getByLabelText(/Company/)
    const roleInput = within(form).getByLabelText(/Role/)
    const addButton = within(form).getByRole('button', { name: 'Add' })

    // Step 1 — role filled, company left empty, submit.
    fireEvent.change(roleInput, { target: { value: 'Trainer' } })
    fireEvent.click(addButton)

    // Step 2 — the message is inside the form and bound to the Company input.
    const errorMessage = within(form).getByText('Company is required')
    expect(errorMessage).toBeTruthy()
    expect(errorMessage.getAttribute('role')).toBe('alert')
    expect(errorMessage.id).not.toBe('')

    const describedBy = (companyInput.getAttribute('aria-describedby') ?? '').split(' ')
    expect(describedBy).toContain(errorMessage.id)
    expect(companyInput.getAttribute('aria-invalid')).toBe('true')

    // The message sits above the Add button, as the preview requires (RVW-007).
    const FOLLOWING = 4 // Node.DOCUMENT_POSITION_FOLLOWING
    expect(errorMessage.compareDocumentPosition(addButton) & FOLLOWING).toBeTruthy()

    // RVW-072: the error is distinguishable from the hint without relying on colour
    // alone — the ⚠ glyph (decorative, aria-hidden) plus the weight carry the signal,
    // while the hint stays muted at default weight.
    const hint = within(form).getAllByText('up to 80 characters')[0]
    expect(errorMessage.querySelector('[aria-hidden="true"]')?.textContent).toBe('⚠')
    expect(getComputedStyle(errorMessage).fontWeight).toBe('500')
    // jsdom leaves an unset weight unresolved ('' rather than 400); the distinction that
    // matters is that the hint does not carry the error's 500.
    expect(getComputedStyle(hint).fontWeight).not.toBe('500')
    expect(getComputedStyle(errorMessage).color).not.toBe(getComputedStyle(hint).color)

    // No row was added: the applications region holds no row for the typed values.
    // (Rows themselves are TASK-003; this checks that nothing leaked in.)
    const list = screen.getByRole('region', { name: 'Applications' })
    expect(within(list).queryAllByRole('listitem')).toHaveLength(0)
    expect(within(list).queryByText('Trainer')).toBeNull()

    // Step 3 — the refused submission preserved both typed values.
    expect(roleInput).toHaveProperty('value', 'Trainer')
    expect(companyInput).toHaveProperty('value', '')

    // Step 4 — the message clears on the first keystroke in that field.
    fireEvent.change(companyInput, { target: { value: 'A' } })
    expect(within(form).queryByText('Company is required')).toBeNull()
    // RVW-025: validity is not asserted by `aria-invalid="false"` — the attribute is absent
    // until a refusal actually establishes it, and absent again once the message clears.
    expect(companyInput.getAttribute('aria-invalid')).toBeNull()
  })

  it('TST-010 leaves Role untouched when only Company is refused, and reports over-length text', () => {
    render(<App />)

    const form = screen.getByRole('form', { name: 'Add an application' })
    const companyInput = within(form).getByLabelText(/Company/)
    const roleInput = within(form).getByLabelText(/Role/)

    fireEvent.change(companyInput, { target: { value: 'a'.repeat(81) } })
    fireEvent.change(roleInput, { target: { value: 'Designer' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Add' }))

    expect(within(form).getByText('Company must be 80 characters or fewer')).toBeTruthy()
    expect(roleInput).toHaveProperty('value', 'Designer')
    expect(companyInput).toHaveProperty('value', 'a'.repeat(81))
  })
})

/**
 * TST-016 — An accepted submission clears both fields and announces the result
 *
 * Validates: REQ-001 (AC1, AC6, AC7), DES-004
 * Components: `App` → `ApplicationForm`
 * Given: company "Acme", role "Trainer"
 * When: she presses Add
 * Then: both fields are cleared, no error is shown, and the polite live region announces
 *       the accepted application; the next keystroke clears that announcement (RVW-075)
 * Level: integration
 */
describe('TST-016 an accepted submission clears both fields and announces it', () => {
  it('TST-016 accepts "Acme"/"Trainer", clears both inputs and announces the result', () => {
    render(<App />)

    const form = screen.getByRole('form', { name: 'Add an application' })
    const companyInput = within(form).getByLabelText(/Company/)
    const roleInput = within(form).getByLabelText(/Role/)

    fireEvent.change(companyInput, { target: { value: 'Acme' } })
    fireEvent.change(roleInput, { target: { value: 'Trainer' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Add' }))

    expect(companyInput).toHaveProperty('value', '')
    expect(roleInput).toHaveProperty('value', '')
    expect(within(form).queryByRole('alert')).toBeNull()

    // RVW-075: success is announced, not silent, in a polite live region.
    const announcement = screen.getByRole('status')
    expect(announcement.textContent).toBe('Added Acme — Trainer. Pending 1.')
  })

  it('TST-016 clears the announcement on the next edit', () => {
    render(<App />)

    const form = screen.getByRole('form', { name: 'Add an application' })
    const companyInput = within(form).getByLabelText(/Company/)

    fireEvent.change(companyInput, { target: { value: 'Acme' } })
    fireEvent.change(within(form).getByLabelText(/Role/), { target: { value: 'Trainer' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Add' }))

    expect(screen.getByRole('status').textContent).toContain('Added Acme')

    fireEvent.change(companyInput, { target: { value: 'A' } })
    expect(screen.getByRole('status').textContent).toBe('')
  })
})

/**
 * TST-018 — Labels and hint state the contract before the user fails
 *
 * Validates: REQ-001 (AC5), preview RVW-010/RVW-014
 * Components: `ApplicationForm`
 * Given: the rendered form
 * When: the user inspects the fields before typing
 * Then: both labels carry "(required)", a visible "up to 80 characters" hint is shown,
 *       no `maxLength` attribute is present, and `aria-required="true"` is set on both
 *       inputs (RVW-025)
 * Level: integration
 */
describe('TST-018 labels and hint state the contract before the user fails', () => {
  it('TST-018 labels both fields (required), shows the hint, marks them required, sets no maxLength', () => {
    render(<App />)

    const form = screen.getByRole('form', { name: 'Add an application' })
    const companyInput = within(form).getByLabelText(/Company/)
    const roleInput = within(form).getByLabelText(/Role/)

    expect(within(form).getAllByText('(required)')).toHaveLength(2)
    expect(within(form).getAllByText('up to 80 characters')).toHaveLength(2)
    expect(companyInput.hasAttribute('maxlength')).toBe(false)
    expect(roleInput.hasAttribute('maxlength')).toBe(false)
    expect(companyInput.getAttribute('aria-required')).toBe('true')
    expect(roleInput.getAttribute('aria-required')).toBe('true')
  })
})

/**
 * RVW-170 — The form refuses a bidi override through the domain predicate
 *
 * The rule itself is unit-tested in `src/domain/applications.bidi.test.ts`; this case is the
 * wiring half, because TASK-014's criterion is that the **form** refuses the character with
 * the same predicate the storage read path uses. A right-to-left override is invisible in
 * the rendered field, so the user cannot see what they submitted.
 * Level: integration
 */
describe('RVW-170 the form refuses a bidi override with an inline message', () => {
  it('RVW-170 refuses a company carrying U+202E and adds no row', () => {
    render(<App />)

    const form = screen.getByRole('form', { name: 'Add an application' })
    fireEvent.change(within(form).getByLabelText(/Company/), {
      target: { value: 'Acme\u202eCorp' },
    })
    fireEvent.change(within(form).getByLabelText(/Role/), { target: { value: 'Trainer' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Add' }))

    expect(
      within(form).getByText('Company must not contain invisible formatting characters'),
    ).toBeTruthy()

    const list = screen.getByRole('region', { name: 'Applications' })
    expect(within(list).queryAllByRole('listitem')).toHaveLength(0)
  })
})
