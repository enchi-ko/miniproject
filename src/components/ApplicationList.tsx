import { STATUS_LABELS, type Application } from '../domain/applications'

/**
 * Application list (design Component Diagram).
 *
 * Rows render company, role and status as **plain text** (RVW-013): linking an inert
 * element to a button look would promise an action sprint 1 does not have. Each row
 * reads the same `applications` array `App` owns — no copy, no stored counters.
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
              <span>{application.role}</span>
              {/* Plain text, not a control: no border, no pointer cursor, no hover, no click. */}
              <span style={statusStyle}>{STATUS_LABELS[application.status]}</span>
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
  gap: '0.75rem',
  alignItems: 'baseline',
  padding: '0.5rem 0',
  borderBottom: '1px solid #e4e7ec',
} as const

const companyStyle = { fontWeight: 500 } as const

const statusStyle = { color: '#475467' } as const
