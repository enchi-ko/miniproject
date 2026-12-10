---
gse:
  type: plan-summary
  id: PLN-001
  sprint: 1
  branch: gse/sprint-01/integration
  status: done
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [INT-001]
    implements: [REQ-001, REQ-002, REQ-003, REQ-101]
    tested_by: [TCP-001]
    decided_by: [DEC-001, DEC-002, DEC-003, DEC-004, DEC-005, DEC-006, DEC-007, DEC-008, DEC-009]
---

# Sprint 1 — plan summary

**Goal (as planned):** "Day 5 — record an application and see the list with per-status counts, delivered and pushed."

**Outcome:** delivered. The goal was met as written; the demo's remaining two behaviours (advance a status, survive a reload) are sprint 2 by decision, not by slippage.

## Budget

| | |
|---|---|
| Planned | 3 points |
| Delivered | 3 points (TASK-001 1, TASK-002 1, TASK-003 1) |
| Review-driven work | 18 fix items across 5 commits — **outside the 3-point budget**, recorded rather than absorbed |

## Tasks

| ID | What | Evidence |
|---|---|---|
| TASK-001 | Vite + React + TS client, base `/miniproject/`, Vitest, lockfile, `react/no-danger` | build + TST-015; `8ad8e8c` |
| TASK-002 | Application intake — `validateDraft`, `addApplication`, inline refusal (ATDD) | TST-001..005, 008, 010, 016..018; red `73d17af` → green `2234855` |
| TASK-003 | List + status chips + derived counts (ATDD) | TST-006, 007, 009; red `780ff40` → green `d30120c` |

## Workflow actually executed

`collect → assess → plan → reqs → design → preview → tests → produce (×3) → review → fix → deliver`

Full mode as chosen (DEC-002). No activity skipped; `fix` was inserted after review, as the protocol requires with MEDIUM findings present.

## Quality evidence

- **61/61 tests passing**, 9 files; **96.29% lines / 92.85% branches** with the 60% floor enforced (campaign `TCP-001`)
- **Policy tests exist and bite** — `TST-011` proven to fail when a React import is added to the domain module
- **Sub-agents used**: requirements-analyst, security-auditor (design + impl), ux-advocate, architect, code-reviewer, test-strategist, devil-advocate, coach — 10 invocations across the sprint
- Findings raised and closed: REQS 6 (3 MEDIUM), DESIGN security 4 (3 MEDIUM), UX 9 (1 MEDIUM), REVIEW consolidated 10 (1 HIGH, 9 MEDIUM) + ~20 LOW

## Scope changes and decisions

`DEC-003` (drop Express/SQLite, client-only, GitHub Pages), `DEC-005` (no deletion, no Rejected status), `DEC-009` (merge produced work into integration before REVIEW). `DEC-001`, `DEC-002` record bootstrap-path and mode choices. All Gate-ratified.

## Deferred, with owners

- `RVW-053` — no CI workflow (sprint 2 candidate)
- `RVW-054` — CSP; contradicts a recorded design rationale, needs its own Gate (sprint 2)
- **REQ-101** — 500 apps under 200 ms in Chrome: **unverified**, browser measurement owed at the day-5 review
- `TASK-004` (advance status), `TASK-005` (persistence), `TASK-007` (publish) → sprint 2

## Retrospective seeds for COMPOUND

1. **Prose discipline is not enforcement.** The sprint's one HIGH was not a missing test but artefacts asserting enforcement that did not exist. Policy tests and thresholds had to be made executable.
2. **The coach contract was unmet for seven closures** and the state ledger was mis-written three times — all detected by review, none by validation at write time. Validated state writes are the fix, not more care.
3. **Test count is not test strength.** 142 cases were 42 distinct behaviours; the number fell to 61 when duplicates were removed, and the suite got stronger.
4. **Full ceremony at 3 points per sprint** consumed roughly the implementation time (3 tasks in 17 minutes, 11 activities in 76). `DEC-002`'s own review trigger fired; sprint 2 should decide whether to keep it.
