# JobTrack — a job seeker sees at a glance where each application stands

## User
A career changer in Luxembourg applying to many jobs at once.

## Problem
Her applications are spread across emails and notes: she forgets which ones to follow up and how many are still pending.

## Requirements
- Add an application: company and role are not empty; status starts at "Pending". Example: "Acme", "Trainer" → accepted, status Pending; "", "Trainer" → refused.
- See the list and the count per status. Example: 3 applications, 2 Pending and 1 Applied → chips show Pending 2, Applied 1, Total 3.
- Change the status in order Pending → Applied → Interview → Offer. Example: click the status of "Acme" (Pending) → Applied; counts update to Pending 1, Applied 2.
- Keep the applications after a reload. Example: add 2 applications, reload the page → the 2 applications are still there.

## Out of scope
Fit score, French level, ADEM flag, salary, deadlines, notes, filters and sorting, "copy agent brief", dark theme, accounts. Real personal data: the demo uses invented companies only.

## Open questions
Can an application be deleted? Is there a "Pass/Rejected" status, and where does it go in the order?

## Technology
TypeScript course stack (Vite + React + Node/Express + SQLite). Visual inspiration: my earlier prototype (status badges, count chips).

## Demo
Add three invented applications, move one to Interview, show the counts change, reload the page, show one GSE-One Gate, tell one lesson.

## Milestones
Card ready on day 5 · sprints of 3 points on days 5 and 6, each delivered and pushed · day review at the end of day 5 · last delivery at the closure of day 6.
