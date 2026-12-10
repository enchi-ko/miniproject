import { useState } from 'react'

import { ApplicationForm } from './components/ApplicationForm'
import { ApplicationList } from './components/ApplicationList'
import { StatusChips } from './components/StatusChips'
import { addApplication, type Application, type Draft, type FieldErrors } from './domain/applications'

/**
 * Application shell — owns the single `applications` array (Shared State) and
 * composes the three components (design Component Diagram).
 *
 * Appending goes through the domain's `addApplication`, so the form can never
 * record an application the domain would refuse (REQ-001 AC1–AC6, DES-001). The list
 * and the chips both read this one array, so their counts cannot disagree with the
 * rows (REQ-002 AC4, DES-003).
 */
type AppProps = {
  /**
   * Seed for the owned array. Tests pass a mixed-status list here because sprint 1
   * has no UI path to a non-Pending status (REQ-002 AC1 verification level); sprint 2's
   * `storage.load()` replaces this seam when persistence lands (TASK-005).
   */
  initialApplications?: readonly Application[]
}

export function App({ initialApplications = [] }: AppProps = {}) {
  const [applications, setApplications] = useState<Application[]>(() => [...initialApplications])

  const handleAdd = (draft: Draft): FieldErrors | null => {
    const result = addApplication(applications, draft, crypto.randomUUID())
    if (!result.ok) return result.errors
    setApplications(result.list)
    return null
  }

  return (
    <main>
      <h1>JobTrack</h1>
      <ApplicationForm onAdd={handleAdd} />
      <StatusChips applications={applications} />
      <ApplicationList applications={applications} />
    </main>
  )
}
