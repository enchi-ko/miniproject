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
  status: approved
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
│  Initech     Designer         ┌────────────────────┐                  │
│                               │ Pending to Applied │  ← bordered button│
│                               └────────────────────┘                  │
│  Globex      Analyst          ┌──────────────────────┐                │
│                               │ Applied to Interview │                │
│                               └──────────────────────┘                │
│  Acme        Trainer          ┌─────────────────────┐                 │
│                               │ Interview to Offer  │                 │
│                               └─────────────────────┘                 │
│  Umbrella    Recruiter                       Offer                    │
│     ^ at Offer: PLAIN TEXT — no button, no disabled control,          │
│       nothing to activate (DES-006). Muted like the other inert text.  │
└──────────────────────────────────────────────────────────────────────┘
```

Interactions:

- **Activating a control advances that row one step**; the five chips recompute in the same render; the other rows keep status, text and position (REQ-004 AC1, AC4, AC5).
- **The visible label is "Pending to Applied"** — a contiguous substring of the accessible name "Advance Initech from Pending to Applied" (so label-in-name holds), which keeps the current status *scannable* in the column and drops the 80-character company out of the visible box (RVW-120). The accessible name is built as one React attribute, never composed markup.
- **Visual grammar separates the two pill-ish shapes** (RVW-121): the advance control is a **bordered button** in `theme.text` (not muted), 4px radius, `cursor: pointer`, hover background, and a visible focus ring — while the **chips stay pills** with muted-zero treatment, no pointer cursor and no hover. Two grammars, stated, so they cannot converge into "five inert pills and N confusing ones".
- **Note (RVW-127):** the visible string and the accessible name are *string-identical by construction*, but bidi/control characters in a stored company can still reorder the rendered text — that residual (RVW-115) stays open for TESTS/REVIEW; it is not settled by string identity.
- **Keyboard:** reachable by Tab, activated by Enter or Space, visible focus ring (REQ-004 AC6).
- **After Interview → Offer** the focused button unmounts, so the row `<li tabIndex={-1}>` takes focus via `.focus()` — an unfocusable `<li>` would silently drop focus to `<body>` and satisfy AC7 on paper while failing it in fact (RVW-126). The row shows a visible focus style so the user can see where they are.
- **Announcement on success** (RVW-124): the existing `role="status"` live region says "Acme advanced to Applied. Pending 2." — advance is otherwise event-silent, the same asymmetry RVW-075 fixed for adding.

### TASK-005 — load states and the failure banner

```
1) normal load, stored data present
┌──────────────────────────────────────────────────────────────┐
│  Pending 2 │ Applied 1 │ Interview 0 │ Offer 0 ║ Total 3      │
│  Initech   Designer                    [Pending to Applied]  │
│  Acme      Trainer                     [Applied to Interview]│
└──────────────────────────────────────────────────────────────┘

2) save failed — banner sits BETWEEN the chips and the list
┌──────────────────────────────────────────────────────────────┐
│  Pending 3 │ Applied 1 │ Interview 0 │ Offer 0 ║ Total 4      │
├──────────────────────────────────────────────────────────────┤
│  ⚠ Could not save — this browser's storage is full. This      │  role="alert"
│    change will be lost when you reload; your earlier          │  mounts only
│    applications are still saved.                              │  when it fires
├──────────────────────────────────────────────────────────────┤
│  Umbrella  Recruiter                   [Pending to Applied]  │  ← row stays
└──────────────────────────────────────────────────────────────┘

3) stored payload unusable (invalid JSON / every entry invalid)
┌──────────────────────────────────────────────────────────────┐
│  *no banner* — this is not a save failure, it is an empty store │
│  Pending 0 │ Applied 0 │ Interview 0 │ Offer 0 ║ Total 0      │
│  No applications to show — add one above.                     │
└──────────────────────────────────────────────────────────────┘
```

Interactions:

- **Banner placement: between the chips and the list** (RVW-123). Above the chips it would displace the very counts she is checking at that moment; below the form it would sit in the field-error zone and read as "the app rejected my entry" rather than "the write failed". `App` owns it (DES-008); one placement, stated once.
- **Two fixed strings, one per reason** (RVW-122) — no interpolation:
  - *quota* → "Could not save — this browser's storage is full. This change will be lost when you reload; your earlier applications are still saved."
  - *unavailable* → "Could not save — this browser is blocking storage (private windows often do). This change will be lost when you reload; your earlier applications are still saved."
  Both name the **cause**, the **consequence**, and the reassurance that earlier data is intact — no promised remedy that does not exist (DEC-005 removed deletion, so there is none).
- **The banner mounts only when a save fails**; an always-present container would announce on page load. A **second** failure updates the same node, so the live region announces it again (RVW-124) — "never silent" holds per event, not only per session.
- **The row stays visible** on failure; nothing is rolled back (REQ-005 AC9).
- **An unreadable payload is not a failure state**: empty state, five zeros, no banner, no exception (REQ-005 AC2, AC4).
- **Empty-state copy is deliberately neutral** (RVW-125): "No applications to show — add one above." The previous wording ("No applications yet") asserts she never had data, and after a discarded payload it would be confidently wrong — while inviting the write that overwrites the discarded blob. Distinguishing "degraded" from "first run" would need a contract change (`load()` reporting that a payload existed and was dropped) and a REQ amendment; it is **not** being slipped in at PRODUCE.
- **`?reset`**: `removeItem` only (never `clear()` on the shared origin), parameter stripped from the URL after load, no re-clear on a later reload (REQ-005 AC10).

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
Step 4  activate "Pending to Applied" on Acme → Pending 2, Applied 1
Step 5  activate "Applied to Interview" on Acme → Applied 0, Interview 1
Step 6  reload the page                     → all 3 present, Acme still at Interview
Step 7  publish to GitHub Pages, open the URL, repeat steps 1-6 → identical behaviour
```

Steps 6 and 7 are the two halves of the card that sprint 1 could not show. This is the day-6 demo, and its evidence is the campaign artefact plus the live URL.

## UX Notes

_Step 2.5 — UX heuristic pass: 0 HIGH, 4 MEDIUM, 5 LOW (RVW-120..128). All four MEDIUMs amended into the wireframe; LOWs folded into TASK-004/TASK-005 criteria or noted below._

| Finding | Sev | Disposition |
|---|---|---|
| RVW-120 | MEDIUM | **Amended** — visible label shortened to "Pending to Applied" (substring of the accessible name); keeps the status scannable and the 80-char company out of the box |
| RVW-121 | MEDIUM | **Amended** — bordered button in `theme.text`, pointer cursor, hover, focus ring; chips stay inert pills with no pointer/hover. Gap between grammars stated so PRODUCE cannot converge them |
| RVW-122 | MEDIUM | **Amended** — both fixed strings previewed, each naming cause, consequence and the reassurance that earlier data survives |
| RVW-125 | MEDIUM | **Amended** — empty-state copy neutral ("No applications to show"); the degraded state is explicitly *not* distinguished, because that needs a contract change and a REQ amendment |
| RVW-123 | LOW | **Amended** — banner between chips and list; the three conflicting placements collapse to one |
| RVW-124 | LOW | **Amended** — success announced in the existing live region; a second failed save re-announces |
| RVW-126 | LOW | **Amended** — `<li tabIndex={-1}>` with `.focus()` plus a visible row focus style; an unfocusable row would pass AC7 on paper only |
| RVW-127 | LOW | **Amended** — claim corrected: string-identical, bidi residual still open for TESTS/REVIEW |
| RVW-128 | LOW | **Noted** — Pending keeps its heavy weight even at 0 after the chain completes. Intentional: Pending is the day-to-day backlog; the numeral is still the signal and colour is never sole |

**Sprint-1 amendments verified intact:** newest-first order, muted-zero chips with the Total divider, field-error placement and clearing, `overflowWrap` on long values.

## Inform-tier Decisions

> Low-risk autonomous decisions made during preview work (Step 4 closure).

- **Visible label "Pending to Applied" rather than the full accessible sentence** — label-in-name holds, and the status stays scannable (RVW-120).
- **Banner between chips and list**, not above the chips and not in the form's error zone (RVW-123).
- **Neutral empty-state copy** — serves first run without asserting the user never had data (RVW-125).
- **Pending emphasis kept at zero** rather than tracking the largest non-zero count — a one-line rule now would invert at every chain completion (RVW-128).
- **Row-level focus for the terminal transition**, not the list container — keeps the user's place next to the row they just finished.
- **Degraded load state not visually distinguished** — deliberately deferred to a contract change, not smuggled in as copy.
