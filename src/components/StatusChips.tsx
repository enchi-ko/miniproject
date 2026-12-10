import type { CSSProperties } from 'react'

import { countByStatus, STATUS_LABELS, STATUS_ORDER, type Application } from '../domain/applications'
import { theme } from '../styles/theme'

/**
 * Status chips (design Component Diagram, REQ-002 AC1/AC2).
 *
 * Five chips: the four statuses in `STATUS_ORDER`, then Total after a divider (RVW-011 —
 * so Total never reads as a fifth status). Every chip renders even at zero; zero chips are
 * muted. Counts come from `countByStatus` only — never from a second, stored copy (DES-003).
 *
 * Colours come from `theme` (RVW-097); the contrast floor is now asserted against the
 * **rendered** chips' computed colours (RVW-027/RVW-047), not against exported constants,
 * so a value changed here cannot pass a test that still reads an old copy.
 */
type StatusChipsProps = {
  /** The single array owned by App (Shared State); the counts are derived from it. */
  applications: readonly Application[]
}

export function StatusChips({ applications }: StatusChipsProps) {
  const counts = countByStatus(applications)

  return (
    <section aria-label="Status counts" style={chipRowStyle}>
      {STATUS_ORDER.map((status) => {
        const count = counts[status]
        const muted = count === 0
        // Pending gets slightly stronger weight: it is the status she acts on daily (RVW-011).
        const emphasised = status === 'pending'

        return (
          <span
            key={status}
            data-status={status}
            data-muted={muted ? 'true' : 'false'}
            data-emphasis={emphasised ? 'true' : 'false'}
            style={chipStyle(muted, emphasised)}
          >
            {STATUS_LABELS[status]} {count}
          </span>
        )
      })}

      {/* Decorative only (RVW-025): hidden from assistive technology, no separator role. */}
      <span aria-hidden="true" style={dividerStyle} />

      <span data-status="total" data-muted="false" data-emphasis="false" style={chipStyle(false, false)}>
        Total applications {counts.total}
      </span>
    </section>
  )
}

function chipStyle(muted: boolean, emphasised: boolean): CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'baseline',
    gap: theme.spacing.xs,
    padding: `${theme.spacing.xs} ${theme.spacing.md}`,
    borderRadius: theme.radiusPill,
    background: theme.surface,
    color: muted ? theme.mutedText : theme.text,
    fontWeight: emphasised ? 600 : 400,
    whiteSpace: 'nowrap',
  }
}

// The chip row wraps on narrow screens rather than scrolling horizontally (preview).
const chipRowStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing.md,
  margin: `${theme.spacing.xl} 0`,
}

const dividerStyle: CSSProperties = {
  alignSelf: 'stretch',
  width: '1px',
  background: theme.divider,
  margin: `0 ${theme.spacing.sm}`,
}
