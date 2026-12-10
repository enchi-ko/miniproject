import { useEffect, useRef, useState, type CSSProperties } from 'react'

import { labelFor, nextStatus, type Application } from '../domain/applications'
import { theme } from '../styles/theme'

/**
 * Application list (design Component Diagram).
 *
 * Rows render company, role and status. From sprint 2 the status itself is the **advance
 * control** (DES-006): a real `<button>` whose accessible name is "Advance <company> from
 * <status> to <next status>", so the visible label stays scannable and is a contiguous
 * substring of the accessible name (RVW-120). The visible label is built as React text and
 * the accessible name as one React attribute — never composed markup (RVW-115). At `offer`
 * the row renders **plain text** instead: absence is honest, a control that does nothing is
 * not (REQ-004 AC3).
 *
 * The component only *dispatches* the advance (`onAdvance`); `App` calls the domain's
 * `advanceApplication`. No component re-implements the rule (DES-001). `nextStatus` is read
 * here only to decide what to render.
 *
 * The status goes through the domain's `labelFor`, not a direct map read (RVW-052): a
 * status outside the contract (storage, sprint 2) renders its raw value or a fallback
 * instead of an empty cell, and gets no advance control because `nextStatus` yields `null`.
 *
 * Each row reads the same `applications` array `App` owns — no copy, no stored counters.
 */
type ApplicationListProps = {
  /** The single array owned by App (Shared State); read only here. */
  applications: readonly Application[]
  /** Dispatches the advance to the domain. App owns the call (DES-001). */
  onAdvance?: (id: string) => void
}

// Newest first for display only (RVW-012). The domain array stays append-only, so the
// reversal happens on a shallow copy — the caller's array is never mutated or re-sorted.
export function ApplicationList({ applications, onAdvance }: ApplicationListProps) {
  const newestFirst = [...applications].reverse()

  // Inline styles cannot express :hover or :focus-visible, so the control's hover and
  // focus states are component state. The focus indicator is also what jsdom can observe
  // (RVW-135).
  const [hoveredControlId, setHoveredControlId] = useState<string | null>(null)
  const [focusedControlId, setFocusedControlId] = useState<string | null>(null)

  // The row that must take focus after Interview → Offer. The activated button unmounts in
  // that transition, so an unfocusable row would silently drop focus to <body> (RVW-126).
  const [focusedRowId, setFocusedRowId] = useState<string | null>(null)
  const rowElements = useRef(new Map<string, HTMLLIElement>())

  useEffect(() => {
    // Both state updates (this flag and App's applications) come from the same click and are
    // batched into one commit, so the row is already at `offer` when this effect runs.
    if (focusedRowId === null) return
    rowElements.current.get(focusedRowId)?.focus()
  }, [focusedRowId])

  const handleAdvance = (application: Application) => {
    // Only the terminal transition removes the control that was activated. Using the
    // domain's own table keeps this decision out of the component's hands.
    if (nextStatus(application.status) === 'offer') setFocusedRowId(application.id)
    onAdvance?.(application.id)
  }

  return (
    <section aria-label="Applications">
      {newestFirst.length === 0 ? (
        <p>No applications yet — add your first one above.</p>
      ) : (
        <ul style={listStyle}>
          {newestFirst.map((application) => {
            const next = nextStatus(application.status)
            const rowFocused = focusedRowId === application.id

            return (
              <li
                key={application.id}
                ref={(element) => {
                  if (element) {
                    rowElements.current.set(application.id, element)
                  } else {
                    rowElements.current.delete(application.id)
                  }
                }}
                tabIndex={-1}
                style={rowFocused ? { ...rowStyle, ...rowFocusStyle } : rowStyle}
                onBlur={() => {
                  // The row is a focus *target*, not a tab stop: once focus leaves, the
                  // indicator goes with it.
                  setFocusedRowId((current) => (current === application.id ? null : current))
                }}
              >
                <span style={companyStyle}>{application.company}</span>
                {/* RVW-073: a long unbroken value wraps inside its column instead of overflowing. */}
                <span style={roleStyle}>{application.role}</span>
                {next === null ? (
                  // Offer is terminal: plain, muted text. No button, no disabled control.
                  <span style={statusStyle}>{labelFor(application.status)}</span>
                ) : (
                  <button
                    type="button"
                    aria-label={`Advance ${application.company} from ${labelFor(application.status)} to ${labelFor(next)}`}
                    style={advanceButtonStyle(
                      hoveredControlId === application.id,
                      focusedControlId === application.id,
                    )}
                    onFocus={() => setFocusedControlId(application.id)}
                    onBlur={() => {
                      setFocusedControlId((current) =>
                        current === application.id ? null : current,
                      )
                    }}
                    onMouseEnter={() => setHoveredControlId(application.id)}
                    onMouseLeave={() => {
                      setHoveredControlId((current) =>
                        current === application.id ? null : current,
                      )
                    }}
                    onClick={() => handleAdvance(application)}
                  >
                    {labelFor(application.status)} to {labelFor(next)}
                  </button>
                )}
              </li>
            )
          })}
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

// The row takes focus after the terminal transition; the outline makes that visible.
const rowFocusStyle = {
  outline: `2px solid ${theme.focusRing}`,
  outlineOffset: '2px',
} as const

const companyStyle = { fontWeight: 500, overflowWrap: 'anywhere' } as const

const roleStyle = { overflowWrap: 'anywhere' } as const

const statusStyle = { color: theme.mutedText } as const

/**
 * The advance control: a bordered button in `theme.text` with a pointer cursor, a hover
 * background and a focus ring (RVW-121). Deliberately not a chip — two visual grammars, so
 * the interactive control cannot converge with the five inert pills above it.
 */
function advanceButtonStyle(hovered: boolean, focused: boolean): CSSProperties {
  return {
    padding: `${theme.spacing.xs} ${theme.spacing.md}`,
    border: `1px solid ${theme.controlBorder}`,
    borderRadius: theme.radiusControl,
    background: hovered ? theme.controlHover : 'transparent',
    color: theme.text,
    font: 'inherit',
    cursor: 'pointer',
    outline: focused ? `2px solid ${theme.focusRing}` : 'none',
    outlineOffset: focused ? '2px' : undefined,
  }
}
