---
gse:
  type: compound
  sprint: 1
  branch: gse/sprint-01/integration
  traces:
    derives_from: [RVW-090, RVW-091, RVW-093, RVW-094, RVW-098, RVW-099, RVW-100, DEC-001, DEC-002, DEC-009]
    implements: []
    tested_by: [TCP-001]
    decided_by: [DEC-002, DEC-003, DEC-005, DEC-006, DEC-008]
  status: draft
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Capitalization — Sprint 1

> **Alignment report:** [alignment.md](alignment.md) — requirements ↔ tests check and next-sprint carry-over, written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode only).

Sprint 1 delivered `PLN-001` (`docs/sprints/sprint-01/plan-summary.md`): three 1-point tasks
(TASK-001 scaffold, TASK-002 intake, TASK-003 list + chips), 61/61 tests, 96.29 % lines
(campaign `TCP-001`), tag `v0.1.0`, one HIGH and nine MEDIUM review findings all closed, two
findings explicitly deferred (`RVW-053` CI, `RVW-054` CSP).

## Axe 1: Project Capitalization

_What was learned during this sprint that improves future production._

### What Went Well

| Item | Impact | Reusable? |
|---|---|---|
| **Framework-free domain module** (`DES-001` / `DEC-006`) | `REQ-002` AC1 (mixed-status counts) and `REQ-101` (500 applications) became plain unit tests (`TST-006`, `TST-007`, `TST-014`) instead of renders; the whole 61-case suite runs in 9 files with no browser. | Yes — the rule to reuse: when a criterion cannot be reached through the UI *this* sprint, put the rule behind a boundary the test can call directly. |
| **Gate contracts written before the code that must obey them** (`DES-005` / `DEC-008`) | Three MEDIUM security findings were closed as design text at zero sprint-1 code cost; TASK-005 (sprint 2) inherits a validated read path instead of discovering it. | Yes — hardening is cheapest when the implementing code does not exist yet. |
| **Evidence honesty on `REQ-101`** | The jsdom proxy measured 341.5 ms against a 200 ms target; the number was disclosed, the target was **not** raised, and the REQ carries `unverified as of 2026-12-10` (`reqs.md:101`, `TCP-001`). | Yes — a red metric stated as red is reusable; a green metric that was never measured is not. |
| **Policy tests proven to bite** (`TST-011`/`012`/`013`, FIX for `RVW-090`) | Appending `import { useState } from "react"` to `src/domain/applications.ts` made `TST-011` fail (`1 failed \| 4 passed`); the invariant is machine-checked, not asserted in a comment. | Yes — the acceptance test for a policy test is "make it fail on purpose, then restore". |
| **ATDD history preserved in git** | Red `73d17af` → green `2234855` (TASK-002); red `780ff40` → green `d30120c` (TASK-003); delivered with `--no-ff` (`57ea0b7`) so both pairs survive in history. | Yes — `--no-ff` on DELIVER is what makes the ATDD claim auditable a sprint later. |
| **Seven-perspective review, theme-consolidated** | ~60 raw findings collapsed to 1 HIGH + 9 MEDIUM + ~20 LOW; the HIGH was raised independently by four perspectives, which is why it was treated as established rather than as opinion (`review.md`). | Yes — convergence of independent perspectives is a cheap truth signal. |

### What Could Be Improved

| Item | Root Cause | Action |
|---|---|---|
| **Declared enforcement that did not exist** — `test-strategy.md` declared a 20 % policy layer; `design.md:50` asserted `react/no-danger` enforcement; `grep` found one *comment* (`RVW-090`, HIGH) | Strategy and design were written against intent, then never re-checked against the executable surface before DELIVER | Every "`enforces`"/"invariant" line must name the test file **and** TST id in the same edit; add a policy test that scans `test-strategy.md` for TST ids with no matching test |
| **State ledger written without validation** — four duplicate `notes:` keys with misattributed timestamps, `plan.yaml updated < created`, `review_findings_open: 0` with 10 open (`RVW-086`, `RVW-084`, `RVW-089`; coach `workflow_health` 14:12) | `.gse/*.yaml` edited by free-hand rewrite; a first repair even matched `activity_history:` inside an evidence string (`review.md` "Repairs") | A validated writer (parse → assert schema → write) for every state file, not more care |
| **Coach contract unmet for seven closures** — `workflow_observations` stops at `12:54:42Z`; REQS, DESIGN, PREVIEW, TESTS and 3 PRODUCE closures left no entry (`RVW-098`) | The closure ritual was not bound to the atomic `status.yaml` write | Derive the check from the files: `project-audit.py --check coach` now flags "coach enabled, ledger empty"; run it at `/gse:go` |
| **Review work invisible in the budget** — 18 fix items ≈ the whole 3-point task budget, recorded as `budget_impact: "0 pts (review-driven)"` (coach `sprint_velocity` 14:12) | Budget tracks planned TASKs only; fix work has no field | Add a review-driven line to `plan.yaml.budget` and let `complexity_budget` health read the sum |
| **Test count used as a strength signal** — "142/142" was 42 distinct behaviours; the count fell to 61 when duplicates were removed (`RVW-092`) | The number of generated cases is easy to inflate and easy to quote | Report "scenarios + generated cases" separately; `TCP-001` already separates what the coverage number does and does not mean |
| **Styling treated as an implementation detail** — the intake form was the only unstyled component; three components used three conventions until `RVW-097` forced `src/styles/theme.ts` | A visual convention was never a recorded decision, so it defaulted to whatever each component did | Record the styling convention at DESIGN (or as an Inform-tier decision) when a UI sprint has three or more components |

### Patterns Discovered

_Reusable patterns, techniques, or approaches worth remembering._

1. **Contract ahead of code** — write the Gate-tier contract for a not-yet-built layer (`DES-005` for TASK-005) at DESIGN, when amending it costs a paragraph instead of a rewrite. Evidence: four security/reliability findings closed as text (`DEC-008`).
2. **Fixture injection over UI reachability** — when a criterion needs state the sprint cannot produce through the UI, pass the state to the pure function (`countByStatus` with 3 mixed applications, `REQ-002` AC1) and state the verification level inside the AC. The end-to-end version is then owed, not assumed.
3. **Instrument split for a performance criterion** — two named instruments, one implemented proxy and one owed real measurement (`TST-014`), rather than a proxy silently renamed into a pass. The debt is visible in three places (`reqs.md`, `test-strategy.md`, `TCP-001`).
4. **Boundary as a test, not a comment** — an architectural rule becomes real when a file under `src/` fails on violation (`src/policy.test.ts`), and the test was validated by deliberately breaking the rule.
5. **Theme consolidation before triage** — seven review reports merged into one finding list keyed by severity, each finding naming its source perspectives (`RVW-090` ← 020/040/050/060/080). Without this, the same defect gets fixed three times or missed once.

### Best Practices Confirmed

1. **Gate with a named excluded alternative and consequence horizons** — `DEC-003` excluded the Express/SQLite tier *because the user's own Pages requirement made it unrunnable*, and the review could then check `INT-001`'s five behaviours were all still owned ("DEC-003/DEC-005 lost nothing"). A Gate whose exclusion is reasoned is auditable a sprint later; one that only records the winner is not.
2. **Red test proven failing before the code** — both code tasks have a red commit and a green commit in history; the one place the claim was overstated was caught by review, not by the agent (`RVW-094`).
3. **Refusing to green an unverified metric** — `REQ-101` stays `Should` + `unverified` rather than being promoted by a slower instrument's number.
4. **One campaign artefact per canonical run** — `TCP-001` is the first test report in the project and it carries environment, per-file coverage, the threshold-fires proof and an explicit "what this number does not mean" section.
5. **A single append-only array with derived counts** (`DES-003`) — no counter drift by construction; `REQ-002` AC4 is an invariant of the shape, not a discipline.

### Technical Debt

_Candidates only — no TASK was created by this run. Sizes are indicative._

| Debt item | Impact | Remediation (candidate) |
|---|---|---|
| **`REQ-101` browser measurement owed** — 500 applications under 200 ms in Chrome stable, median of 5, never measured; `TST-014` only asserts the jsdom proxy | The app's only performance claim is unproven; the day-5 review committed to the number | Measure in Chrome, record in a `TCP-` campaign, then flip `REQ-101` to verified or open a performance task. Sprint-2 candidate, ~0.2 pt. |
| **No CI** (`RVW-053`, deferred) — `npm ci`, audit and lockfile-drift are prose commitments; no `.github/workflows/` | Build reproducibility and supply-chain claims depend on discipline | Add a workflow running `npm ci` + `vitest run --coverage` + `build`. Sprint-2 candidate, ~0.5 pt, pairs naturally with TASK-007 (Pages publish). |
| **CSP decision contradicts its own rationale** (`RVW-054`, deferred) — the security pass contested `design.md`'s dismissal | A recorded rationale is wrong; deferring it silently would launder it | Open a Gate at sprint-2 DESIGN, decide CSP or record why not. Sprint-2 candidate. |
| **`TST-015` is not executable** — build smoke is evidenced by `npm run build` + `npm run smoke:dev`, but `--run TST-015` runs nothing | One declared test in the strategy has no code (the residue of `RVW-090`, narrowed) | Encode the three build assertions in a test, or reclassify `TST-015` as a campaign step. Candidate, ~0.2 pt. |
| **"80 characters" is undefined as a unit** (`RVW-036`) — implemented as UTF-16 code units | A future emoji or combining-accent change silently shifts the boundary | Amend `REQ-001` AC5 to name the unit. Candidate, doc-only. |
| **Storage seam unassigned** (`RVW-064`) — `DES-005` promises a quota message and a `?reset` reader; the component table names neither owner | The contract exists but no component is accountable for two of its clauses | Assign both in sprint-2 DESIGN when `storage.ts` is specified. Candidate, no cost. |
| **`STATUS_ORDER` doubles as the membership whitelist** (`RVW-065`) | A future status that is not in the linear chain breaks counts, or is silently dropped | Separate `STATUS_ORDER` (chain) from `STATUS_MEMBERS` (allowed values). Candidate, ~0.2 pt, only when a non-chained status is wanted. |
| **No E2E layer** (deferred by design in `test-strategy.md`) | Sprint 2's click-to-advance and reload are the first behaviours no browser test covers | Playwright or the existing `scripts/smoke-dev.mjs` pattern extended at TESTS sprint 2. Candidate, ~0.5 pt. |
| **No deletion, no Rejected status** (`DEC-005`) | Chips overstate live applications; a mistyped entry cannot be corrected | `DEC-005`'s own review trigger: after the day-6 demo, if a mistyped entry is noticed. Candidate, ~1 pt each. |
| **Property test is seeded lists, not arbitrary distributions** (`RVW-092` residue) | The fix replaced a forced loop with 20 seeded lists + one 500-entry list; an adversarial distribution could still slip | Generate arbitrary per-status distributions once the storage boundary lands. Candidate, LOW, ~0.2 pt. |

### Learning Notes Generated

_No `LRN-` note was written this sprint._

| Note | Topic | Trigger |
|---|---|---|
| not written (declined) | Traceability as an executable claim — why `REQ-003` AC3 tracing to a non-existent `TST-013` was the sprint's most expensive defect | Offered at `/gse:fix` start; response `not-now` (`.gse/status.yaml → learning_preambles`, 14:13Z). Per P14 it is re-offered at sprint 2, not dropped. |

## Axe 2: Methodology Capitalization

_What worked and what did not in the GSE-One methodology itself this sprint.
Aligned with compound.md activity §2.1–§2.6 — Axe 2 (Methodology Capitalization) steps._

### Observations Gathered

Sources scanned: `review.md` (all findings + fix pass), `.gse/decisions.md` (`DEC-001..009`),
`.gse/status.yaml → workflow_observations` (6 raw sprint-1 entries), `activity_history` (10
closures), `plan-summary.md` (budget, workflow, retrospective seeds), `plan.yaml`
(`coherence.scope_changes`, `risks`), `TCP-001`, and two targeted deterministic checks —
`project-audit.py --check review-severity-format,coach-observations,activity-history,test-reports`
(run 2026-12-10T14:29Z) returned `AUD-001` and `AUD-002`, which are rows 9 and 16. The three coach
advisories already in `workflow_observations` are rows 1, 4 and 7.

| # | Observation | Source | Theme | Severity |
|---|---|---|---|---|
| 1 | Budget closed 3/3 with ~12 fix-now items queued outside it, and sprint 2 already shaped at another full 3 points with zero reserve. Recording `budget_impact: "0 pts (review-driven)"` makes the load invisible rather than visible. | coach `sprint_velocity`, `status.yaml` 14:12Z; `plan.yaml:76`; `plan-summary.md:29` | T1 Budget invisibility | HIGH |
| 2 | Full-mode ceremony consumed roughly the implementation time: 11 activities in 76 minutes against 3 tasks in 17. `DEC-002`'s own review trigger ("day-5 review, if ceremony consumes implementation time") fired and had to be noticed in a retrospective seed, not by the plan. | `DEC-002`; `plan-summary.md:68`; `activity_history` 13:16–14:23 | T1 Budget invisibility | MEDIUM |
| 3 | `testing.coverage.minimum: 60` is labelled a Hard guardrail, but no `coverage.thresholds` existed and the test script ran without `--coverage`; nothing could fail on it until FIX (`RVW-093`). | `RVW-093`; `vite.config.ts:18-25`; `package.json:17` | T2 Prose discipline | MEDIUM |
| 4 | Mandatory steps executed by prose discipline only: coach contract unmet across 7 closures, state ledger mis-written twice (found by review, not by validation), three `methodology-deviation` DECs in one sprint (`DEC-001`, `DEC-002`, `DEC-009`), `counters.py` never ran so the ≥5-transition backstop never fired either. | coach `process_deviation`, `status.yaml` 14:12Z; `RVW-098` | T2 Prose discipline | HIGH |
| 5 | The sprint's one HIGH: the strategy declared a 20 % policy layer, `design.md:50` asserted `react/no-danger` enforcement and `applications.ts:6` carried a comment claiming `TST-011` "enforces" the boundary — while `REQ-003` AC3's only traced test (`TST-013`) did not exist. | `RVW-090`; `test-strategy.md:163-221`; `design.md:50` | T2 Prose discipline | HIGH |
| 6 | Three `methodology-deviation` DECs in one sprint is above any written rate. Each was individually justified (`DEC-001` adopt-vs-intent, `DEC-002` mode, `DEC-009` merge-before-review); none was flagged as a pattern at the time. | `DEC-001`, `DEC-002`, `DEC-009` | T2 Prose discipline | LOW |
| 7 | Five deterministic fields contradicted the sprint's own files: stale `task_status_snapshot`, `review_findings_open: 0` with 10 open, `plan.yaml updated` earlier than `created`, health never computed (`last_computed: ""`), TASK-003 evidence predating `TST-014`. | coach `workflow_health`, `status.yaml` 14:12Z; `RVW-100` | T3 Diverging records | MEDIUM |
| 8 | `plan.yaml.risks[0]` still says `OQ-002` "is still unresolved and blocks TASK-004" a sprint after `DEC-005` resolved it — the risk block is written at PLAN and never re-evaluated. | `RVW-038`; `plan.yaml:93-95` | T3 Diverging records | LOW |
| 9 | `review.md` writes `RVW-090 (HIGH)` where the canonical form is `RVW-090 [HIGH]`; the deterministic audit check `review-severity-format` exists precisely for this drift, and it fires on the sprint's own review file (`AUD-001`: 22 findings in parentheses, 0 canonical). | `review.md:44`; `project-audit.py` check 5; `AUD-001` (run 2026-12-10T14:29Z) | T3 Diverging records | LOW |
| 10 | REQ↔TASK traceability ran backwards: each REQ said `derives_from (TASK-00N)` and every TASK had `traces.implements: []`, so per-task coverage and Scope Reconciliation had nothing to compare on the requirement side. | `RVW-099`; `reqs.md:49,67,84,101`; `backlog.yaml` | T4 Trace graph written late | MEDIUM |
| 11 | Six executed test cases mapped to no `TST` id while four declared TSTs had no test; the ATDD claim ("3 acceptance files unchanged") was true but narrower than it read (a fourth acceptance test was added by the implementation commit). | `RVW-094`; `git diff 73d17af 2234855 -- '*test*'` | T4 Trace graph written late | MEDIUM |
| 12 | `TST-014` was authored after TASK-003 was marked produced/merged and the evidence timestamp preceded the test — "the task closed with this evidence" was not what happened. | `RVW-100`; `activity_history` 13:59:47Z | T4 Trace graph written late | MEDIUM |
| 13 | "142/142" overstated breadth: 101 cases came from one loop over balanced fixtures, so the sum-equals-total assertion was arithmetically forced; 42 distinct behaviours. Pass rate was 100 % before and after the correction. | `RVW-092`; `TCP-001` "What this number does and does not mean" | T5 Quality trend fidelity | MEDIUM |
| 14 | Before FIX, every `test_evidence.status: pass` rested on a prose summary string; no campaign artefact, timestamped report or per-file table existed anywhere on disk. | `RVW-093`; `TCP-001` header | T5 Quality trend fidelity | MEDIUM |
| 15 | The devil's advocate exhausted its step budget partway through: it did not run the suite, could not reproduce coverage, did not recover `DEC-009`'s pre-amendment text, and did not read `dashboard.html`. Its five unchecked items are listed — but "listed" is not "reviewed". | `review.md:24-27`, "Not verified" | T6 Adversarial completeness | MEDIUM |
| 16 | The deterministic `activity-history` check reports **all 11** completed activities as disagreeing with `status.yaml` (`AUD-002`). Eight are a pure vocabulary mismatch — plan.yaml writes `reqs`, status.yaml writes `/gse:reqs` — and three (`collect`, `assess`, `plan`) are structurally absent because `activity_history` is reset at sprint promotion by design. A check that fires on 11 of 11 cannot surface the one silent skip it was written for, and trains the reader to ignore it. | `AUD-002` (run 2026-12-10T14:29Z); `status.yaml:217-256`; `plan.yaml:33-66` | T3 Diverging records | MEDIUM |

### Themes (Consolidated)

| Theme | Effective practices | Friction points | Missing capabilities | Improvement proposal |
|---|---|---|---|---|
| **T1 Budget invisibility** (rows 1, 2) — the budget counts planned TASKs and nothing else, so the largest cost of the sprint (review-driven rework) is recorded as zero and the plan's own review triggers fire unobserved | Budget arithmetic is explicit and honest about what it counts; `plan-summary.md` states review work is "outside the 3-point budget, recorded rather than absorbed" | No field exists for review-driven effort, so `complexity_budget` health and `sprint_velocity` read a 3/3 that felt like 6; `DEC-002`'s review trigger had no scheduled evaluation date, only a phrase | A second budget line and a trigger-evaluation step | Add `plan.yaml.budget.review_driven: {items, points_estimate}` written by REVIEW/FIX closure; have `complexity_budget` and `sprint_velocity` read `consumed + review_driven`; give every `review trigger` a **named activity closure** at which it is re-read (not a free-text date). |
| **T2 Prose discipline** (rows 3, 4, 5, 6) — controls that are documented but not enforced: the coach contract, the state-write ritual, the coverage floor, the "enforces" claim, and the deviation budget | Hard guardrails and invariants are *written down* in one place and are specific enough to be checked mechanically; every violated claim was recoverable and was recovered | Each control's only executor was the agent remembering it; the checks that would have caught most of these existed (`test-reports`, `coach-observations`, `workflow-artefacts`) but were not run during the sprint, and the coverage floor plus the "enforces" claim have no deterministic check at all | A closure step that runs the checks instead of trusting the ritual, and a check for declared-but-absent tests | Make `/gse:go` and every activity closure run `project-audit.py --check traceability,coach-observations,test-reports,workflow-artefacts` and treat a finding as a **blocking Inform** (one line, must be resolved or recorded as a DEC- before the next activity starts). Add check: a TST id declared in `test-strategy.md` with no implementing test is a HIGH at TESTS closure, not at REVIEW. |
| **T3 Diverging records** (rows 7, 8, 9, 16) — deterministic fields, formatted findings and cross-file vocabularies diverge from the facts they describe, and nothing reads them back; where a checker does exist, it fires so often that it stops being read | Divergence was *detectable* — every one of the five field contradictions was resolved by noticing that two artefacts disagreed, i.e. the redundancy is what saved it; the audit checks exist and are cheap to run | Fields have writers but no readers; `risks` is written at PLAN and never revisited; canonical output formats drift when a consolidated report is hand-written; the `activity-history` check compares `reqs` against `/gse:reqs` and therefore reports 11 of 11 as broken | A read-back verification pass, plus checks calibrated to fire only on real defects | After each state write, re-read the field and assert it against the artefact it describes (`review_findings_open` ← count of open `RVW-` rows; `task_status_snapshot` ← `backlog.yaml`); re-evaluate `plan.yaml.risks` at REVIEW closure; normalise severity markers mechanically (the audit's `--fix` already has a fixer); strip the `/gse:` prefix from both sides of the activity comparison and exempt the pre-plan activities the sprint-promotion reset removes by design — a check with a ~100 % false-positive rate is worse than no check, because it teaches the reader to skip all of them. |
| **T4 Trace graph written late** (rows 10, 11, 12) — trace links are added when someone remembers, so they describe history after the fact instead of enabling checks during it | The links that *were* written enabled real findings (`RVW-099` was found by reading them; `REQ-003` AC3's empty trace was the HIGH's evidence) | `TASK.traces.implements` was empty for all six tasks; test files carried behaviour without TST ids; a TST could be authored after its task closed | Trace links created by the activity that creates the thing | Write `TASK.traces.implements` at branch creation in PRODUCE (before code); require every test file's top-level `describe` to carry its `TST` id, enforced by one policy test; refuse a `test_evidence` stamp whose `campaign_ref` timestamp precedes the test file's commit. |
| **T5 Quality trend fidelity** (rows 13, 14) — the metrics meant to show quality improving could not distinguish a stronger suite from a larger one, and had no artefact behind them | The sprint produced the right artefact in the end (`TCP-001`), including a section stating what the number does not mean; the correction *lowered* the count and raised the strength | Pass rate 100 % was identical before and after the fix; the campaign artefact did not exist for any earlier "pass"; generated cases inflate counts silently | A campaign artefact as the unit of evidence, and a strength metric separate from the count | Make `TCP-` campaigns the only accepted evidence (a `test_evidence.status: pass` without `campaign_ref` is invalid); record "scenarios / generated cases / distinct behaviours" as three numbers in the campaign header; let `quality_trends` read campaigns, not `pass_rate`. |
| **T6 Adversarial completeness** (row 15) — an adversarial reviewer that runs out of steps reports "no finding" for what it never checked, which reads identically to "clean" | The pass was honest: it listed exactly what it did not verify, and it still sourced the sprint's HIGH (`RVW-080`) and co-sourced six of the nine MEDIUMs (`RVW-091`, `RVW-092`, `RVW-093`, `RVW-094`, `RVW-098`, `RVW-100`) | No budget contract between the orchestrator and the devil's advocate; "unverified" is prose in a section, not a counted outcome | A scoped, countable adversarial brief | Give the devil's advocate an explicit N-item verification checklist (run suite, reproduce coverage, read dashboard, re-read every amended DEC, check commit trailers) and report `verified x/N` as a finding-level number; split the pass into two runs (artefact integrity / execution integrity) when N exceeds the step budget. |

### Closure Gate Outcome

- **Observations collected:** 16
- **Themes identified:** 6
- **Route chosen:** **GitHub tickets first, then local export as fallback.** Correction to the
  pre-Gate note below: the upstream *does* resolve — the plugin manifest (`.opencode/gse.json`) names
  `github.com/nicolasguelfi/gensem` — so tickets were executable once `github.enabled` was set to
  `true` (user choice, recorded in `config.yaml`).
- **Per-ticket Gate outcome (2026-12-10):** T1 (review-driven budget), T2 (closure checks must run
  existing audits) and T4 (trace graph written during the work) were **all skipped by the user**.
  Nothing was submitted; `.gse/compound-tickets-draft.yaml` records all three as `skipped`.
- **Fallback applied:** because skipping every ticket would otherwise discard six consolidated themes,
  `docs/sprints/sprint-01/methodology-feedback.md` was written as the local record. This is stated
  rather than silent — discarding the observations would reproduce the very failure T2 describes.
- **Original pre-Gate note (kept for accuracy):** `config.yaml → github.enabled: false` and
  `github.upstream_repo: ""`, so routes 2 and 3 appeared unavailable until an upstream was resolved.
- **References:**
  - `methodology-feedback.md`: not produced (awaiting the route decision)
  - `compound-tickets-draft.yaml`: not produced (awaiting the route decision; upstream unresolved, so proposals stay in the report)
- **Workflow ledger:** 6 raw sprint-1 observations across 6 axes (`sprint_velocity`, `workflow_health`, `process_deviation`, `pedagogy`, `profile_calibration`; one entry each) plus 9 sprint-0 entries. Condensation into `summarized: true` entries (skill §2.7) is **not** performed here — this sub-agent does not write `.gse/status.yaml`; the orchestrator owns that state write at closure.

#### Proposed themes in ticket shape (for the Gate, not submitted)

Ordered by severity and capped at 3 (`compound.max_proposed_issues_per_sprint`). T1 and T2 are the
HIGH pair; T4 is the third. T3, T5 and T6 would go to the local export only.

1. **T1 — Count review-driven work in the sprint budget** (`enhancement`). Observation: 18 fix items on a 3/3 sprint recorded as `budget_impact: "0 pts"`; sprint 2 shaped at 3/3 with zero reserve. Sources: coach `sprint_velocity` 14:12, `plan.yaml:76`, `plan-summary.md:29`. Proposed change: `plan.yaml.budget.review_driven` written at REVIEW/FIX closure; `complexity_budget` and `sprint_velocity` read the sum.
2. **T2 — Run the deterministic checks at closure instead of trusting the ritual** (`bug`). Observation: four prose-only controls failed in one sprint (coach ledger empty, state corruption, coverage floor with no threshold, policy tests absent) although `project-audit.py` already had checks for them; all were found by review. Sources: `RVW-090`, `RVW-093`, `RVW-098`, coach `process_deviation` 14:12. Proposed change: closure runs `--check traceability,coach-observations,test-reports,workflow-artefacts`; a TST declared without an implementing test is HIGH at TESTS closure.
3. **T4 — Create trace links in the activity that creates the thing** (`enhancement`). Observation: all six tasks had `traces.implements: []`; six tests had no TST id; `TST-014` post-dated its task closure. Sources: `RVW-094`, `RVW-099`, `RVW-100`. Proposed change: PRODUCE writes `implements` at branch creation; a policy test requires every test file's `describe` to carry its TST id; a `test_evidence` stamp may not precede the test's commit.

## Axe 3: Competency Capitalization

_User's learning journey — update notes, competency map, propose next topics.
Aligned with compound.md activity §3 — Axe 3 (Competency Capitalization) steps._

### Learning Notes Updated / Created

| LRN- | Topic | Source (sprint evidence) | Note file |
|---|---|---|---|
| — | None created this sprint | The single lesson offered (traceability as an executable claim) was declined `not-now` at `/gse:fix` start, `.gse/status.yaml → learning_preambles` | none (re-offer at sprint 2, per P14) |

### Competency Map Updates

_No competency map exists in `.gse/profile.yaml` (it holds `dimensions` and `learning_goals` only),
so this table records observations for the orchestrator to persist, not a diff it can apply._

| Area | Before | After | Evidence |
|---|---|---|---|
| **Gate reading / decision participation** (declared learning goal: "sprint / Gate / traceability cycle") | unobserved | **Practised at high volume, low pushback** — 9 Gates in one day, 0 `Discuss` selections, elaborate option sets accepted at expert density | `DEC-001..009`; coach `profile_calibration` 14:12 ("Signals: 9 Gates, 0 Discuss selections"); `consecutive_acceptances` stayed 0 only because `counters.py` never wrote |
| **Cost/schedule reasoning** | unobserved | **Demonstrated** — asked "which is fastest?" before accepting the re-slice, and the Pages requirement that decided `DEC-003` came from the user, not the agent | `DEC-003` Context/Options ("plus the user's question 'which is fastest?'"); `DEC-003` Chosen (user asked for a GitHub Pages live link) |
| **Test-first / ATDD** | unobserved | **Exposed but not yet internalised** — the red-green pairs exist in history, yet the sprint's most-quoted number ("142/142") was a count, and the ATDD claim needed a review to be narrowed | `RVW-092`, `RVW-094`; `TCP-001` |
| **Traceability as a mechanism** | unobserved | **Deliberately deferred** — declined the lesson `not-now`; the sprint produced three trace defects, which is exactly the material the lesson would have used | `learning_preambles` (14:13Z); `RVW-094`, `RVW-099`, `RVW-100` |

### Proactive LEARN Proposals

1. **"What a Gate is actually asking you"** — 9 Gates, 0 `Discuss`, and a declared learning goal that *is* the Gate cycle. The concrete material: `DEC-003`, where the option that got chosen was forced by the user's own Pages requirement, and `DEC-001`, where the user asked to see both paths before choosing. Teaches the anatomy (decision / options / consequence horizons / excluded alternative) and when `Discuss` is the productive answer rather than a delay. ~15 min, deep session.
2. **"Red → green: why the first commit of a task is a failing test"** — grounded in `73d17af → 2234855` and `780ff40 → d30120c`, and in `RVW-094` where the claim was true but narrower than it read. Teaches ATDD as *evidence* (what a reviewer can check a sprint later) rather than as ceremony. ~5 min, quick overview; deep session on request.

**Decision (2026-12-10):** Proposal B — *"Red → green: why a task's first commit is a failing test"* —
was **accepted** and delivered as quick mode; the note is `docs/learning/LRN-001-red-green.md`.
Proposal A (what a Gate is asking you) was **not taken**; it remains available for sprint 2. The
traceability lesson was not re-offered (declined `not-now` at FIX start; re-offer in sprint 2).
`learning_preambles` records 2 of the 3 permitted preambles used this sprint.

Original note kept: proposals were **pending user decision** — no LRN note is written until the user accepts; per P14
the preamble is offered at the next activity start, not enforced here.

Not re-offered: traceability as an executable claim (declined `not-now`, re-offered at sprint 2 per P14).

**Profile-calibration note for `/gse:hug --update`:** the coach recorded one unresolved hypothesis at
sprint-1 review — either the profile under-states the user's level (`intermediate → advanced`) or the
Gates were accepted without being read. This sprint produced a second signal of the same shape (9
Gates, 0 `Discuss`, expert-density prose accepted). It is still one signal type against a threshold of
3, so no update is proposed now; the second observation is due at sprint 2.

## Integration Outcomes

*Populated by `/gse:integrate` (Axe 2 routing) — runs after COMPOUND. Empty until integration runs.*

### Submitted Issues

| Source observation | Target | Issue URL |
|---|---|---|
| — (integration not yet run) | — | — |

### Deferred

| Source observation | Reason | Re-propose when |
|---|---|---|
| Theme T1 (budget invisibility) | awaiting the Closure Gate route decision; upstream repository unresolved (`github.enabled: false`) | at `/gse:integrate` Axe 2, or when an upstream repo is configured |
| Theme T2 (prose discipline) | same | same |
| Theme T4 (trace graph written late) | same | same |
| Themes T3, T5, T6 | over the 3-ticket cap; local export only | if the same theme recurs in sprint 2 |


**Routed to the backlog pool at /gse:integrate (2026-12-10):** four of the ten debt candidates were
accepted by the user — `TASK-008` (measure REQ-101 in Chrome, ~0.2 pt), `TASK-009` (CI workflow,
~0.5 pt), `TASK-010` (CSP Gate at sprint-2 DESIGN), `TASK-011` (storage-seam owners: quota message,
`?reset` reader, seed-prop trust). The remaining six stay documented here and are not queued.

**Plan consequence, stated rather than implied:** the pool now holds 8 points against a 3-point sprint.
Sprint-2 planning must choose the split explicitly — that is the coach's T1 advisory, and this is
where it gets answered.


## Summary

### Key Metrics

| Metric | Value |
|---|---|
| Items completed | 3 TASKs (TASK-001, TASK-002, TASK-003) + 18 FIX items across 5 commits |
| Complexity consumed | 3/3 planned points; review-driven work outside the budget (18 items, unquantified) |
| Review findings resolved | 1 HIGH + 9 MEDIUM + ~14 LOW of ~20; 2 deferred with owners (`RVW-053`, `RVW-054`) |
| Learning notes generated | 0 (1 declined `not-now`, re-offered at sprint 2) |
| Health score delta | **Unavailable** — `status.yaml.health.last_computed: ""`, every dimension 0; no baseline was ever computed |
| Test evidence | 61/61 pass, 96.29 % lines / 92.85 % branches, thresholds 60/60 in force (`TCP-001`) |
| Consolidation | 4 REQs carried to sprint 2 (0 retired), 18 TSTs stay in sprint 1, 0 feature slugs inferred |

### Top 3 Takeaways

1. **An invariant that is not executable is a claim, not a control.** The sprint's only HIGH was not a missing feature but a strategy, a design and a source comment asserting enforcement that had no code (`RVW-090`) — the same shape as a coverage floor nothing could fail (`RVW-093`) and a coach contract nothing checked (`RVW-098`).
2. **The budget measured the wrong thing.** 3/3 points was true and useless: the review pass that made the sprint deliverable cost roughly what the three tasks did, and it was recorded as zero (`T1`, coach `sprint_velocity`).
3. **Trace links written after the fact describe history; trace links written during the work enable checks.** All six tasks had empty `implements`, six tests had no TST id, and a TST post-dated its task closure (`T4`) — which is why Scope Reconciliation had nothing to compare on the requirement side.
