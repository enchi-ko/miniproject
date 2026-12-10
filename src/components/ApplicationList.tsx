import { labelFor, type Application } from '../domain/applications'
import { theme } from '../styles/theme'

/**
 * Application list (design Component Diagram).
 *
 * Rows render company, role and status as **plain text** (RVW-013): linking an inert
 * element to a button look would promise an action sprint 1 does not have. Each row
 * reads the same `applications` array `App` owns — no copy, no stored counters.
 *
 * The status goes through the domain's `labelFor`, not a direct map read (RVW-052): a
 * status outside the contract (storage, sprint 2) renders its raw value or a fallback
 * instead of an empty cell, so a `__proto__` value cannot blank the page.
 */
type ApplicationListProps = {
  /** The single array owned by App (Shared State); read only here. */
  applications: readonly Application[]
}

// Newest first for display only (RVW-012). The domain array stays append-only, so the
// reversal happens on a shallow copy — the caller's array is never mutated or re-sorted.
export function ApplicationList({ applications }: ApplicationListProps) {
  const newestFirst = [...applications].reverse()

  return (
    <section aria-label="Applications">
      {newestFirst.length === 0 ? (
        <p>No applications yet — add your first one above.</p>
      ) : (
        <ul style={listStyle}>
          {newestFirst.map((application) => (
            <li key={application.id} style={rowStyle}>
              <span style={companyStyle}>{application.company}</span>
              {/* RVW-073: a long unbroken value wraps inside its column instead of overflowing. */}
              <span style={roleStyle}>{application.role}</span>
              {/* Plain text, not a control: no border, no pointer cursor, no hover, no click. */}
              <span style={statusStyle}>{labelFor(application.status)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const listStyle = { listStyle: 'none', margin: 0, padding: 0 } as const

const rowStyle = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr) auto',
  gap: theme.spacing.lg,
  alignItems: 'baseline',
  padding: `${theme.spacing.sm} 0`,
  borderBottom: `1px solid ${theme.rule}`,
} as const

const companyStyle = { fontWeight: 500, overflowWrap: 'anywhere' } as const

const roleStyle = { overflowWrap: 'anywhere' } as const

const statusStyle = { color: theme.mutedText } as const
