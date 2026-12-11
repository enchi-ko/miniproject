---
id: INT-001
artefact_type: intent
title: "JobTrack — Project Intent"
sprint: 0
status: approved
created: "2026-12-10"
author: pair
traces:
  derives_from: []
source: "docs/project.md (project card, commit 3941ab9)"
---

# JobTrack — Project Intent

## Description (verbatim user statement)

> # JobTrack — a job seeker sees at a glance where each application stands
>
> ## User
> A career changer in Luxembourg applying to many jobs at once.
>
> ## Problem
> Her applications are spread across emails and notes: she forgets which ones to follow up and how many are still pending.
>
> ## Technology
> TypeScript course stack (Vite + React + Node/Express + SQLite). Visual inspiration: my earlier prototype (status badges, count chips).
>
> ## Demo
> Add three invented applications, move one to Interview, show the counts change, reload the page, show one GSE-One Gate, tell one lesson.
>
> ## Milestones
> Card ready on day 5 · sprints of 3 points on days 5 and 6, each delivered and pushed · day review at the end of day 5 · last delivery at the closure of day 6.

The full card, including the acceptance examples for each behaviour, is at `docs/project.md`.

## Reformulated understanding

- She records a job application with **company and role, both required**, refused when either is empty; every new application starts with status **Pending** ("Acme"/"Trainer" → accepted, ""/"Trainer" → refused).
- She sees **all applications with their status**, plus **count chips per status and a total** (3 applications, 2 Pending and 1 Applied → Pending 2, Applied 1, Total 3).
- **Clicking an application's status advances it** through Pending → Applied → Interview → Offer, and the chips update immediately (clicking "Acme" moves Pending 1/Applied 2).
- **Applications survive a page reload** (add 2, reload → the 2 are still there).
- Out of scope by design: fit score, French level, ADEM flag, salary, deadlines, notes, filters and sorting, "copy agent brief", dark theme, accounts. The demo uses invented companies only.

## Users

Single user, no accounts and no sharing: one career changer managing her own applications. Demo data is fictional by rule — no real personal data.

## Boundaries (explicit out-of-scope)

- No fit score, French level, ADEM flag, salary, deadlines or notes.
- No filters, sorting, search or "copy agent brief".
- No dark theme, no accounts, no authentication, no multi-user sharing, no sync.
- No real personal data: invented companies only.

## Open Questions

- **OQ-001** — Can an application be deleted?
  - resolves_in: REQS
  - impact: scope-shaping
  - status: resolved
  - raised_at: INT-001
  - resolved_at: "2026-12-10"
  - resolved_in: REQS
  - answer: "No deletion in sprints 1-2. The app is append-and-advance only; a delete action costs ~1 point against a fully allocated 6-point budget. Revisit after the demo if mistyped entries become a nuisance."
  - answered_by: user
  - confidence: Verified (user decision, recorded as DEC-005)
  - traces: [DEC-005]

- **OQ-002** — Is there a "Pass/Rejected" status, and where does it sit in the Pending → Applied → Interview → Offer order?
  - resolves_in: REQS
  - impact: behavioral
  - status: resolved
  - raised_at: INT-001
  - resolved_at: "2026-12-10"
  - resolved_in: REQS
  - answer: "No Rejected status. The chain stays strictly linear: Pending → Applied → Interview → Offer, with Offer terminal. Keeps TASK-004 at 1 point; the resolution carries into sprint 2 when TASK-004's REQ is written."
  - answered_by: user
  - confidence: Verified (user decision, recorded as DEC-005)
  - traces: [DEC-005]

- **OQ-003** — Milestones allot 3 points per sprint on days 5 and 6 (6 points total), while the five behaviours read as more than that. Trim scope, or extend the budget?
  - resolves_in: PLAN
  - impact: scope-shaping
  - status: resolved
  - raised_at: INT-001
  - resolved_at: "2026-12-10"
  - resolved_in: PLAN
  - answer: "Honour the 6-point envelope (3 per sprint). The app is client-only (Vite + React + browser storage); the Express/SQLite tier is dropped; TASK-006 is folded into the day-6 DELIVER closure; a 1-point TASK-007 covers publishing to GitHub Pages. Total 6 points."
  - answered_by: user
  - confidence: Verified (user decision, recorded as DEC-003)
  - traces: [DEC-003]

- **OQ-004** — Persistence: the card names SQLite, but "survives a reload" could also be browser storage. Which one?
  - resolves_in: DESIGN
  - impact: architectural
  - status: resolved
  - raised_at: INT-001
  - resolved_at: "2026-12-10"
  - resolved_in: PLAN
  - answer: "Browser storage (localStorage). Settled early: the user requires a live GitHub Pages link, and Pages serves static files only, so no Node server can run there. Recorded as DEC-004; DESIGN no longer needs to decide storage."
  - answered_by: user
  - confidence: Verified (platform constraint + user decision)
  - traces: [DEC-003, DEC-004]

- **OQ-006** — Deadlines with a due-date reminder were explicitly out of scope in **Boundaries** above. The user asked for them on 2026-12-11, in these words: *"Your job application is due tomorrow for - the position"*. Does the boundary re-open, and at what notification depth?
  - resolves_in: REQS
  - impact: scope-shaping
  - status: resolved
  - raised_at: "2026-12-11"
  - resolved_at: "2026-12-11"
  - resolved_in: REQS
  - answer: "Option B — browser notification while the app is open, with the in-app reminder kept as the fallback. She gets the list indicator plus a Desktop notification when the tab is open; permission is requested at a user gesture. No service worker, no push service, so DEC-003/DEC-004 survive. Option A alone was the first answer and was revised because a reminder that only appears inside the page is easy to miss; option C (fires while closed) remains out of scope."
  - answered_by: user
  - confidence: Verified (user decision, recorded as DEC-014; revised 2026-12-11 from A to B)
  - traces: [DEC-014, TASK-012]
  - raised_by: user
  - question: "In-app reminder only (no permission, works today, deterministic), browser notification while the tab is open (permission prompt, fires only while open), or a reminder that fires while the app is closed (needs a service worker plus a push service — the static GitHub Pages host cannot provide that alone, which is why DEC-003/DEC-004 chose a serverless build)?"
  - constraint: "The card's 6-point envelope is fully allocated (sprint 1 = 3, sprint 2 = 3). This is the first candidate for sprint 3, not for sprint 2 — captured as TASK-012 (3 pts, provisional pending REQS)."
  - note: "This question is deliberately raised at REQS, not answered here: the answer changes the data model (a deadline field on Application), the validated read path (DEC-011 payload contract, 500-entry cap), and whether 'no backend' survives as a boundary."
