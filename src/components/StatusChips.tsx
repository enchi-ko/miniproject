import type { CSSProperties } from 'react'

import { countByStatus, STATUS_LABELS, STATUS_ORDER, type Application } from '../domain/applications'

/**
 * Status chips (design Component Diagram, REQ-002 AC1/AC2).
 *
 * Five chips: the four statuses in `STATUS_ORDER`, then Total after a divider (RVW-011 —
 * so Total never reads as a fifth status). Every chip renders even at zero; zero chips are
 * muted. Counts come from `countByStatus` only — never from a second, stored copy (DES-003).
 */
type StatusChipsProps = {
  /** The single array owned by App (Shared State); the counts are derived from it. */
  applications: readonly Application[]
}

/**
 * Chip colours, exported so the contrast floor can be asserted in a test (RVW-014).
 *
 * Muting is a colour change, never `opacity`: `mutedText` on `background` measures 5.25:1,
 * above the 4.5:1 floor, while plain `text` measures far higher.
 */
export const CHIP_PALETTE = {
  background: '#f2f4f7',
  text: '#1f2328',
  mutedText: '#5f6673',
} as const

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

      <span role="separator" aria-orientation="vertical" style={dividerStyle} />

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
    gap: '0.25rem',
    padding: '0.15rem 0.55rem',
    borderRadius: '999px',
    background: CHIP_PALETTE.background,
    color: muted ? CHIP_PALETTE.mutedText : CHIP_PALETTE.text,
    fontWeight: emphasised ? 600 : 400,
    whiteSpace: 'nowrap',
  }
}

// The chip row wraps on narrow screens rather than scrolling horizontally (preview).
const chipRowStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '0.5rem',
  margin: '1rem 0',
}

const dividerStyle: CSSProperties = {
  alignSelf: 'stretch',
  width: '1px',
  background: '#c9d0da',
  margin: '0 0.35rem',
}
