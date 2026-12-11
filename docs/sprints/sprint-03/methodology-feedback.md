---
gse:
  type: methodology-feedback
  sprint: 3
  status: done
  created: "2026-12-11"
  traces:
    derives_from: [RVW-191, RVW-195, RVW-203, TASK-017, PLN-003]
---

# Methodology feedback — sprint 3

**Route: local export only.** No tickets submitted (the user's standing decision: these observations
are learning material for this project, not reports upstream). Every theme below is backed by a
specific artefact or command in this repository.

**Summary.** Sprint 3 designed the right contract and implemented its centre faithfully. Every serious
finding landed at a **seam**: a second write route, a shell stream, a mount-time announcement, a
swallowed promise, a flag whose meaning drifted one word. The methodology caught them — but four of
them were caught only because a *second reader* re-ran a command instead of reading a report.

---

## M1 (HIGH) — Remediation has no budget line, no owner, and no escalation

**What happened.** Sprint 2's close promised, in writing, that the budget-shape advice would become a
DEC at the next planning Gate. **No such DEC exists.** Sprint 3 then closed with 3/3 consumed, zero
remediation, and **8 of 8 open findings unowned** in the backlog.

**Where to see it.**

```
.gse/plan.yaml            budget: 3/3, remediation: 0  (recorded, never acted on)
docs/sprints/sprint-02/plan-summary.md   "becomes a DEC at the next planning Gate"  <- not written
.gse/backlog.yaml         8 findings, 0 owning tasks
```

**The principle.** A promise recorded in a closing document is not a mechanism. Advice repeated three
times without adoption is a signal that the *Gate* is in the wrong place — not that the user is
ignoring it.

**Correction.** Either price remediation at PLAN with a hard floor, or make the review's findings
create their own pool task automatically. Prose escalation has now failed three times.

---

## M2 (HIGH) — A check that cannot fail is not a check

**What happened.** Three instances in one sprint, all of the same shape:

| Instance | What it looked like | What it was |
|---|---|---|
| `TST-050` | "asserts the skip guard exists" | asserted the *text* of a guard nobody had proven could fire |
| `RVW-191` | "the guard is dead — 52 bytes measured" | the measurement was wrong; the guard was never blind |
| `ci.yml` header | "the guard step catches skipped tests" | described a step the same commit had removed |

**Where to see it.** `src/policy.test.ts` (TST-050), `git show c8a75c8` (the withdrawal),
`.github/workflows/ci.yml` (header corrected at COMPOUND).

**The principle.** A test that reads configuration proves configuration. A guard whose firing branch
has never executed is a comment with a step name. The two questions that make any check honest:
*what observation would make this fail?* and *if it never ran, could I tell?*

**Correction.** For every guard: one test that makes it fire, one mutation that proves the test bites.

---

## M3 (HIGH) — Records are hand-maintained one activity after the truth exists

**What happened.** COMPOUND recomputed twelve figures and **five were wrong**: findings 13→14, fixed
12→10 (one was withdrawn, not fixed), carried 8→7, rounds "four"→five, timestamps drifting by +17,
+117 and +78 minutes rather than a constant offset. The status vocabulary cannot even express
"half fixed" — `RVW-195` reads `fixed` while `RVW-195b` is open.

**Where to see it.** `docs/sprints/sprint-03/review.md` statuses vs the prose summaries;
`release.md` before the v0.3.1 note; `git log --format='%cI'`.

**The principle.** Every number in a summary is a copy, and every copy drifts. The sprint that spent
its whole budget on data integrity hand-maintained its own records by hand.

**Correction.** `LRN-002`'s three recomputations, applied at *activity closure* rather than at
compound: count from the artefact, timestamp from git, resolve every id.

---

## M4 (HIGH) — Reviewer liveness improved; coach liveness did not

**What happened.** Two review perspectives returned empty output; both were **re-dispatched and
reported** — the right move, and a genuine improvement on sprint 2. Meanwhile the coach produced
eight ledger entries **all timestamped at the sprint opening**, and **none** at any of the nine
activity closures, despite `coach.enabled: true`. The counters were stale again at close (9
transitions, last write before the sprint began).

**Where to see it.** `.gse/status.yaml → workflow_observations` (8 entries, one timestamp);
`counters_health` output at close.

**The principle.** "Ran and had nothing to say" and "never ran" look identical in a green report.
The fix is structural: write the observation in the same transaction as the closure, not in a
separate optional step.

**Correction.** Make coach invocation part of the closure write, or record a DEC that this project
does not use the coach. A third sprint of silence-as-observation would be laundering.

---

## M5 (MEDIUM) — Dispositions keyed to the wrong noun

**What happened.** `preview` was skipped with the reason "sprint 3 changes no visible UI". It added a
`role="status"` notice, a copy affordance with success *and* failure copy, and a cross-tab reload
prompt — then produced **two UX findings** on exactly those surfaces.

**Where to see it.** `.gse/plan.yaml → workflow.skipped`; RVW-192 and RVW-193.

**The principle.** A skip records a *reason*, and a reason can be wrong. "No UI change" was true of
the design's intent and false of the implementation's effect.

**Correction.** Let the skip be re-checked at REVIEW: if findings land on a surface the skip claimed
not to touch, the skip is a finding.

---

## What this sprint got right (worth keeping)

- **Mutation evidence as a gate**: every fix proved its test fails without it. Two HIGHs rest on that.
- **Withdrawing an unproven guard**: the CI skip guard was removed rather than shipped green. The
  release notes state the goal as *unmet* — that is the honest form of failure.
- **Re-dispatching empty reports** instead of recording silence as approval.
- **Recomputing before reporting**: this document exists because the compound refused to quote.

## The pattern across three sprints

Finding density **10 → 45 → 18** (3.3 → 15 → 6 per point) is not a capacity signal; it tracks how much
of the work was *contract* versus *feature*. What is stable is the failure class: every sprint's worst
defect was a **claim that outran its evidence** — sprint 2's "cap fixed", sprint 3's "52 bytes",
sprint 3's "preview not needed". The countermeasure is the same each time, and it is cheap: re-run the
command.
