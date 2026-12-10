/**
 * The visual tokens shared by the three components (RVW-097/RVW-070/RVW-071).
 *
 * **The styling decision, recorded** (it was previously accidental: each component
 * invented its own convention). Sprint 1 uses inline styles — no CSS framework, no
 * stylesheet, no new dependency — because the page is three components and the tokens
 * below are the only values that repeat. Those repeated values live here and nowhere
 * else; a component that needs a colour, spacing step or pill radius reads it from
 * `theme`, so the palette cannot fork. Element-specific layout stays local to its
 * component rather than being promoted to a token.
 *
 * Contrast is measured against these values, not assumed:
 *   - `text` on `surface` and `mutedText` on `surface` clear the 4.5:1 text floor;
 *   - `divider` on `surface` clears the 3:1 non-text floor (RVW-074).
 */
export const theme = {
  /** Chip background; also the reference surface for contrast checks. */
  surface: '#f2f4f7',
  /** Default text colour on `surface`. */
  text: '#1f2328',
  /** Muted text (zero counts, hints): a colour change, never an opacity reduction. */
  mutedText: '#5f6673',
  /** The decorative divider between the four status chips and Total (RVW-074). */
  divider: '#7d8797',
  /** Hairline rule between rows and between the form and its actions. */
  rule: '#e4e7ec',
  /** Field error colour (RVW-072); never the only signal — the glyph carries it too. */
  error: '#b42318',
  /** The pill radius used by the status chips. */
  radiusPill: '999px',
  /** The advance control's 4px corner — a button, deliberately not a pill (RVW-121). */
  radiusControl: '4px',
  /** The advance control's border (RVW-121); clears the 3:1 non-text floor on the page. */
  controlBorder: '#7d8797',
  /** The advance control's hover background — inline styles cannot express `:hover`. */
  controlHover: '#eef1f5',
  /** Focus ring for the advance control and the focused row (REQ-004 AC6/AC7, RVW-135). */
  focusRing: '#1f2328',
  /** Spacing steps, small to large. */
  spacing: {
    xs: '0.15rem',
    sm: '0.35rem',
    md: '0.5rem',
    lg: '0.75rem',
    xl: '1rem',
  },
} as const
