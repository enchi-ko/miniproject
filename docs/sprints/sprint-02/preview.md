---
gse:
  type: preview
  sprint: 2
  branch: gse/sprint-02/integration
  preview_variant: static
  scaffold_path: ""
  traces:
    derives_from: [REQ-004, REQ-005, DES-006, DES-007, DES-008, DES-009]
    implements: [REQ-004, REQ-005]
  status: draft
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Preview — Sprint 2

## Preview Variant

- **Variant:** static
- **Rationale:** the app exists as the production base since sprint 1, so the scaffold-as-preview variant has nothing to scaffold — building one would duplicate `PRODUCE`. This preview covers **only the delta**: the advance control, the terminal Offer row, the save-failure banner, and the load-time states. The sprint-1 wireframe remains the reference for intake, chips and list.
- **Scaffold path:** — (not applicable)

## UI Previews

### TASK-004 — the advance control (delta from sprint 1's wireframe)

```
┌──────────────────────────────────────────────────────────────────────┐
│  Initech     Designer                  ┌────────────────────────┐   │
│                                        │ Advance Initech from   │   │
│                                        │ Pending to Applied     │   │
│                                        └────────────────────────┘   │
│  Globex      Analyst       ┌────────────────────────────────────┐    │
│                            │ Advance Globex from Applied to     │    │
│                            │ Interview                          │    │
│                            └────────────────────────────────────┘    │
│  Acme        Trainer       ┌────────────────────────────────────┐    │
│                            │ Advance Acme from Interview to     │    │
│                            │ Offer                              │    │
│                            └────────────────────────────────────┘    │
│  Umbrella    Recruiter                     Offer                      │
│     ^ at Offer the status is PLAIN TEXT — no button, no disabled      │
│       control, nothing to activate (DES-006)                          │
└──────────────────────────────────────────────────────────────────────┘
```

Interactions:

- **Activating a control advances that row one step** and the five chips recompute in the same render; the other rows keep status, text and position (REQ-004 AC1, AC4, AC5).
- **At Offer there is no control at all.** The visible string is the accessible string — no "Advance" label exists to mislead.
- **Keyboard:** each control is reachable by Tab, activated by Enter or Space, and carries a visible focus ring (REQ-004 AC6).
- **After Interview → Offer** the focused button unmounts, so focus moves to the row (not to `<body>`), keeping the keyboard user's place (REQ-004 AC7).
- **Accessible name** is "Advance <company> from <status> to <next status>", built as a React attribute — never composed markup.

### TASK-005 — load states and the failure banner

```
1) normal load, stored data present
┌──────────────────────────────────────────────────────────────┐
│  Pending 2 │ Applied 1 │ Interview 0 │ Offer 0 ║ Total 3      │
│  Initech   Designer                        [Advance …]       │
│  Acme      Trainer                         [Advance …]       │
└──────────────────────────────────────────────────────────────┘

2) save failed (quota, or store unavailable)
┌──────────────────────────────────────────────────────────────┐
│  ⚠ Could not save — this change will not survive a reload.   │  role="alert"
├──────────────────────────────────────────────────────────────┤
│  Pending 3 │ Applied 1 │ Interview 0 │ Offer 0 ║ Total 4      │
│  Umbrella  Recruiter                       [Advance …]       │   ← row stays visible
└──────────────────────────────────────────────────────────────┘

3) stored payload unusable (invalid JSON / every entry invalid)
┌──────────────────────────────────────────────────────────────┐
│  *no banner* — this is not a save failure, it is an empty store │
│  Pending 0 │ Applied 0 │ Interview 0 │ Offer 0 ║ Total 0      │
│  No applications yet — add your first one above.              │
└──────────────────────────────────────────────────────────────┘
```

Interactions:

- **Banner mounts only when a save fails** — an always-present container would announce on page load. Copy is fixed per reason; no company text is interpolated (DES-008, RVW-119).
- **The row stays visible** on failure and the banner says so; the change is not silently rolled back (REQ-005 AC9).
- **An unreadable payload is not a failure state**: the app degrades to the empty state with five zeros, no banner and no exception (REQ-005 AC2, AC4).
- **`?reset`**: the key is removed with `removeItem`, the parameter is stripped from the URL, and a later reload does not re-clear (REQ-005 AC10).

## Architecture Preview

### TASK-005 — the read path's guard order (RVW-110)

```
localStorage[key] ──▶ maybe-parse ──▶ array? ──▶ take first RAW_SCAN_LIMIT (1000) raw
                                                        │
                                                        ▼
                                            per-entry validation (shape → fields → id)
                                                        │
                                                        ▼
                                            drop invalid, keep first 500 VALID
                                                        │
                                                        ▼
                                              Application[] → App state
```

The order is load-bearing: capping **before** validation would let 500 junk entries shadow real ones and blank the list. The scan bound keeps cost independent of attacker-chosen payload size.

## Feature Preview

### The card's full demo, now executable end to end

```
Step 1  open the page                       → five chips at 0, empty state
Step 2  add "Acme"/"Trainer"                → row at top, Pending 1, Total 1
Step 3  add "Globex"/"Analyst", "Initech"/"Designer" → Pending 3, Total 3
Step 4  activate "Advance Acme from Pending to Applied"    → Pending 2, Applied 1
Step 5  activate "Advance Acme from Applied to Interview"  → Applied 0, Interview 1
Step 6  reload the page                     → all 3 present, Acme still at Interview
Step 7  publish to GitHub Pages, open the URL, repeat steps 1-6 → identical behaviour
```

Steps 6 and 7 are the two halves of the card that sprint 1 could not show. This is the day-6 demo, and its evidence is the campaign artefact plus the live URL.

## UX Notes

_Pending Step 2.5 — UX heuristic pass._

## Inform-tier Decisions

_Pending activity closure (Step 4)._
