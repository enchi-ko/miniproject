import { describe, expect, it } from 'vitest'

import { validateDraft } from './applications'

/**
 * TST-004 — A whitespace-only field is treated as empty after trimming
 *
 * Validates: REQ-001 (AC4)
 * Scenario: company `"   "`, role `"Trainer"`
 * Given: — (pure function)
 * When: `validateDraft({ company: "   ", role: "Trainer" })`
 * Then: `ok: false`; refused with the same message as the empty case
 * Edge cases: `" Acme "` is accepted and stored trimmed as `"Acme"`; a tab/newline-only
 *             field is likewise refused
 * Level: unit
 */
describe('TST-004 whitespace is empty after trimming (REQ-001 AC4)', () => {
  it('TST-004 refuses a whitespace-only company with the empty-field message', () => {
    const result = validateDraft({ company: '   ', role: 'Trainer' })

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected the draft to be refused')
    expect(result.errors.company).toBe('Company is required')
  })

  it('TST-004 accepts a padded value and returns it trimmed', () => {
    const result = validateDraft({ company: ' Acme ', role: 'Trainer' })

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected the draft to be accepted')
    expect(result.value).toEqual({ company: 'Acme', role: 'Trainer' })
  })

  it('TST-004 refuses a tab/newline-only company', () => {
    const result = validateDraft({ company: '\t\n ', role: 'Trainer' })

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected the draft to be refused')
    expect(result.errors.company).toBe('Company is required')
  })

  it('TST-004 refuses a whitespace-only role with the empty-field message (RVW-046)', () => {
    const result = validateDraft({ company: 'Acme', role: '   ' })

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected the draft to be refused')
    expect(result.errors).toEqual({ role: 'Role is required' })
  })
})

/**
 * TST-005 — Over-length input is refused at the 80-character boundary
 *
 * Validates: REQ-001 (AC5)
 * Scenario: boundary at exactly 80 and 81 characters
 * Given: a company string of length 80, then one of length 81
 * When: `validateDraft` is called with each
 * Then: length 80 → accepted; length 81 → refused with the over-length message
 * Edge cases: length measured after trimming (79 characters plus surrounding spaces →
 *             accepted); multi-byte characters count as their string length
 * Level: unit
 */
describe('TST-005 the 80-character boundary (REQ-001 AC5)', () => {
  it('TST-005 accepts a company of exactly 80 characters', () => {
    const company = 'a'.repeat(80)

    const result = validateDraft({ company, role: 'Trainer' })

    expect(result.ok).toBe(true)
  })

  it('TST-005 refuses a company of 81 characters with the over-length message', () => {
    const company = 'a'.repeat(81)

    const result = validateDraft({ company, role: 'Trainer' })

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected the draft to be refused')
    expect(result.errors.company).toBe('Company must be 80 characters or fewer')
  })

  it('TST-005 measures the length after trimming (79 characters plus spaces)', () => {
    const company = `  ${'a'.repeat(79)}  `

    const result = validateDraft({ company, role: 'Trainer' })

    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected the draft to be accepted')
    expect(result.value.company).toBe('a'.repeat(79))
  })

  it('TST-005 counts string length, so 40 astral characters (80 code units) are accepted', () => {
    const company = '😀'.repeat(40)

    expect(company.length).toBe(80)

    const result = validateDraft({ company, role: 'Trainer' })

    expect(result.ok).toBe(true)
  })

  it('TST-005 counts string length, so 41 astral characters (82 code units) are refused', () => {
    const company = '😀'.repeat(41)

    expect(company.length).toBe(82)

    const result = validateDraft({ company, role: 'Trainer' })

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected the draft to be refused')
    expect(result.errors.company).toBe('Company must be 80 characters or fewer')
  })

  it('TST-005 accepts a role of exactly 80 characters (RVW-046)', () => {
    const result = validateDraft({ company: 'Acme', role: 'a'.repeat(80) })

    expect(result.ok).toBe(true)
  })

  it('TST-005 refuses a role of 81 characters with the role-specific message (RVW-046)', () => {
    const result = validateDraft({ company: 'Acme', role: 'a'.repeat(81) })

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected the draft to be refused')
    expect(result.errors).toEqual({ role: 'Role must be 80 characters or fewer' })
  })
})

/**
 * TST-008 — Human-readable field errors are produced per offending field
 *
 * Validates: REQ-001 (AC2, AC3, AC5)
 * Scenario: error message text is stable enough for the UI to render
 * Given: each refusal case
 * When: `validateDraft` returns `ok: false`
 * Then: messages read exactly "Company is required" / "Role is required" /
 *       "Company must be 80 characters or fewer" (same for Role)
 * Edge cases: a field with both problems (empty can't be over-length) reports one message,
 *             not two
 * Level: unit
 */
describe('TST-008 exact per-field messages (REQ-001 AC2, AC3, AC5)', () => {
  it('TST-008 reports "Company is required" for an empty company', () => {
    const result = validateDraft({ company: '', role: 'Trainer' })

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected the draft to be refused')
    expect(result.errors).toEqual({ company: 'Company is required' })
  })

  it('TST-008 reports "Role is required" for an empty role', () => {
    const result = validateDraft({ company: 'Acme', role: '' })

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected the draft to be refused')
    expect(result.errors).toEqual({ role: 'Role is required' })
  })

  it('TST-008 reports the over-length message for each field', () => {
    const longCompany = validateDraft({ company: 'a'.repeat(81), role: 'Trainer' })
    const longRole = validateDraft({ company: 'Acme', role: 'a'.repeat(81) })

    expect(longCompany.ok).toBe(false)
    expect(longRole.ok).toBe(false)
    if (longCompany.ok || longRole.ok) throw new Error('expected both drafts to be refused')
    expect(longCompany.errors).toEqual({ company: 'Company must be 80 characters or fewer' })
    expect(longRole.errors).toEqual({ role: 'Role must be 80 characters or fewer' })
  })

  it('TST-008 reports one message for an empty field, never two', () => {
    const result = validateDraft({ company: '', role: '' })

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('expected the draft to be refused')
    expect(result.errors).toEqual({
      company: 'Company is required',
      role: 'Role is required',
    })
    expect(Object.keys(result.errors)).toHaveLength(2)
  })
})
