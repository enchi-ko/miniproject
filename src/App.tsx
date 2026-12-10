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
 * record an application the domain would refuse (REQ-001 AC1–AC6, DES-001).
 */
export function App() {
  const [applications, setApplications] = useState<Application[]>([])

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
      <StatusChips />
      <ApplicationList />
    </main>
  )
}
