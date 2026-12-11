/**
 * Framework-free domain module (DES-001 / DEC-006).
 *
 * Every rule of the app lives here: validation, adding and counting (and, from
 * sprint 2, advancing). This module imports nothing from `react` — a policy test
 * (TST-011) enforces that, and React components must never re-implement these
 * rules; they render and dispatch only.
 *
 * The descriptors below are the interface contract from
 * docs/sprints/sprint-01/design.md and docs/sprints/sprint-02/design.md. Validation, adding
 * and counting are sprint 1; `nextStatus` and `advanceApplication` are sprint 2 (TASK-004).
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

/**
 * The human-readable name of each status. Typed as `Record<Status, string>` so a
 * status added later cannot be rendered label-less — the compiler refuses.
 */
export const STATUS_LABELS: Record<Status, string> = Object.freeze({
  pending: 'Pending',
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
})

/** Shown when a stored status is outside the contract and carries no text to echo. */
export const UNKNOWN_STATUS_LABEL = 'Unknown'

/**
 * The label to render for a status value that may be outside the contract (RVW-052).
 *
 * The type says `Status`, but browser storage can hand back anything in sprint 2. An
 * own-property check keeps a value the label map does not describe (including
 * `__proto__`, which inherits instead of owning) from reading `undefined` into the DOM:
 * the raw value is shown, or `UNKNOWN_STATUS_LABEL` when there is nothing to show.
 */
export function labelFor(status: string): string {
  if (Object.hasOwn(STATUS_LABELS, status)) return STATUS_LABELS[status as Status]
  return status.trim().length > 0 ? status : UNKNOWN_STATUS_LABEL
}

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
  // RVW-170: a `Cf` character is invisible in the rendered string, so the stored name and
  // the announced one can disagree. Named as a rule, not as a technical category, because
  // the message is read by the person typing.
  companyFormat: 'Company must not contain invisible formatting characters',
  roleFormat: 'Role must not contain invisible formatting characters',
} as const

/**
 * Unicode general category `Cf` (format characters), as code-point ranges (RVW-170).
 *
 * `Cf` covers the bidi overrides and embeddings (U+202A–202E), the isolates
 * (U+2066–2069), zero-width characters (U+200B–U+200F, U+FEFF) and the remaining
 * invisible-formatting assignments in Unicode 15/16. A `Cf` character occupies no width,
 * so a field can render as one name while its value — and any later copy of it — reads as
 * another: a display-spoofing vector that survives every length and emptiness check.
 *
 * Ranges, not a regex: `no-control-regex` rejects the escaped forms, and a disable comment
 * would hide a real rule for one table. The table is written out rather than using
 * `\p{Cf}` so the exact policy is visible in review and does not move with a runtime's
 * Unicode version.
 */
const FORMAT_CHARACTER_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0x00ad, 0x00ad], // soft hyphen
  [0x0600, 0x0605],
  [0x061c, 0x061c],
  [0x06dd, 0x06dd],
  [0x070f, 0x070f],
  [0x0890, 0x0891],
  [0x08e2, 0x08e2],
  [0x180e, 0x180e],
  [0x200b, 0x200f], // zero-width space/joiners + LRM/RLM
  [0x202a, 0x202e], // bidi embeddings and overrides (LRE, RLE, PDF, LRO, RLO)
  [0x2060, 0x2064],
  [0x2066, 0x206f], // bidi isolates (LRI, RLI, FSI, PDI) + word joiner/invisible operators
  [0xfeff, 0xfeff], // zero-width no-break space (BOM)
  [0xfff9, 0xfffb],
  [0x110bd, 0x110bd],
  [0x110cd, 0x110cd],
  [0x13430, 0x1343f],
  [0x1bca0, 0x1bca3],
  [0x1d173, 0x1d17a],
  [0xe0001, 0xe0001],
  [0xe0020, 0xe007f],
]

/** Whether a string carries any `Cf` character (RVW-170). */
function hasFormatCharacter(value: string): boolean {
  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0
    for (const [first, last] of FORMAT_CHARACTER_RANGES) {
      if (codePoint >= first && codePoint <= last) return true
    }
  }
  return false
}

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
  // The bidi/format rule (RVW-170) is part of the same predicate the storage read path
  // calls, so one check closes both the form and a tampered blob.
  if (hasFormatCharacter(value)) {
    return field === 'company' ? MESSAGES.companyFormat : MESSAGES.roleFormat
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

/**
 * Derive the per-status counts and the grand total from the one list (DES-003).
 *
 * All four statuses are always present — zero included — plus `total`, the number of
 * **counted** entries: it is derived as the sum of the four counts (RVW-091), never read
 * from `list.length`, so the total can never account for a row no chip accounts for
 * (REQ-002 AC1/AC2/AC4). Nothing is stored: the counts are recomputed from the array on
 * every call, so no count can drift away from the rows it describes (AC4).
 *
 * Defensive (TST-007, DEC-008): an entry whose status is outside `STATUS_ORDER` is
 * skipped rather than counted under a fifth key, and is therefore excluded from `total`
 * too. Such a value can only arrive from browser storage, which drops such entries on
 * read in sprint 2; excluding it here keeps a tampered blob from breaking the invariant.
 */
export function countByStatus(list: readonly Application[]): StatusCounts {
  const counts: StatusCounts = {
    pending: 0,
    applied: 0,
    interview: 0,
    offer: 0,
    total: 0,
  }

  for (const application of list) {
    if (!STATUS_ORDER.includes(application.status)) continue
    counts[application.status] += 1
  }

  counts.total = counts.pending + counts.applied + counts.interview + counts.offer

  return counts
}

/**
 * The next status in the DEC-005 chain, or `null` at the terminal status (REQ-004 AC2).
 *
 * The table is derived from `STATUS_ORDER`, the one place the chain is written down, so
 * the two can never disagree: index = position in the chain. Exactly four mappings exist —
 * pending→applied, applied→interview, interview→offer, offer→null — and any value outside
 * the contract also yields `null`, which keeps a tampered storage value (sprint 2) from
 * producing a transition that has no meaning (TST-019).
 */
export function nextStatus(status: Status): Status | null {
  const index = STATUS_ORDER.indexOf(status)
  if (index === -1 || index === STATUS_ORDER.length - 1) return null
  return STATUS_ORDER[index + 1]
}

/**
 * Advance the application with `id` one step along the chain (REQ-004 AC4, DEC-011).
 *
 * **At most one entry changes — the first match.** Selecting by index, not by mapping over
 * the list, is load-bearing (RVW-116): `list.map(a => a.id === id ? advance(a) : a)` would
 * advance *every* duplicate and hand React duplicate keys, and a duplicate `id` can arrive
 * from browser storage in sprint 2. An unknown id, an entry already at `offer`, or an id
 * whose status is outside the contract returns the list's content unchanged (idempotent).
 * The input is never mutated.
 */
export function advanceApplication(list: readonly Application[], id: string): Application[] {
  const index = list.findIndex((application) => application.id === id)
  if (index === -1) return [...list]

  const next = nextStatus(list[index].status)
  if (next === null) return [...list]

  return list.map((application, position) =>
    position === index ? { ...application, status: next } : application,
  )
}
