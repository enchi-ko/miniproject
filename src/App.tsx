import { useState, type CSSProperties } from 'react'

import { ApplicationForm } from './components/ApplicationForm'
import { ApplicationList } from './components/ApplicationList'
import { StatusChips } from './components/StatusChips'
import {
  addApplication,
  advanceApplication,
  countByStatus,
  labelFor,
  type Application,
  type Draft,
  type FieldErrors,
} from './domain/applications'
import { applyReset, load, save, type SaveFailureReason } from './storage'
import { theme } from './styles/theme'

/**
 * Application shell — owns the single `applications` array (Shared State) and
 * composes the three components (design Component Diagram).
 *
 * Appending goes through the domain's `addApplication`, so the form can never
 * record an application the domain would refuse (REQ-001 AC1–AC6, DES-001). The list
 * and the chips both read this one array, so their counts cannot disagree with the
 * rows (REQ-002 AC4, DES-003).
 *
 * Acceptance is announced in a polite live region (RVW-075, TST-016) — success is
 * otherwise silent while a refusal speaks. An advance is announced the same way (RVW-124,
 * TST-036): "Acme advanced to Applied. Pending 2." The region is cleared by the next
 * keystroke and is visually hidden, so the announcement changes nothing on the page.
 *
 * Advancing is dispatched to the domain's `advanceApplication` — the component reports the
 * result, it does not decide the transition (DES-001, DEC-011).
 *
 * Persistence (sprint 2, TASK-005): the owned array is read from browser storage on the
 * first render — after `applyReset()` has had its one chance to clear the store — and every
 * mutation is written back. A write that cannot complete is **never silent**: `App` owns
 * `saveFailure` and renders a fixed alert banner between the chips and the list, mounted
 * only while a failure exists and cleared by the next successful save (REQ-005 AC9,
 * DES-008, preview RVW-122/123). Copy is a fixed string per reason; no user text is ever
 * interpolated (RVW-119).
 *
 * The row id comes from `crypto.randomUUID()` where the platform provides it; that call
 * requires a **secure context** (HTTPS or `localhost`). `npm run preview -- --host`
 * serves over plain HTTP on a LAN address, which is not secure, so `newId` falls back
 * to a local id there (RVW-026).
 */
type AppProps = {
  /**
   * **Test-only seam** (RVW-133). When present, it seeds the owned array and the stored
   * payload is neither reset nor read; production passes no prop, so `main.tsx` exercises
   * the real load path. Tests that assert persistence (TST-033) must render `<App />`
   * without it. PRODUCE must not use the seed in production code.
   */
  initialApplications?: readonly Application[]
}

/** A unique row id, with a fallback for contexts where `randomUUID` is unavailable (RVW-026). */
function newId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  )
}

export function App({ initialApplications }: AppProps = {}) {
  // One read per mount, in the initializer: `applyReset()` first (the reset must clear the
  // store before it is read, not after), then the validated load. A seed prop is the
  // test-only seam and skips both, so a test cannot accidentally touch the store.
  const [applications, setApplications] = useState<Application[]>(() => {
    if (initialApplications !== undefined) return [...initialApplications]
    applyReset()
    return load()
  })
  const [announcement, setAnnouncement] = useState('')
  const [saveFailure, setSaveFailure] = useState<SaveFailureReason | null>(null)
  // A monotonic counter, not the reason itself, is what re-announces a **repeated** failure
  // (RVW-141). Setting the same reason twice is an Object.is bailout: React writes no DOM,
  // so `role="alert"` stays silent for every save after the first — while the preview
  // promised "never silent per event" (RVW-124). The counter changes on every failed write,
  // so the banner remounts and the region speaks again.
  const [failureSeq, setFailureSeq] = useState(0)

  /**
   * The one write path: update the owned array, then mirror it to storage. A failed write
   * keeps the row on screen for this session and records why, so the banner can say that
   * the change will not survive a reload (REQ-005 AC9).
   */
  const commit = (next: Application[]): void => {
    setApplications(next)

    const result = save(next)
    setSaveFailure(result.ok ? null : result.reason)
    if (!result.ok) setFailureSeq((sequence) => sequence + 1)
  }

  const handleAdd = (draft: Draft): FieldErrors | null => {
    // Discrete-event assumption (RVW-023): this runs from a form submit, a React discrete
    // event, and React flushes the previous event's state before the next handler runs, so
    // `applications` is current here. A functional updater cannot be used because `onAdd`
    // must return the refusal synchronously to the form.
    const result = addApplication(applications, draft, newId())
    if (!result.ok) {
      setAnnouncement('')
      return result.errors
    }

    commit(result.list)
    const accepted = result.list[result.list.length - 1]
    setAnnouncement(
      `Added ${accepted.company} — ${accepted.role}. Pending ${countByStatus(result.list).pending}.`,
    )
    return null
  }

  const clearAnnouncement = () => {
    setAnnouncement((current) => (current === '' ? current : ''))
  }

  const handleAdvance = (id: string) => {
    // The domain decides the transition; App only reports what actually changed, so there
    // is no second copy of the chain rule here (DES-001). A no-op (unknown id, already at
    // offer) leaves both the list and the live region untouched.
    const before = applications.find((application) => application.id === id)
    const advanced = advanceApplication(applications, id)
    const after = advanced.find((application) => application.id === id)
    if (!before || !after || after.status === before.status) return

    commit(advanced)
    setAnnouncement(
      `${after.company} advanced to ${labelFor(after.status)}. Pending ${countByStatus(advanced).pending}.`,
    )
  }

  return (
    <main>
      <h1>JobTrack</h1>
      <ApplicationForm onAdd={handleAdd} onEdit={clearAnnouncement} />
      <StatusChips applications={applications} />
      {saveFailure === null ? null : (
        // Between the chips and the list (RVW-123): above the chips it would displace the
        // counts she is checking; below the form it would read as a refused entry. Mounted
        // only when a save failed, so nothing is announced at page load (DES-008).
        // `key={failureSeq}` is load-bearing: without a changing key the second identical
        // failure re-renders the same node with the same text and announces nothing.
        <div key={failureSeq} role="alert" style={saveFailureStyle}>
          {SAVE_FAILURE_MESSAGES[saveFailure]}
        </div>
      )}
      <ApplicationList applications={applications} onAdvance={handleAdvance} />
      <p role="status" style={announcementStyle}>
        {announcement}
      </p>
    </main>
  )
}

// Fixed copy, one string per reason (RVW-122): each names the cause, the consequence and
// the reassurance that earlier applications are still saved. No user text is interpolated
// (RVW-119). Both strings are pinned by TST-035 and the preview.
const SAVE_FAILURE_MESSAGES: Record<SaveFailureReason, string> = {
  quota:
    "Could not save — this browser's storage is full. This change will be lost when you reload; your earlier applications are still saved.",
  unavailable:
    'Could not save — this browser is blocking storage (private windows often do). This change will be lost when you reload; your earlier applications are still saved.',
  // The cap names the cause the user can act on (RVW-140): she must remove nothing, because
  // deletion is out of scope — the honest message is that this is the limit, not a glitch.
  cap:
    'Could not save — this list holds the maximum of 500 applications. This change will be lost when you reload; your earlier applications are still saved.',
}

// The banner is a real block above the list: a hairline box in the error colour, so it is
// unmissable without blocking further work (DES-008 rejected a toast as auto-dismissible).
const saveFailureStyle: CSSProperties = {
  margin: `${theme.spacing.md} 0`,
  padding: `${theme.spacing.md} ${theme.spacing.lg}`,
  border: `1px solid ${theme.error}`,
  borderRadius: theme.radiusControl,
  background: theme.surface,
  color: theme.error,
  fontWeight: 500,
}

// Visually hidden, still announced: the live region must not move anything on the page.
const announcementStyle: CSSProperties = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
}
