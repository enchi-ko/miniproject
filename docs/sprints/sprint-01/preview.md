---
gse:
  type: preview
  sprint: 1
  branch: gse/sprint-01/integration
  preview_variant: static
  scaffold_path: ""
  traces:
    derives_from: [REQ-001, REQ-002, REQ-003, REQ-101, DES-001, DES-004]
    implements: [REQ-001, REQ-002, REQ-003]
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Preview — Sprint 1

## Preview Variant

- **Variant:** static
- **Rationale:** TASK-001 *is* the scaffold task and owns branch `gse/sprint-01/chore/scaffold`; generating the scaffold here would either duplicate that work or leave TASK-001 undeliverable. The UI surface is three small components (form, list, chips) — wireframes validate it, and the 3-point budget is better spent once in PRODUCE. Deviates from the skill's web-domain default (scaffold) with that reason stated rather than assumed.
- **Scaffold path:** — (not applicable)

## UI Previews

### TASK-002 / TASK-003 — the whole page (one screen)

The card describes a single view, so the preview is one screen rather than a navigation flow.

```
┌──────────────────────────────────────────────────────────────┐
│  JobTrack                                                    │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Company (required)            Role (required)               │
│  [______________________]      [______________________]      │
│   up to 80 characters           up to 80 characters          │
│                                                              │
│  ⚠ Company is required            ← only after a refusal,     │
│                                     directly under its field │
│                                                              │
│                                              ┌────────────┐  │
│                                              │    Add     │  │
│                                              └────────────┘  │
├──────────────────────────────────────────────────────────────┤
│  Pending 2   │   Applied 1   │   Interview 0   │   Offer 0  ║  Total applications 3
│    ^ emphasised                ^ muted (zero)                  ^ separated by divider
├──────────────────────────────────────────────────────────────┤
│  Initech     Designer                       Pending          │
│  Globex      Analyst                        Applied          │
│  Acme        Trainer                        Pending          │
│    ^ newest first                                              │
├──────────────────────────────────────────────────────────────┤
│  empty state (no applications):                              │
│      ┌──────────────────────────────────────────────────┐    │
│      │  No applications yet — add your first one above. │    │
│      └──────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────┘
```

Interactions:

- **Submit with both fields filled** → application is recorded (appended to the data array), both fields cleared, and it renders **at the top** of the list; the five chips recompute from the new list (REQ-001 AC1, AC6; REQ-002 AC4).
- **Submit with an empty or whitespace-only field** → nothing is added, the list is unchanged, **both typed values are preserved**, and an inline message appears **directly under the offending field**, inside the form and above the Add button ("Company is required") — DES-004. Card's `""`/`"Trainer"` case.
- **Submit with a field over 80 characters** → same refusal path, message "Company must be 80 characters or fewer" (REQ-001 AC5). `maxLength` is *not* set on the inputs, so an over-long paste is refused visibly rather than silently truncated; the hint states the bound up front.
- **Typing in a field that shows an error** → that field's message clears on the first keystroke in that field. Nothing is validated while typing (no live validation); the stale message simply stops being displayed.
- **Zero applications** → all four status chips read 0, the Total reads 0, and the empty-state line replaces the list rows (REQ-002 AC2).
- **Status in a row is plain text, not a control** — no border, no pointer cursor, no hover state. Advancing is sprint 2 (TASK-004); the badge styling arrives together with the interactivity, so nothing inert ever looks clickable.

Responsive: not specified by the user during elicitation (Compatibility and Accessibility recorded as gaps in the REQs quality matrix). Single column; the chip row wraps on narrow screens rather than scrolling horizontally.

### Visual and accessibility floor

The card asks for "status badges, count chips". In sprint 1 the status renders as plain text; the badge treatment returns in sprint 2 when it becomes the advance control (RVW-013). Colour is never the only signal — every chip and status carries its name. Fixed non-negotiables (RVW-014): text contrast ≥ 4.5:1 including muted zero chips, the browser's focus ring never removed from inputs or the Add button, and each error message programmatically bound to its field (`htmlFor`, `aria-invalid`, `aria-describedby`, `role="alert"`).

## Architecture Preview

### TASK-001 — scaffold structure

```
miniproject/
├── index.html
├── package.json              # + package-lock.json committed (DEC-008)
├── tsconfig.json             # strict
├── vite.config.ts            # base: '/miniproject/'
├── eslint.config.js          # react/no-danger = error (DES-001 invariant b)
└── src/
    ├── main.tsx
    ├── App.tsx               # owns the single applications array
    ├── components/
    │   ├── ApplicationForm.tsx
    │   ├── ApplicationList.tsx
    │   └── StatusChips.tsx
    └── domain/
        └── applications.ts   # no react import (DES-001 invariant a)
```

No `src/storage.ts` in sprint 1 — it arrives with TASK-005 (DES-005 contract already written).

## Feature Preview

### REQ-001 → REQ-002 — the card's demo path, sprint-1 half

```
Step 1  She opens the page              → chips read Pending 0 / Applied 0 / Interview 0 / Offer 0 / Total 0
Step 2  Company "Acme",    Role "Trainer"   → Add → row appears at the top, Pending 1, Total 1
Step 3  Company "Globex",  Role "Analyst"   → Add → Pending 2, Total 2
Step 4  Company "Initech",  Role "Designer"  → Add → Pending 3, Total 3
Step 5  Leaves Company empty, types Role "Trainer", hits Add
                                            → refused, "Company is required" under Company,
                                              Role "Trainer" still in the field,
                                              still Pending 3 / Total 3
Step 6  Types Company "Umbrella", hits Add  → accepted, Pending 4, Total 4
```

Edge cases covered by the preview:

- Empty state before the first add (chips at 0, empty message).
- Whitespace-only company (`"   "`) behaves exactly like empty — the refusal message is the same.
- 80-character boundary: 80 accepted, 81 refused with the over-length message; typed values preserved on refusal.
- The count invariant is visible: the chips are the same five numbers in every iteration because they are derived from the rows, never stored (DES-003).

Out of preview scope (sprint 2): clicking a status to advance, and the persistence that makes the list survive a reload.

## UX Notes

_Step 2.5 — UX heuristic pass (ux-advocate, 9 findings: 1 MEDIUM, 8 LOW, no HIGH). All amended into the wireframe above before the validation Gate._

| Finding | Sev | Problem | Disposition |
|---------|-----|---------|-------------|
| RVW-007 | MEDIUM | Errors were drawn below the Add button, outside the form — contradicting DES-004 and shoving the chips down a line. | **Amended** — each message now sits directly under its own field, inside the form, above the button. |
| RVW-008 | LOW | Corrected field kept its error until the next submit. | **Amended** — clears on first keystroke in that field; still no live validation. |
| RVW-009 | LOW | Refusal path never said whether typed values survive; naive implementation wipes them. | **Amended** — refusal preserves both values; only acceptance clears them. |
| RVW-010 | LOW | "Required" and the 80-character cap were only discoverable by failing. | **Amended** — `(required)` on both labels plus a visible "up to 80 characters" hint; `maxLength` deliberately not set (silent truncation is worse). |
| RVW-011 | LOW | Five equal chips: Total read as a fifth status; zeros competed with live counts. | **Amended** — Total separated by a divider and labelled "Total applications"; zero chips muted (still ≥4.5:1); Pending emphasised. |
| RVW-012 | LOW | New rows landed at the bottom; unconfirmable at 20+ entries. | **Amended** — the data array still appends (domain contract unchanged), but the list renders newest-first. |
| RVW-013 | LOW | Boxed badge = button grammar on an inert element in sprint 1. | **Amended** — plain text status in sprint 1; badge styling arrives with TASK-004. |
| RVW-014 | LOW | No stated contrast/focus/aria floor. | **Amended** — contrast ≥4.5:1, focus ring never removed, error bound to field via `htmlFor`/`aria-invalid`/`aria-describedby`/`role="alert"`. |
| RVW-015 | LOW | Walkthrough step 5 "kept Role Trainer" that step 2 already cleared — unexecutable. | **Amended** — step 5 now types Role "Trainer", and step 6 was added for the recovery beat. |

Budget note: the zero-code items (007, 009, 013, 015) cost nothing; the CSS/attribute items (008, 010, 011, 014) are carried as acceptance criteria on TASK-002 and TASK-003, adding roughly 0.3–0.4 point across two 1-point tasks. If a task runs over, it surfaces as budget pressure at PRODUCE rather than being absorbed silently.

## Inform-tier Decisions

> Low-risk autonomous decisions made during preview work (Step 4 closure).

- **Newest-first rendering with an append-only array** — the domain contract (`addApplication` appends) is untouched; only the list's render order reverses. Chosen over scroll-and-highlight because it needs no imperative DOM work (RVW-012).
- **`maxLength` not set on the inputs** — visible refusal on an over-long paste is preferred to silent truncation; the 80-character bound stays a domain rule, stated in the UI as a hint (RVW-010).
- **Plain-text status in sprint 1** — affordability resolved by matching affordance to behaviour: nothing inert looks clickable (RVW-013).
- **Empty state naming the next action** ("add your first one above") rather than only stating the absence — kept from the first draft, it survived the heuristic pass unremarked.
- **Single-screen preview** — the card describes one view, so no navigation flow was invented.
