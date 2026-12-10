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

// TODO(TASK-002): implement trim + required + 1–80 character validation
// (REQ-001 AC2–AC5) and the stable messages from TST-008.
export function validateDraft(_draft: Draft): ValidationResult {
  throw new Error('validateDraft not implemented yet — TASK-002')
}

// TODO(TASK-002): implement append-at-the-end with status 'pending', refusing
// without mutating the list when validation fails (REQ-001 AC1/AC2/AC6).
export function addApplication(
  _list: readonly Application[],
  _draft: Draft,
  _id: string,
): AddResult {
  throw new Error('addApplication not implemented yet — TASK-002')
}

// TODO(TASK-003): derive counts from the single list, all four statuses plus
// total, never stored (DES-003, REQ-002 AC1/AC2/AC4).
export function countByStatus(_list: readonly Application[]): StatusCounts {
  throw new Error('countByStatus not implemented yet — TASK-003')
}

// TODO(TASK-004, sprint 2): nextStatus(status: Status): Status | null, returning
// null at 'offer' so Offer stays terminal (DEC-005).
