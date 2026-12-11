---
gse:
  id: PLN-002
  type: plan-summary
  sprint: 2
  status: done
  created: "2026-12-11"
  traces:
    derives_from: [PLN-002]
    implements: [TASK-004, TASK-005, TASK-007]
---

# Sprint 2 — plan summary (archived 2026-12-11)

## Goal

*"Day 6 — advance a status, survive a reload, publish the app to GitHub Pages."* Delivered as
**v0.2.0** at `84a4afd`.

## Mode and budget

| | |
|---|---|
| Mode | full |
| Budget | 3 / 3 consumed, 0 remaining |
| Tasks | TASK-004 (1), TASK-005 (1), TASK-007 (1) — all delivered |

## Activity flow

`collect → assess → plan → reqs → design → preview → tests → produce ×3 → review → fix → deliver`

One dynamic insertion: **review inserted `fix`** at the head of `pending` (45 findings, 2 HIGH).
No activity was skipped this sprint (`workflow.skipped: []`).

## Scope changes

1. **TASK-012 (deadlines + due-date reminder, 3 pts)** — user request during TASK-007 production.
   Captured to the pool, scheduled as sprint 3's first item (DEC-012, OQ-006). Zero points
   remained, so it could not enter this sprint.
2. **Two presentation artefacts (standup deck)** entered the diff with no TASK and no REQ. Recorded
   retrospectively under RVW-181 because the Scope Reconciliation mechanism reported "aligned" on
   it — the finding is about the mechanism. Disposition: keep, move to `docs/presentations/` under
   its own id at sprint 3.

## Coherence

- **budget_pressure:** real and material. 3/3 consumed before REVIEW began, so the fix pass had no
  points to spend; 3 of 45 findings were fixed by an explicit user decision on scope; 42 remained open.
- **velocity_risk:** flagged by the coach twice (sprint-1 and sprint-2 closures) and not adopted.
  Sprint 3 planning must give carried findings a real point value or the same shape repeats.
- **significant_scope_drift:** no.

## Outcome metrics

| Metric | Value |
|---|---|
| Tasks delivered | 3 (TASK-004, TASK-005, TASK-007) |
| Review findings | 45 (2 HIGH, 21 MEDIUM, 22 LOW) — 15 findings per delivered point |
| Findings fixed before delivery | 3 (both HIGH + the phantom trace edge) |
| Findings carried | 42 open (0 HIGH, 20 MEDIUM, 22 LOW) |
| Review rounds | 1, plus 1 FIX pass |
| Test count | 61 (sprint 1) → 112 |
| Coverage | 96.84% lines |
| Health at close | 7.5 / 10 (from 7.8 at sprint-1 close) |
| P16 counters at close | consecutive_acceptances 1 · pushback_dismissed 0 · fix_attempts 0 · first counter write in the project's history this sprint |

## Risks carried into sprint 3

- **RVW-153 (no payload schema version)** blocks TASK-012 unless settled first: a required
  `deadline` field would make every stored entry fail validation.
- **RVW-143 / RVW-184:** nothing builds before testing, so the CSP and build-output assertions run
  only when a human remembers to build.
- **RVW-155 / RVW-179:** deployment credentials sit on the build job, and `workflow_dispatch` can
  publish any ref.
- **20 findings have no owning backlog item** — the coach's standing advice is to open sprint 3
  with `src/storage.ts` as one contract task.
