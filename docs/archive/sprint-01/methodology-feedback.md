---
gse:
  id: AUD-001
  type: methodology-feedback
  sprint: 1
  status: done
  created: "2026-12-10"
  author: agent
  traces:
    derives_from: [RVW-090, RVW-093, RVW-094, RVW-098, RVW-099, RVW-100]
---

# Methodology feedback — sprint 1

**Summary.** Six themes from 16 observations. The linking defect: *an invariant that is not
executable is a claim, not a control* — the sprint's only HIGH finding, an unenforceable coverage
floor and an unmet coach contract are the same shape. Most checks that would have caught them
already existed in the toolchain and were simply not run at activity closure.

**Routing.** The user chose "propose tickets upstream", then skipped all three proposals at the
per-ticket Gate. This document is therefore the record — the observations are kept rather than
discarded. Upstream resolution does work here (plugin manifest → `github.com/nicolasguelfi/gensem`),
so the proposals can be revisited at `/gse:integrate Axe 2` if wanted.

## T1 — Budget invisibility (HIGH)

- **Observation:** budget closed 3/3 while ~12 review-driven fix items queued outside it. The load was
  recorded as `budget_impact: "0 pts (review-driven, outside sprint task budget)"`, making it invisible
  to `sprint_velocity` and to the next sprint's planning. Full ceremony ran 11 activities in 76 minutes
  against 3 tasks in 17 — `DEC-002`'s own review trigger fired and was noticed only in a retro seed.
- **Sources:** coach `sprint_velocity` 14:12Z; `plan.yaml`; `plan-summary.md`; `DEC-002`.
- **Proposal:** `plan.yaml.budget.review_driven: {items, points_estimate}` written at REVIEW/FIX
  closure; budget and velocity read `consumed + review_driven`; every review trigger names a closure
  activity rather than a date.

## T2 — Prose discipline (HIGH)

- **Observation:** the sprint's HIGH was three artefacts asserting enforcement with no code
  (`design.md`, `applications.ts:6`, `REQ-003 AC3 → TST-013`). The coverage "Hard guardrail" had no
  thresholds. The coach contract was unmet across 7 closures and `counters.py` never ran, so the
  ≥5-transition backstop never fired. Three `methodology-deviation` DECs in one sprint.
- **Sources:** `RVW-090`, `RVW-093`, `RVW-098`; coach `process_deviation`; `DEC-001/002/009`.
- **Proposal:** run the existing `project-audit.py` checks at each closure and treat findings as
  blocking Inform; raise HIGH at TESTS closure when a declared TST has no implementing test.

## T3 — Diverging records (MEDIUM)

- **Observation:** five deterministic fields contradicted the files (`review_findings_open: 0` with 10
  open; `plan.yaml updated < created`; stale snapshot; health never computed; evidence predating its
  test). Two audit findings surfaced during this run: `review.md` uses `RVW-090 (HIGH)` 22 times with
  **zero** canonical markers, and the activity-history check reports **11/11** broken — 8 from a
  `/gse:` prefix mismatch, 3 legitimately removed at promotion.
- **Sources:** coach `workflow_health`; `RVW-038`, `RVW-100`; `AUD-001`, `AUD-002`.
- **Proposal:** read-back verification after each state write; re-evaluate `risks` at REVIEW closure;
  normalise severity markers mechanically; fix the activity comparison (strip the prefix, exempt
  pre-plan activities) — **a check with a ~100% false-positive rate teaches users to skip all checks.**

## T4 — Trace graph written late (MEDIUM)

- **Observation:** all six tasks had `traces.implements: []` while REQs said `derives_from (TASK-…)`;
  six executed cases carried no TST id; four declared TSTs had no test; `TST-014` post-dated its task's
  closure and merge.
- **Sources:** `RVW-094`, `RVW-099`, `RVW-100`.
- **Proposal:** PRODUCE writes `implements` at branch creation; a policy test requires each test file's
  `describe` to carry its TST id; `test_evidence` may not predate the test's commit.

## T5 — Quality-trend fidelity (MEDIUM)

- **Observation:** "142/142" was 42 distinct behaviours, and the pass rate was 100% before and after
  the correction, so the metric could not distinguish *stronger* from *larger*. No campaign artefact
  existed behind any earlier "pass".
- **Sources:** `RVW-092`, `RVW-093`, `TCP-001`.
- **Proposal:** `TCP-` campaigns become the only accepted evidence (`pass` without `campaign_ref` is
  invalid); report scenarios / generated cases / distinct behaviours as three numbers.

## T6 — Adversarial completeness (MEDIUM)

- **Observation:** the devil's advocate exhausted its step budget and left five items unchecked (suite
  not run, coverage not reproduced, pre-amendment DEC text unrecovered, dashboard unread). "Listed as
  unverified" reads identically to "clean" in a summary table.
- **Sources:** `review.md` §Not verified; `RVW-080`.
- **Proposal:** report `verified x/N` explicitly; split the pass (artefact integrity / execution
  integrity) when N exceeds the step budget.

## What the three coach advisories missed

The advisories captured budget, process drift and field staleness well. They did not surface:
(a) that the audit tooling **already contained** the checks that would have prevented most of this —
the failure was not missing capability but an unexecuted step; and (b) that one of those checks is
currently broken in a way that guarantees false positives, which is a worse failure mode than having
no check at all.

## Tool defect found after Axe 2 (2026-12-10)

**`dashboard.py` treated a legitimate health score of `0` as "missing".** The lookup chain

```python
val = (status.get(f"health.dimensions.{dim}")
       or status.get(f"health.{dim}")
       or status.get(dim))
```

falls through on `0`, because `0 or x` evaluates `x` in Python. Every dimension whose score is
legitimately zero therefore became `None`, `data["health"]` stayed empty, and the dashboard rendered
*"No health data yet (available after first review)"* — a message that is also wrong, since the
condition has nothing to do with a review having run.

**Evidence** (`parse_yaml_simple` probed directly): dotted lookup `health.dimensions.test_pass_rate`
→ `0`; after the `or` chain → `None`.

**Impact:** any project whose dimensions are 0 — an unmeasured baseline, or a genuinely unhealthy
sprint — sees the empty state instead of a radar, so the tool cannot display a bad score. That is the
opposite of a health dashboard's purpose.

**Local fix applied** (`.opencode/tools/dashboard.py`, two changes: explicit `None` checks instead of
`or`; empty-state text corrected). **Not committed** — it is a vendored plugin install, not project
source, and a plugin reinstall overwrites it. Worth an upstream ticket exactly like T2: a check that
cannot report a zero is a check that cannot report a problem.
