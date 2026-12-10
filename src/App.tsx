import { useState, type CSSProperties } from 'react'

import { ApplicationForm } from './components/ApplicationForm'
import { ApplicationList } from './components/ApplicationList'
import { StatusChips } from './components/StatusChips'
import {
  addApplication,
  countByStatus,
  type Application,
  type Draft,
  type FieldErrors,
} from './domain/applications'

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
 * otherwise silent while a refusal speaks. The region is cleared by the next keystroke
 * and is visually hidden, so the announcement changes nothing on the page.
 *
 * The row id comes from `crypto.randomUUID()` where the platform provides it; that call
 * requires a **secure context** (HTTPS or `localhost`). `npm run preview -- --host`
 * serves over plain HTTP on a LAN address, which is not secure, so `newId` falls back
 * to a local id there (RVW-026).
 */
type AppProps = {
  /**
   * Seed for the owned array. Tests pass a mixed-status list here because sprint 1
   * has no UI path to a non-Pending status (REQ-002 AC1 verification level); sprint 2's
   * `storage.load()` replaces this seam when persistence lands (TASK-005).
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

export function App({ initialApplications = [] }: AppProps = {}) {
  const [applications, setApplications] = useState<Application[]>(() => [...initialApplications])
  const [announcement, setAnnouncement] = useState('')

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

    setApplications(result.list)
    const accepted = result.list[result.list.length - 1]
    setAnnouncement(
      `Added ${accepted.company} — ${accepted.role}. Pending ${countByStatus(result.list).pending}.`,
    )
    return null
  }

  const clearAnnouncement = () => {
    setAnnouncement((current) => (current === '' ? current : ''))
  }

  return (
    <main>
      <h1>JobTrack</h1>
      <ApplicationForm onAdd={handleAdd} onEdit={clearAnnouncement} />
      <StatusChips applications={applications} />
      <ApplicationList applications={applications} />
      <p role="status" style={announcementStyle}>
        {announcement}
      </p>
    </main>
  )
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
