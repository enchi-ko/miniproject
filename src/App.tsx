import { ApplicationForm } from './components/ApplicationForm'
import { ApplicationList } from './components/ApplicationList'
import { StatusChips } from './components/StatusChips'

/**
 * Application shell — composes the three components (design Component Diagram).
 *
 * TODO(TASK-002): own the single `applications` array and append accepted drafts.
 * TODO(TASK-003): pass the list to ApplicationList and derive the chips from it.
 */
export function App() {
  return (
    <main>
      <h1>JobTrack</h1>
      <ApplicationForm />
      <StatusChips />
      <ApplicationList />
    </main>
  )
}
