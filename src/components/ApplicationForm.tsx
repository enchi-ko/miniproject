import { useId, useState, type CSSProperties, type FormEvent } from 'react'

import { MAX_FIELD_LENGTH, type Draft, type FieldErrors } from '../domain/applications'
import { theme } from '../styles/theme'

/**
 * Application intake form (design Component Diagram, DES-004).
 *
 * The form owns only its raw text and the field errors; `App` owns the list and
 * calls `addApplication`, returning the per-field messages when the draft is
 * refused. A refusal leaves both typed values in place (RVW-009); acceptance clears
 * them. Each message clears on the first keystroke *in its own field* (RVW-008) —
 * nothing is validated while typing.
 *
 * `onEdit` is called on the first keystroke of either field, so `App` can clear the
 * previous acceptance announcement (RVW-075): the live region describes the last
 * submission, and editing starts a new one.
 */
type ApplicationFormProps = {
  /** Records the draft. Returns the per-field errors when it was refused, `null` when accepted. */
  onAdd: (draft: Draft) => FieldErrors | null
  /** Called when either field changes — lets the owner clear a stale announcement. */
  onEdit?: () => void
}

/** The same error map with one field's entry dropped — keeps it free of stale keys. */
function withoutField(errors: FieldErrors, field: keyof FieldErrors): FieldErrors {
  const next: FieldErrors = {}
  if (field !== 'company' && errors.company) next.company = errors.company
  if (field !== 'role' && errors.role) next.role = errors.role
  return next
}

export function ApplicationForm({ onAdd, onEdit }: ApplicationFormProps) {
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})

  const companyId = useId()
  const roleId = useId()
  const companyHintId = `${companyId}-hint`
  const roleHintId = `${roleId}-hint`
  const companyErrorId = `${companyId}-error`
  const roleErrorId = `${roleId}-error`

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const refusal = onAdd({ company, role })
    if (refusal) {
      setErrors(refusal)
      return
    }
    setCompany('')
    setRole('')
    setErrors({})
  }

  // `maxLength` is deliberately absent (RVW-010): an over-long paste is refused
  // visibly by the domain rule rather than silently truncated by the browser.
  // The `(required)` labels and the hint state both rules up front. The hint
  // interpolates `MAX_FIELD_LENGTH` (RVW-024); the refusal messages keep the numeral
  // spelled out because their exact wording is asserted as user-facing copy (TST-008) —
  // that duplication is intentional and lives behind `MESSAGES` in the domain module.

  return (
    <form aria-label="Add an application" onSubmit={handleSubmit} style={formStyle}>
      <div style={fieldsRowStyle}>
        <div style={fieldStyle}>
          <label htmlFor={companyId} style={labelStyle}>
            Company <span style={requiredStyle}>(required)</span>
          </label>
          <input
            id={companyId}
            name="company"
            type="text"
            autoComplete="organization"
            value={company}
            aria-required="true"
            aria-invalid={errors.company ? true : undefined}
            aria-describedby={
              errors.company ? `${companyHintId} ${companyErrorId}` : companyHintId
            }
            style={inputStyle}
            onChange={(event) => {
              onEdit?.()
              setCompany(event.target.value)
              if (errors.company) setErrors((current) => withoutField(current, 'company'))
            }}
          />
          <p id={companyHintId} style={hintStyle}>
            up to {MAX_FIELD_LENGTH} characters
          </p>
          {errors.company ? (
            <p id={companyErrorId} role="alert" style={errorStyle}>
              <span aria-hidden="true">⚠</span> {errors.company}
            </p>
          ) : null}
        </div>

        <div style={fieldStyle}>
          <label htmlFor={roleId} style={labelStyle}>
            Role <span style={requiredStyle}>(required)</span>
          </label>
          <input
            id={roleId}
            name="role"
            type="text"
            autoComplete="organization-title"
            value={role}
            aria-required="true"
            aria-invalid={errors.role ? true : undefined}
            aria-describedby={errors.role ? `${roleHintId} ${roleErrorId}` : roleHintId}
            style={inputStyle}
            onChange={(event) => {
              onEdit?.()
              setRole(event.target.value)
              if (errors.role) setErrors((current) => withoutField(current, 'role'))
            }}
          />
          <p id={roleHintId} style={hintStyle}>
            up to {MAX_FIELD_LENGTH} characters
          </p>
          {errors.role ? (
            <p id={roleErrorId} role="alert" style={errorStyle}>
              <span aria-hidden="true">⚠</span> {errors.role}
            </p>
          ) : null}
        </div>
      </div>

      <div style={actionsStyle}>
        <button type="submit" style={buttonStyle}>
          Add
        </button>
      </div>
    </form>
  )
}

const formStyle = { display: 'grid', gap: theme.spacing.xl } as const

// Two equal columns at normal width. `auto-fit` + a minimum track is the inline-style
// form of "grid `1fr 1fr`, wrap on narrow": each field takes a full row once the form is
// narrower than ~24rem, because two 12rem tracks no longer fit side by side.
const fieldsRowStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(12rem, 1fr))',
  gap: theme.spacing.xl,
} as const

// Label, input, hint and error form one vertical rhythm; the error adds its own top margin.
const fieldStyle = {
  display: 'grid',
  alignContent: 'start',
  gap: theme.spacing.sm,
} as const

const labelStyle = { fontWeight: 500 } as const

const requiredStyle = { fontWeight: 400, color: theme.mutedText } as const

const inputStyle: CSSProperties = {
  width: '100%',
  padding: theme.spacing.md,
  border: `1px solid ${theme.divider}`,
  borderRadius: '4px',
  font: 'inherit',
}

// The hint is muted and at default weight; the error below deliberately differs (RVW-072).
const hintStyle = { margin: 0, color: theme.mutedText, fontSize: '0.875rem' } as const

// The error carries three signals, not colour alone: the ⚠ glyph (decorative, so the
// message text itself stays the accessible content), the weight and the top margin.
const errorStyle = {
  margin: `${theme.spacing.sm} 0 0`,
  color: theme.error,
  fontWeight: 500,
  fontSize: '0.875rem',
} as const

// The primary action sits on its own row, right-aligned (RVW-097).
const actionsStyle = { display: 'flex', justifyContent: 'flex-end' } as const

const buttonStyle = {
  padding: `${theme.spacing.md} ${theme.spacing.xl}`,
  borderRadius: '4px',
  font: 'inherit',
  cursor: 'pointer',
} as const
