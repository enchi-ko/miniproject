---
gse:
  id: PLN-003
  type: plan-summary
  sprint: 3
  status: done
  created: "2026-12-11"
  traces:
    derives_from: [PLN-003]
    implements: [TASK-009, TASK-014]
---

# Sprint 3 — plan summary (archived 2026-12-11)

## Goal

*"Make the stored list survive its own next feature, and make the evidence chain executable."*
Delivered as **v0.3.0** at `754a425`, hotfixed to `19d0461`.

## Mode and budget

| | |
|---|---|
| Mode | full |
| Budget | 3 / 3 consumed, **remediation 0** (recorded at PLAN, not implied) |
| Tasks | TASK-014 (2), TASK-009 (1) — both delivered |

## Activity flow

`collect → assess → plan → reqs → design → tests → produce ×2 → review → fix → deliver`

One dynamic insertion: **review inserted `fix`** (1 HIGH + 9 MEDIUM). `preview` was skipped — the
sprint changed no visible UI.

## Scope changes

1. **TASK-010 and TASK-011 closed** as satisfied by DEC-010 and DES-007/008 (RVW-166); they had been
   sitting `open` as a re-spend trap for the next PLAN.
2. **Deadlines (TASK-012) deferred** to sprint 4 with OQ-006 resolved (DEC-014, Notification API while
   open). Deferral was not a scheduling preference: a required field without a payload schema version
   empties every stored list.
3. **Two produce-time artefact corrections** recorded rather than silently applied: REQ-005 AC12's
   reset scope, DES-012's over-claim that saves are blocked until acknowledgement, and TST-042's
   "every malformed envelope is unreadable" (an unknown extra key is ignored).

## Coherence

- **budget_pressure:** structural. 3/3 by PRODUCE with 0 remediation, so the fix pass had no points;
  7 findings were fixed anyway. The coach's reserve advice has now been emitted three times without
  adoption — it becomes a DEC at the next planning Gate per compound T1.
- **velocity:** 3/3 delivered for the third sprint, but with four review/fix rounds this time.
- **scope drift:** none beyond the corrections above.

## Outcome metrics

| Metric | Value |
|---|---|
| Tasks delivered | 2 |
| Findings at REVIEW close | 13 (1 HIGH, 9 MEDIUM, 3 LOW) |
| Findings from the second DA pass | 5 (1 HIGH, 4 MEDIUM) — all closed |
| Findings fixed | 12 |
| Findings carried | 8 (4 MEDIUM, 4 LOW) + TASK-017 created |
| Tests | 120 → 179 |
| Coverage | 96.84 % → 97.33 % |
| CI runs | first two red, third green; **the first two failures were real product findings** |
| P16 counters at close | consecutive_acceptances 1 · pushback_dismissed 0 |

## Risks carried into sprint 4

- **TASK-017** — CI's skip guard is withdrawn until the runner's fs/env divergence is explained. The
  build assertion remains, so a missing artefact fails; a *skipped* built-output spec does not.
- **RVW-199** — the two-tab manual pass REQ-102 requires is still unrecorded.
- **RVW-192/195b** — two UX medium findings on the notice and the intent flag.
- **TASK-012 at 3 points** is the entire sprint-4 envelope with no reserve, which is the same shape
  the coach has flagged three times.
