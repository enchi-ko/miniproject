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
  - status: pending
  - raised_at: INT-001

- **OQ-002** — Is there a "Pass/Rejected" status, and where does it sit in the Pending → Applied → Interview → Offer order?
  - resolves_in: REQS
  - impact: behavioral
  - status: pending
  - raised_at: INT-001

- **OQ-003** — Milestones allot 3 points per sprint on days 5 and 6 (6 points total), while the five behaviours read as more than that. Trim scope, or extend the budget?
  - resolves_in: PLAN
  - impact: scope-shaping
  - status: pending
  - raised_at: INT-001

- **OQ-004** — Persistence: the card names SQLite, but "survives a reload" could also be browser storage. Which one?
  - resolves_in: DESIGN
  - impact: architectural
  - status: pending
  - raised_at: INT-001
