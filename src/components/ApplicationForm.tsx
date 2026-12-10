import { useId, useState, type FormEvent } from 'react'

import type { Draft, FieldErrors } from '../domain/applications'

/**
 * Application intake form (design Component Diagram, DES-004).
 *
 * The form owns only its raw text and the field errors; `App` owns the list and
 * calls `addApplication`, returning the per-field messages when the draft is
 * refused. A refusal leaves both typed values in place (RVW-009); acceptance clears
 * them. Each message clears on the first keystroke *in its own field* (RVW-008) —
 * nothing is validated while typing.
 */
type ApplicationFormProps = {
  /** Records the draft. Returns the per-field errors when it was refused, `null` when accepted. */
  onAdd: (draft: Draft) => FieldErrors | null
}

/** The same error map with one field's entry dropped — keeps it free of stale keys. */
function withoutField(errors: FieldErrors, field: keyof FieldErrors): FieldErrors {
  const next: FieldErrors = {}
  if (field !== 'company' && errors.company) next.company = errors.company
  if (field !== 'role' && errors.role) next.role = errors.role
  return next
}

export function ApplicationForm({ onAdd }: ApplicationFormProps) {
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
  // The `(required)` labels and the hint state both rules up front.

  return (
    <form aria-label="Add an application" onSubmit={handleSubmit}>
      <div>
        <label htmlFor={companyId}>
          Company <span>(required)</span>
        </label>
        <input
          id={companyId}
          name="company"
          type="text"
          autoComplete="organization"
          value={company}
          aria-invalid={errors.company ? 'true' : 'false'}
          aria-describedby={
            errors.company ? `${companyHintId} ${companyErrorId}` : companyHintId
          }
          onChange={(event) => {
            setCompany(event.target.value)
            if (errors.company) setErrors((current) => withoutField(current, 'company'))
          }}
        />
        <p id={companyHintId}>up to 80 characters</p>
        {errors.company ? (
          <p id={companyErrorId} role="alert">
            {errors.company}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor={roleId}>
          Role <span>(required)</span>
        </label>
        <input
          id={roleId}
          name="role"
          type="text"
          autoComplete="organization-title"
          value={role}
          aria-invalid={errors.role ? 'true' : 'false'}
          aria-describedby={errors.role ? `${roleHintId} ${roleErrorId}` : roleHintId}
          onChange={(event) => {
            setRole(event.target.value)
            if (errors.role) setErrors((current) => withoutField(current, 'role'))
          }}
        />
        <p id={roleHintId}>up to 80 characters</p>
        {errors.role ? (
          <p id={roleErrorId} role="alert">
            {errors.role}
          </p>
        ) : null}
      </div>

      <button type="submit">Add</button>
    </form>
  )
}
