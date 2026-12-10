import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { App } from '../App'

/**
 * TST-017 — The role branch refuses symmetrically to the company branch
 *
 * Validates: REQ-001 (AC3, AC4, AC5), DES-004, preview RVW-007/008/009
 * Components: `App` → `ApplicationForm`
 * Given: role `""`, then `"   "`, then 81 characters; company always valid
 * When: each is submitted
 * Then: each is refused with the Role-specific message under the Role field, values
 *       preserved, no row added, and the message clears on the first Role keystroke
 * Level: integration
 *
 * Extends the former unstyled mirror case (RVW-046): the whitespace and 80-boundary
 * branches of the role field are now exercised where the user meets them, not only in
 * `validateDraft`.
 */
describe('TST-017 the role branch refuses symmetrically to the company branch', () => {
  it('TST-017 refuses an empty Role, keeps both values, and clears on the Role keystroke', () => {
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
    // RVW-025: the valid field carries no validity claim at all.
    expect(companyInput.getAttribute('aria-invalid')).toBeNull()

    // Nothing was accepted: both typed values survive the refusal.
    expect(companyInput).toHaveProperty('value', 'Acme')
    expect(roleInput).toHaveProperty('value', '')
    const list = screen.getByRole('region', { name: 'Applications' })
    expect(within(list).queryAllByRole('listitem')).toHaveLength(0)

    fireEvent.change(roleInput, { target: { value: 'T' } })
    expect(within(form).queryByText('Role is required')).toBeNull()
    expect(roleInput.getAttribute('aria-invalid')).toBeNull()
  })

  it('TST-017 refuses a whitespace-only Role with the required message and adds no row', () => {
    render(<App />)

    const form = screen.getByRole('form', { name: 'Add an application' })
    const companyInput = within(form).getByLabelText(/Company/)
    const roleInput = within(form).getByLabelText(/Role/)

    fireEvent.change(companyInput, { target: { value: 'Acme' } })
    fireEvent.change(roleInput, { target: { value: '   ' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Add' }))

    const errorMessage = within(form).getByText('Role is required')
    expect((roleInput.getAttribute('aria-describedby') ?? '').split(' ')).toContain(errorMessage.id)
    expect(roleInput.getAttribute('aria-invalid')).toBe('true')
    expect(companyInput.getAttribute('aria-invalid')).toBeNull()
    expect(companyInput).toHaveProperty('value', 'Acme')
    expect(roleInput).toHaveProperty('value', '   ')
    const list = screen.getByRole('region', { name: 'Applications' })
    expect(within(list).queryAllByRole('listitem')).toHaveLength(0)
  })

  it('TST-017 refuses an 81-character Role with the over-length message and adds no row', () => {
    render(<App />)

    const form = screen.getByRole('form', { name: 'Add an application' })
    const companyInput = within(form).getByLabelText(/Company/)
    const roleInput = within(form).getByLabelText(/Role/)

    fireEvent.change(companyInput, { target: { value: 'Acme' } })
    fireEvent.change(roleInput, { target: { value: 'a'.repeat(81) } })
    fireEvent.click(within(form).getByRole('button', { name: 'Add' }))

    expect(within(form).getByText('Role must be 80 characters or fewer')).toBeTruthy()
    expect(roleInput).toHaveProperty('value', 'a'.repeat(81))
    const list = screen.getByRole('region', { name: 'Applications' })
    expect(within(list).queryAllByRole('listitem')).toHaveLength(0)
  })
})
