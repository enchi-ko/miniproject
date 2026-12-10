import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { App } from '../App'

/**
 * Mirror case of TST-010 (ROLE-001 "inline error under the offending field",
 * DES-004, preview RVW-007/008/009) — the refusal path is symmetric: an empty Role
 * shows its message under Role and keeps both typed values.
 *
 * No TST id is assigned to this test in test-strategy.md; it is written with the code
 * to cover the role branch of the same acceptance test.
 *
 * Given: company "Acme", role ""
 * When: she presses Add
 * Then: "Role is required" sits under Role inside the form, Company keeps "Acme",
 *       and the message clears on the first keystroke in Role
 * Level: integration
 */
describe('ApplicationForm refuses an empty Role with the same contract as an empty Company', () => {
  it('shows the error under Role, keeps both values, and clears on the Role keystroke', () => {
    render(<App />)

    const form = screen.getByRole('form', { name: 'Add an application' })
    const companyInput = within(form).getByLabelText(/Company/)
    const roleInput = within(form).getByLabelText(/Role/)

    fireEvent.change(companyInput, { target: { value: 'Acme' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Add' }))

    const errorMessage = within(form).getByText('Role is required')
    expect(errorMessage.getAttribute('role')).toBe('alert')
    expect((roleInput.getAttribute('aria-describedby') ?? '').split(' ')).toContain(
      errorMessage.id,
    )
    expect(roleInput.getAttribute('aria-invalid')).toBe('true')
    expect(companyInput.getAttribute('aria-invalid')).toBe('false')

    // Nothing was accepted: both typed values survive the refusal.
    expect(companyInput).toHaveProperty('value', 'Acme')
    expect(roleInput).toHaveProperty('value', '')

    fireEvent.change(roleInput, { target: { value: 'T' } })
    expect(within(form).queryByText('Role is required')).toBeNull()
    expect(roleInput.getAttribute('aria-invalid')).toBe('false')
  })
})
