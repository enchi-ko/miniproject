/**
 * Framework-free domain module (DES-001 / DEC-006).
 *
 * Every rule of the app lives here: validation, adding and counting (and, from
 * sprint 2, advancing). This module imports nothing from `react` — a policy test
 * (TST-011) enforces that, and React components must never re-implement these
 * rules; they render and dispatch only.
 *
 * The descriptors below are the interface contract from
 * docs/sprints/sprint-01/design.md. The function bodies are scaffold stubs
 * owned by TASK-002 and TASK-003; `nextStatus` belongs to sprint 2 (TASK-004).
 */

/** The four statuses of the application lifecycle (DES-002 / DEC-007). */
export type Status = 'pending' | 'applied' | 'interview' | 'offer'

/**
 * The chain order, expressed exactly once (DEC-007): index = position in the
 * chain fixed by DEC-005. Frozen so no component can reorder the chain at runtime.
 */
export const STATUS_ORDER: readonly Status[] = Object.freeze([
  'pending',
  'applied',
  'interview',
  'offer',
])

/** One recorded application (Data Model, design.md). */
export type Application = {
  id: string
  company: string
  role: string
  status: Status
}

/** Raw form text, before validation trims it. */
export type Draft = { company: string; role: string }

/** One human-readable message per offending field. */
export type FieldErrors = { company?: string; role?: string }

/** Result of validating raw field text. */
export type ValidationResult =
  | { ok: true; value: Draft }
  | { ok: false; errors: FieldErrors }

/** Result of appending an application to the list. */
export type AddResult =
  | { ok: true; list: Application[] }
  | { ok: false; errors: FieldErrors }

/** A count for all four statuses, zero included, plus the grand total. */
export type StatusCounts = Record<Status, number> & { total: number }

/** The 1–80 character bound on both trimmed fields (REQ-001 AC5, interface contract). */
export const MAX_FIELD_LENGTH = 80

/** The one message per refusal case, kept stable for the UI to render (TST-008). */
const MESSAGES = {
  companyRequired: 'Company is required',
  roleRequired: 'Role is required',
  companyTooLong: 'Company must be 80 characters or fewer',
  roleTooLong: 'Role must be 80 characters or fewer',
} as const

/**
 * The value a field is stored as: trimmed, so whitespace alone counts as empty
 * (REQ-001 AC4) and no untrimmed value ever escapes the domain.
 */
function trimmed(raw: string): string {
  return raw.trim()
}

/** One message per offending field, or `undefined` when the field is valid. */
function fieldError(field: 'company' | 'role', raw: string): string | undefined {
  const value = trimmed(raw)
  if (value.length === 0) {
    return field === 'company' ? MESSAGES.companyRequired : MESSAGES.roleRequired
  }
  if (value.length > MAX_FIELD_LENGTH) {
    return field === 'company' ? MESSAGES.companyTooLong : MESSAGES.roleTooLong
  }
  return undefined
}

/**
 * Trim, require and length-check both fields (REQ-001 AC2–AC5). An accepted result
 * carries the trimmed values ready to store; a refusal carries one message per
 * offending field and nothing else.
 */
export function validateDraft(draft: Draft): ValidationResult {
  const companyError = fieldError('company', draft.company)
  const roleError = fieldError('role', draft.role)

  if (companyError || roleError) {
    const errors: FieldErrors = {}
    if (companyError) errors.company = companyError
    if (roleError) errors.role = roleError
    return { ok: false, errors }
  }

  return { ok: true, value: { company: trimmed(draft.company), role: trimmed(draft.role) } }
}

/**
 * Append an accepted draft at the end of the list, always at status 'pending'
 * (REQ-001 AC1/AC6). The input list is never mutated; a refusal returns the
 * validation errors and leaves the list untouched (AC2–AC5).
 */
export function addApplication(
  list: readonly Application[],
  draft: Draft,
  id: string,
): AddResult {
  const validated = validateDraft(draft)
  if (!validated.ok) return validated

  return {
    ok: true,
    list: [
      ...list,
      {
        id,
        company: validated.value.company,
        role: validated.value.role,
        status: 'pending',
      },
    ],
  }
}

// TODO(TASK-003): derive counts from the single list, all four statuses plus
// total, never stored (DES-003, REQ-002 AC1/AC2/AC4).
export function countByStatus(_list: readonly Application[]): StatusCounts {
  throw new Error('countByStatus not implemented yet — TASK-003')
}

// TODO(TASK-004, sprint 2): nextStatus(status: Status): Status | null, returning
// null at 'offer' so Offer stays terminal (DEC-005).
