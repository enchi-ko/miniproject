import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'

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
import {
  applyReset,
  load,
  QUARANTINE_KEY,
  readQuarantine,
  save,
  serialize,
  STORAGE_KEY,
  type LoadNotice,
  type LoadResult,
  type SaveFailureReason,
  type SaveResult,
} from './storage'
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
 * Persistence (sprint 2 TASK-005; contract v2 in sprint 3 TASK-014): the owned array is
 * read from browser storage on the first render — after `applyReset()` has had its one
 * chance to clear the store — and every mutation is written back. A write that cannot
 * complete is **never silent**: `App` owns `saveFailure` and renders a fixed alert banner
 * between the chips and the list, mounted only while a failure exists and cleared by the
 * next successful save (REQ-005 AC9, DES-008, preview RVW-122/123). Copy is a fixed string
 * per reason; no user text is ever interpolated (RVW-119).
 *
 * A **load** problem is a different event from a write problem (DES-012): it has its own
 * `role="status"` region above the chips, its own fixed copy, and its own lifecycle — the
 * unreadable notice is never cleared by an incidental save, only by an explicit
 * acknowledgement that names the quarantine key (or a successful restore, which does not
 * exist yet by design). The over-cap notice clears on the next successful save.
 *
 * Cross-tab (DES-013): the tab listens for `storage` events, re-reads and re-renders, and
 * sets state only — it NEVER writes from the listener, because a foreign write answered
 * with a local write is an event-driven write loop across tabs. A foreign write that
 * arrives while this tab has unpersisted form text is surfaced ("changed in another tab —
 * reload to see it") rather than applied, so a lost update is never silent (REQ-102).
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
   *
   * A seeded `App` also **never writes** (RVW-150): before this guard the seam protected
   * only the read path, so a mutated fixture was persisted into the real store.
   */
  initialApplications?: readonly Application[]
}

/** The load notice's copy of the last read (DES-012). */
type NoticeState = {
  notice: LoadNotice | null
  /** Entries retained by that read; freezes the over-cap copy against later adds. */
  retained: number
  discarded?: number
  quarantined: boolean
}

/** A unique row id, with a fallback for contexts where `randomUUID` is unavailable (RVW-026). */
function newId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  )
}

/** The notice state a `load()` result should produce. */
function noticeStateOf(result: LoadResult): NoticeState {
  return {
    notice: result.notice,
    retained: result.applications.length,
    discarded: result.discarded,
    quarantined: result.quarantined,
  }
}

export function App({ initialApplications }: AppProps = {}) {
  // One read per mount, in the initializer: `applyReset()` first (the reset must clear the
  // store before it is read, not after), then the validated load. A seed prop is the
  // test-only seam and skips both, so a test cannot accidentally touch the store.
  const [initialLoad] = useState<LoadResult>(() => {
    if (initialApplications !== undefined) {
      return { applications: [...initialApplications], notice: null, quarantined: false }
    }
    applyReset()
    return load()
  })
  const [applications, setApplications] = useState<Application[]>(initialLoad.applications)
  const [loadNotice, setLoadNotice] = useState<NoticeState>(() => noticeStateOf(initialLoad))
  const [announcement, setAnnouncement] = useState('')
  const [saveFailure, setSaveFailure] = useState<SaveFailureReason | null>(null)
  // A monotonic counter, not the reason itself, is what re-announces a **repeated** failure
  // (RVW-141). Setting the same reason twice is an Object.is bailout: React writes no DOM,
  // so `role="alert"` stays silent for every save after the first — while the preview
  // promised "never silent per event" (RVW-124). The counter changes on every failed write,
  // so the banner remounts and the region speaks again.
  const [failureSeq, setFailureSeq] = useState(0)
  // Cross-tab state (DES-013): `conflict` asks for a reload, `reset` names a removal.
  const [crossTab, setCrossTab] = useState<'conflict' | 'reset' | null>(null)
  // RVW-193: an affordance with no feedback is still a sentence. 'copied'/'failed' render one
  // fixed line in the notice region; the clipboard path is otherwise silent, including on a
  // non-secure context where the API is absent.
  const [copyStatus, setCopyStatus] = useState<'copied' | 'failed' | null>(null)
  // The raw value this tab last wrote, so its own write is not mistaken for a foreign one.
  const lastWritten = useRef<string | null>(null)
  // Form text typed but not committed: a foreign write while this is true is a lost-update
  // candidate and must be surfaced rather than applied.
  const hasUnpersistedIntent = useRef(false)

  const isSeeded = initialApplications !== undefined

  /** Replace the owned state from one classified read — identical for every load (DES-013). */
  const applyLoad = useCallback((result: LoadResult): void => {
    setApplications(result.applications)
    setLoadNotice(noticeStateOf(result))
  }, [])

  /**
   * The one write path: update the owned array, then mirror it to storage. A failed write
   * keeps the row on screen for this session and records why, so the banner can say that
   * the change will not survive a reload (REQ-005 AC9).
   */
  const commit = (next: Application[]): SaveResult => {
    setApplications(next)

    // RVW-150: a seeded App is a test seam, not a user session — it must not write the
    // fixtures into the real store (and must not overwrite a real list with them).
    if (isSeeded) return { ok: true }

    const result = save(next)
    if (result.ok) {
      lastWritten.current = serialize(next)
      setSaveFailure(null)
      // RVW-195(a): only a *successful* write ends the intent. Clearing it before the result
      // let a failed save count as "no intent", so the next foreign write dropped the row.
      hasUnpersistedIntent.current = false
      // The over-cap notice clears on the next successful save — nothing is at risk
      // (DES-012). The unreadable notice is deliberately NOT cleared here: a benign add
      // must not erase the last visible record of unreadable data (security pass, HIGH).
      setLoadNotice((current) =>
        current.notice === 'over-cap' ? { ...current, notice: null, discarded: undefined } : current,
      )
      return result
    }

    setSaveFailure(result.reason)
    setFailureSeq((sequence) => sequence + 1)
    return result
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

  /** First keystroke: mark unpersisted intent and drop the previous announcement (RVW-075). */
  const handleEdit = () => {
    hasUnpersistedIntent.current = true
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

    const saved = commit(advanced)
    setAnnouncement(
      saved.ok
        ? `${after.company} advanced to ${labelFor(after.status)}. Pending ${countByStatus(advanced).pending}.`
        : `${after.company} was not saved — see the notice above.`,
    )
  }

  /**
   * Cross-tab seam (DES-013). Sets state only — never `save()`/`commit()` — so a foreign
   * write cannot be turned into a local write and then into an event-driven loop.
   */
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      // `null` is a `clear()` from another tab; any other key is not ours.
      if (event.key !== null && event.key !== STORAGE_KEY) return

      if (event.key === STORAGE_KEY && event.newValue === null) {
        // Removal is a real event, not "no change": re-read and name the reset. Checked
        // before the own-write comparison, because `lastWritten` is `null` until this tab
        // writes and `null === null` would swallow the reset event.
        applyLoad(load())
        setCrossTab('reset')
        hasUnpersistedIntent.current = false
        return
      }

      // Our own write, echoed back by a same-window store (jsdom, tests): not foreign.
      if (event.key === STORAGE_KEY && event.newValue === lastWritten.current) return

      if (hasUnpersistedIntent.current) {
        // Lost update is surfaced, not merged: a merge can resolve a same-id conflict
        // wrongly and silently, while an explicit reload prompt is not silent (REQ-102).
        setCrossTab('conflict')
        return
      }

      applyLoad(load())
      setCrossTab(null)
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [applyLoad])

  /** The user's acknowledgement of a foreign write: now the array is replaced. */
  const acknowledgeCrossTab = () => {
    applyLoad(load())
    setCrossTab(null)
    hasUnpersistedIntent.current = false
  }

  /** Put the quarantined bytes on the clipboard — a read, never a restore (DES-011). */
  const copyQuarantined = () => {
    const raw = readQuarantine()
    // RVW-193: every exit says what happened. Silence here asks the user to trust a click
    // before dismissing — and dismissing is when the copy becomes the only record.
    if (raw === null) return setCopyStatus('failed')
    const clipboard = navigator.clipboard
    if (clipboard === undefined) return setCopyStatus('failed')
    void clipboard
      .writeText(raw)
      .then(() => setCopyStatus('copied'))
      .catch(() => setCopyStatus('failed'))
  }

  /** The only way the unreadable notice disappears without a successful restore. */
  const dismissLoadNotice = () => {
    setLoadNotice((current) => ({ ...current, notice: null }))
  }

  return (
    <main>
      <h1>JobTrack</h1>
      <ApplicationForm onAdd={handleAdd} onEdit={handleEdit} />
      {crossTab === null ? null : (
        // A cross-tab change gets its own polite region: it is a load-time fact about the
        // store, not a failed write, and it must not be read as one (DES-012/DES-013).
        <div role="status" aria-label="Changes in another tab" style={loadNoticeStyle}>
          {crossTab === 'conflict' ? (
            <>
              <span>Changed in another tab — reload to see it.</span>{' '}
              <button type="button" style={noticeButtonStyle} onClick={acknowledgeCrossTab}>
                Reload to see it
              </button>
            </>
          ) : (
            <span>Applications were reset in another tab.</span>
          )}
        </div>
      )}
      {loadNotice.notice === null ? null : (
        // Its OWN region above the chips, `role="status"` (polite) — deliberately not the
        // save banner's `role="alert"`: a load problem and a write problem are different
        // events with different remedies (DES-012). `aria-label` gives the region a name so
        // it is addressable next to the visually-hidden announcement region.
        <div role="status" aria-label="Storage notice" style={loadNoticeStyle}>
          <span>
            {loadNotice.notice === 'unreadable'
              ? loadNotice.quarantined
                ? UNREADABLE_NOTICE
                : UNREADABLE_NOTICE_NO_COPY
              : overCapNotice(loadNotice.retained, loadNotice.discarded ?? 0)}
          </span>
          {copyStatus === null ? null : (
            <p style={copyStatusStyle} role="status">
              {copyStatus === 'copied'
                ? 'Copied — paste it somewhere safe before dismissing.'
                : 'Could not copy automatically. Select the key above and copy it by hand.'}
            </p>
          )}
          {loadNotice.notice === 'unreadable' ? (
            <div style={noticeActionsStyle}>
              {loadNotice.quarantined ? (
                <button type="button" style={noticeButtonStyle} onClick={copyQuarantined}>
                  Copy saved data
                </button>
              ) : null}
              {/* Names the consequence and the key, so acceptance is informed (DES-011). */}
              <button type="button" style={noticeButtonStyle} onClick={dismissLoadNotice}>
                Dismiss this warning — saved data stays at {QUARANTINE_KEY}
              </button>
            </div>
          ) : null}
        </div>
      )}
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
  // Fourth reason (DES-012 security pass, DEC-015): the session could not preserve what it
  // could not read, or the stored payload is newer than this build. Either way the stored
  // value is untouched — that is the point of refusing.
  unreadable:
    'Could not save — the saved applications could not be read, and this change will be lost when you reload. Nothing already stored has been overwritten.',
}

/**
 * Fixed unreadable copy (DES-012). It names the quarantine key and states what is true:
 * a copy exists here, or the browser refused to keep one. It deliberately makes **no**
 * claim that new applications will not be saved — with a successful copy they are saved
 * (TST-045), and with a newer payload the save banner reports the refusal when it happens.
 */
const UNREADABLE_NOTICE =
  `Saved applications could not be read. An untouched copy is kept under ${QUARANTINE_KEY} — copy it before resetting if you want to recover it.`
const UNREADABLE_NOTICE_NO_COPY =
  'Saved applications could not be read, and this browser refused to keep a copy. New changes cannot be saved until a copy can be made — do not reset unless you accept losing the stored data.'

/** The over-cap copy states both numbers, so the read-side loss is never silent (AC13). */
function overCapNotice(retained: number, discarded: number): string {
  return `Only the first ${retained} applications could be loaded — ${discarded} stored applications were not. Nothing can be saved while this list is larger than this build supports: copy or export the saved data, then use the reset link to start from an empty list.`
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

// The load notice reuses the palette's control border and body text rather than the error
// colour: it reports a property of the stored data, not a failed action. No new token —
// the palette stays in `theme.ts` (RVW-070).
const loadNoticeStyle: CSSProperties = {
  margin: `${theme.spacing.md} 0`,
  padding: `${theme.spacing.md} ${theme.spacing.lg}`,
  border: `1px solid ${theme.controlBorder}`,
  borderRadius: theme.radiusControl,
  background: theme.surface,
  color: theme.text,
}

const noticeActionsStyle = { display: 'flex', flexWrap: 'wrap', gap: theme.spacing.sm } as const

const copyStatusStyle: CSSProperties = {
  margin: `${theme.spacing.sm} 0 0`,
  fontSize: '0.9em',
  color: theme.text,
}

const noticeButtonStyle: CSSProperties = {
  marginTop: theme.spacing.sm,
  padding: `${theme.spacing.sm} ${theme.spacing.md}`,
  border: `1px solid ${theme.controlBorder}`,
  borderRadius: theme.radiusControl,
  background: 'transparent',
  color: theme.text,
  font: 'inherit',
  cursor: 'pointer',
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
