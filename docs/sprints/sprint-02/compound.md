---
gse:
  type: compound
  sprint: 2
  branch: gse/sprint-02/integration
  traces:
    derives_from: [PLN-002, RVW-140, RVW-141, RVW-143, RVW-146, RVW-147, RVW-148, RVW-149, RVW-153, RVW-178, RVW-181, RVW-182, RVW-183, RVW-184]
    implements: []
    tested_by: [TCP-002, TCP-003]
    decided_by: [DEC-010, DEC-011, DEC-012, DEC-013]
  status: draft
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Capitalization — Sprint 2

> **Alignment report:** [alignment.md](alignment.md) — requirements ↔ tests check and next-sprint carry-over, written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode only).

Sprint 2 delivered `PLN-002` (`docs/sprints/sprint-02/plan-summary.md`): three 1-point tasks
(TASK-004 advance, TASK-005 persistence, TASK-007 publish + CSP), tag `v0.2.0` at `84a4afd`,
112/112 tests, 96.84 % lines, one deployed URL that answers 200 (`TCP-002`, `TCP-003`). Review
produced 45 findings (2 HIGH, 21 MEDIUM, 22 LOW) — the highest density of the project — of which
3 were fixed before delivery and the rest carried with visible statuses.

## Axe 1: Project Capitalization

_What was learned during this sprint that improves future production._

### What Went Well

| Item | Impact | Reusable? |
|---|---|---|
| **Contract written for a module that did not exist yet** (`DES-007` / `DEC-011`) | The three seams sprint 1 left ownerless — the quota message, the `?reset` reader, the seed-prop trust (`RVW-064`, `TASK-011`) — were settled as contract text at DESIGN, before `src/storage.ts` existed. The cap order (`validate → drop → cap`, `RAW_SCAN_LIMIT = 1000`), the `id ≤ 64` rule and `reason: 'quota' \| 'unavailable'` reached `TST-024..026` as invariants rather than as discoveries. `TASK-011` cost 0 points because DESIGN absorbed it (`plan.yaml` note: "TASK-011 folded into DESIGN, not a point"). | Yes — the sprint-1 pattern, repeated and now cheap. A boundary that is specified before it is built lands as tests, not as findings. |
| **ATDD evidence survived into history** — TASK-004 red `aad1426` → green `de978b7`; TASK-005 red `91af5c3` → green `62e167e` | Both green commits touch no test file; TASK-005's three intermediate commits (`68a950b`, `17dcf2b`, `fb2e81d`) are labelled as harness corrections and none changed an assertion. `testing.strategy: auto` also dispatched TASK-007 to test-after by `artefact_type: config`, and that split is stated in `test-strategy.md:32` rather than left implicit. | Yes — the rule is now "name the mode per task, and keep the red commit"; a reviewer a sprint later can check it with `git log -- '*test*'`. |
| **Every new assertion was proven to bite** — `RVW-140`, `RVW-141`, `RVW-178` | FIX re-ran each new test against a reverted implementation and watched it fail before restoring (`activity_history` 12:30Z). This is the sprint-1 lesson (`TST-011` broken on purpose) applied to three fixes in one pass. | Yes — promote to a house rule: a new assertion ships only with the revert transcript. |
| **Adversarial passes calibrated severity in both directions** | The devil's advocate argued `RVW-144` and `RVW-145` MEDIUM → LOW (adopted) *and* upgraded `RVW-171` MEDIUM (filed as `RVW-179`). A pass that only escalates is inflating; one that moves both ways is measuring. | Yes — the two-directional move is the signal to look for when judging whether an adversarial layer is doing work. |
| **The devil's advocate found what six perspectives could not** — `RVW-178` | The phantom `TST-015` edge survived a full sprint and a re-seed because five reviewers audited trace edges for *missing* entries and none checked whether an *existing* entry pointed at a real test. The fix cost 0.2 pt — exactly the sprint-1 estimate. | Yes — "does this trace edge resolve to an executable test" is a greppable question and belongs in the deterministic audit, not in a reviewer's memory. |
| **An owed fact was given an owner instead of a status value** — `RVW-146` → `RVW-147` → `TASK-013` → `TCP-003` | The reviewer proposed `test_evidence.status: partial`; the orchestrator refused because `partial` is outside the schema and inventing state is forbidden (P15). The hole was closed by creating an artefact that owns the check, and the interactive half was proven at the live URL within the sprint. | Yes — when a field cannot tell the truth, add the owner, not the enum. |
| **The delivery's own limits were published with it** | `release.md` states that the live URL was proven to answer, serve the CSP and run the bundle, but that the add-then-reload cycle was **not** re-run against the deployed page after the FIX commit. `TCP-002` splits PROVEN from OWED explicitly. | Yes — a release note that names its own verification gap is worth more than a green table. |
| **First correct deploy, first try** | Pages workflow green on the first run; `https://enchi-ko.github.io/miniproject/` answers 200, serves the CSP meta, and executes the bundle with zero console violations (`TCP-002`, `TCP-003`). | Partly — `DEC-010`'s build-time injection (`injectTo: 'head-prepend'`, never a string replace, `RVW-112`) is the reusable part: it removed the ordering failure mode before it could happen. |

### What Could Be Improved

| Item | Root Cause | Action |
|---|---|---|
| **The fix pass had no budget** — REVIEW inserted `fix` when the sprint was already at 3/3, so 3 of 45 findings were fixed and the rest were carried by an explicit scope decision. The `15 findings per delivered point` ratio was visible while PRODUCE was still running and changed nothing. | `plan.yaml.budget` counts planned TASKs only; there is no line for remediation, so remediation has no cost to negotiate with. The same defect was recorded at sprint-1 close (coach `sprint_velocity`, `T1`) and not adopted. | Give remediation a real number at REVIEW closure (`budget.review_driven: {items, points_estimate}`) and require every carried finding to name an owning TASK id or an explicit `accepted-risk` DEC before DELIVER. The coach's standing advice — open sprint 3 with `src/storage.ts` as one ~2 pt contract task, build-before-test ahead of it — is the concrete shape of the first application. |
| **Scope Reconciliation reported "aligned" on a diff it exists to catch** (`RVW-181`) | The mechanism compares the sprint diff against `Traces:` **trailer presence**, not against the ids in `plan.yaml.tasks`. Commit `d7fd93b` (deck, 380 lines + a 290 kB binary) carried `INT-001, PLN-002` — both real ids — so the check matched and closed. `activity_start_sha` was cleared at the same closure, so nothing could re-read the diff afterwards. | Compare `git diff --name-status` against the planned TASK/REQ/DEC set (not against trailer syntax); keep `activity_start_sha` until COMPOUND has read it; treat an unmatched path as a Gate, not a note. Sprint-2's miss is now recorded as a retrospective `scope_changes` entry in `plan.yaml`. |
| **Anti-framing is missing from eight Gate-tier decisions** (`RVW-182`) — `DEC-004..DEC-011` record options and a chosen one, but no excluded alternative and no exclusion reason. `DEC-010` is the damaging case: it chose a narrow CSP over "an explicit no-CSP DEC", which was sprint 1's actual position, and that option survives only inside a rationale clause. | The field is a convention the agent remembers, not a field the schema requires. Only `DEC-003` (sprint 1) and `DEC-012`/`DEC-013` (sprint 2) carry it — and those are the three written after the rule was read. | Make `Excluded alternative:` mandatory for `Tier: Gate` in `.gse/decisions.md` and let `/gse:audit` fail on its absence. Backfill `DEC-010` and `DEC-011` while the reasoning is still recoverable. |
| **`design.md` still described an unbuilt system at delivery** (`RVW-151`, `RVW-168`) | The carried overview is edited by DESIGN, and nothing re-reads it after PRODUCE. Sprint 1 assigned this documentation debt to sprint 2; sprint 2 increased the usage instead (`labelFor`, `applyReset`, `SaveFailureReason`, `SaveResult`, `nextStatus`'s out-of-contract `null` are all used but undocumented). | DESIGN closure must re-read the component table and interface contracts against `git diff --name-status` for the sprint — the same read-back rule as Scope Reconciliation, applied to the design instead of the plan. |
| **The carried-findings count is wrong in four artefacts** — `release.md`, `plan-summary.md`, the `plan.yaml` FIX note and `status.yaml.review_findings_open` all say **20**; `review.md`'s own per-finding statuses account for **42** open (20 MEDIUM + 22 LOW, 3 fixed). `20` equals the MEDIUM count minus the one MEDIUM that was fixed, so the 22 LOW findings were dropped from the number without being dropped from the file. | The number was maintained by hand from a mental tally while the finding list grew; the state field and the prose shared one wrong source. | Derive `review_findings_open` from the review file (count of `Status: open`), not from memory; a prose number that disagrees with its own table is a finding in its own right. |
| **The recorded activity order contradicts the git history** — `DELIVER` is recorded as completed at `11:35Z` and `FIX` at `12:30Z`, yet the commits show the fixes merged (`b488f47`) *before* the delivery (`84a4afd`) and the LC03 write (`ffbc8a9`) after both. | `completed_at` for FIX was stamped when the bookkeeping closed, not when the activity's work landed; DELIVER kept the merge time. Both timestamps are defensible individually and jointly false. | One clock per sprint: an activity's `completed_at` is the moment its commits are on the integration branch, and DELIVER comes last by construction. |
| **Two of six reviewers ran out of steps** (`review.md` "Not verified — reviewer step budgets") | No scope box per perspective means each reviewer tries to cover everything. The sprint-1 devil's advocate had the same failure and also reported it as prose. | A per-perspective scope box plus a countable `verified x/N` line, so "not verified" becomes arithmetic instead of a paragraph. |

### Patterns Discovered

_Reusable patterns, techniques, or approaches worth remembering._

1. **Errors as values at a boundary** — `save()` returns `{ok:false, reason:'quota'|'unavailable'|'cap'}` instead of throwing, so the failure path is a unit-testable value rather than a caught exception inside an event handler. Evidence: `TST-027` plus the rendered-banner half in `TST-035`; `DEC-013` extended the same shape with `reason: 'cap'` when RVW-140 needed it.
2. **Owner-as-artefact for facts that outlive the activity** — any acceptance fact whose verification lands *after* the activity closes (deploy, merge, next-day reload) gets a `TASK` id at the moment it is written, not at the moment it is missed. Evidence: `RVW-147` → `TASK-013` → `TCP-003`. Counter-evidence for the alternative: the same fact was "assigned" to DELIVER for an hour and nothing forced the check.
3. **Adversarial pass aimed at trace edges, not only at code** — the one defect no code reviewer can see is a test that does not exist. Evidence: `RVW-178` found by the devil's advocate only after six perspectives audited the same file.
4. **Build-output assertions carry the production configuration** — `TST-037` reads `dist/index.html` for the exact DEC-010 directive set *and* asserts `indexOf(csp) < indexOf('<script')`. Presence alone would have passed a policy that enforces nothing (`RVW-112`). Evidence: negative probe recorded in `TCP-002` (inline script and cross-origin fetch both blocked).
5. **Separate the seed seam from the production path in the test that matters** — `TST-033` renders `App` with **no** seed prop so the reload test exercises the real `load()`; the seed survives only as a test-only seam. Evidence: `REQ-005` AC1 names the mechanism, and `RVW-150` is the finding that the guard exists on the read path only — which is the next increment of the same pattern.
6. **A deck is an artefact, not a by-product** — the two presentation files entered the repository with no id and no owner, and were invisible to every mechanism that could have noticed. Evidence: `RVW-165`, `RVW-181`. Pattern: anything that lands in the sprint diff gets an `artefact_type`, even when the type is `doc`.

### Best Practices Confirmed

1. **Verify a HIGH at source before triage** — both HIGHs (`RVW-140`, `RVW-141`) were re-read in the code by the orchestrator before they entered the list, and one reviewer severity was downgraded with the reason recorded (`newId` fallback, LAN-only context). Evidence: `review.md` "Verified by orchestrator" lines; the severity moves are listed rather than silent.
2. **Refuse an out-of-schema state value under pressure** — `test_evidence.status: partial` was rejected and the owed fact was given an owner instead (`RVW-146`). Evidence: `TASK-013`, `TCP-003`.
3. **Publish the verification limit with the release** — `release.md` names the check that was not re-run after the FIX commit instead of implying the URL was fully exercised. Evidence: `release.md` "Verification limit, stated rather than implied".
4. **Reject the convenient reordering** — the coach proposed merge-first to buy review time; the response declined because an unreviewed merge is a Hard guardrail, and the cost was absorbed instead. Evidence: `workflow_observations` sustainability 09:45Z, `adopted: "partly"`.
5. **Pin a production constant to the requirement that assumes it** — the 500-entry cap is not an arbitrary number: it is reconciled with `REQ-101`'s 500-application fixture, which is why raising it was excluded in `DEC-013` rather than adopted as the easy fix (`RVW-140`).
6. **A security control's placement is part of the control** — `DEC-010` chose `injectTo: 'head-prepend'` over a string replace *because* Vite emits its module script into `<head>`; the naive injection would have landed the policy after the governed content and enforced nothing while a presence test went green (`RVW-112`, asserted by `TST-037`).

### Technical Debt

_Each carried finding a future sprint must own, and where it belongs. **No TASK was created or
edited by this run** — the owner column says where the item should go at sprint-3 planning, and
whether an existing pool item can legitimately absorb it._

| Debt item | Impact | Remediation / owning item |
|---|---|---|
| **Storage write path: `RVW-140`-adjacent family** — `RVW-183` (700-entry store truncated on load then overwritten), `RVW-153` (no payload schema version → the first required field wipes every stored list), `RVW-154` (cross-tab writes destroy each other silently), `RVW-150` (seed bypasses the guard on the write path), `RVW-169` (unreadable payload indistinguishable from empty, then overwritten) | Five MEDIUM findings in one module, and `RVW-153` is a **confirmed sprint-3 blocker**: `TASK-012`'s `deadline` field would make every stored entry fail `normalizeEntry`, so the user's whole list degrades to the empty state on first load after the upgrade. | **Unowned today.** The coach's `quality_trends` advice: one ~2 pt `src/storage.ts` contract task opened first in sprint 3, with build-before-test ahead of it. `RVW-153` should be an acceptance criterion of that task, not a separate item. |
| **Observation-API defects in the UI** — `RVW-180` (first save failure announces success from the polite region), `RVW-157` (banner only visible near the top of the list), `RVW-141`'s sibling (`TST-035`'s title/comment now overclaims after the counter fix) | A screen-reader user is told a save succeeded in the same event that says it failed. `RVW-180` is the sharpest carried finding in the sprint. | Same storage/UX task cluster as above, or a dedicated ~0.5 pt UX task. **Unowned.** |
| **Build-before-test and stale-`dist` satisfaction** — `RVW-143` (both built-output specs skip without `dist/`; `npm test` does not build; the Pages workflow builds but runs no tests), `RVW-184` (specs compute `hasBuild` at module load, so any `dist/` satisfies them; `TST-013` scans only `index.html`, never the 232 kB bundle) | Every green CSP/build number the project has ever reported is conditional on a human remembering to build first. `DEC-010`'s claim that "a future build change cannot silently drop it" is not yet true of any pipeline. | **`TASK-009` (CI workflow, pool, `should`, 1 pt)** is the natural owner — add `npx vitest run src/policy.test.ts` between Install and Upload, make a missing `dist/` fail instead of skip. |
| **Deploy workflow hardening** — `RVW-155` (`pages: write` + `id-token: write` at workflow scope, so the job running `npm ci` holds them), `RVW-179` (`workflow_dispatch` claim falsified in the same sprint, and the trigger is unguarded), `RVW-185` (inverted pin rationale; builds on Node 22 while the campaign verified 20.19.4), `RVW-172` (all five actions pinned to majors the producer verified stale) | Deployment credentials sit on the job that executes dependency install scripts; the first deploy confirmed the staleness with a Node-20 deprecation annotation. | **`TASK-007` is delivered** — this cannot ride on it. `TASK-009` touches the same workflow family and is the cheapest absorber; state that explicitly at planning rather than assuming it. |
| **`?reset` is destructive on any GET** — `RVW-156` (accepts any value, no confirmation, strips the URL only after deleting, swallows a refused `replaceState` so a reload re-wipes) | A sibling project on the shared `enchi-ko.github.io` origin can erase the list with a link. `REQ-005` AC10's "genuinely one-shot" property rests on a swallowed exception. | Storage contract task (row 1). **Unowned.** |
| **Requirements gaps and stale trace edges** — `RVW-148` (the CSP is a shipped security control with **no acceptance criterion**; `TST-037`/`TST-038` borrow `REQ-003` AC3's trace), `RVW-149` (trace edges stale in both directions; a proven AC still reads "not asserted"; partially corrected during this carry-over — see `alignment.md`), `RVW-163` (AC2/AC3 rest on proxies narrower than their wording) | A control that no requirement demands can be removed by any future change without failing anything. | **Sprint-3 REQS** (0 pt, documentation): add `REQ-003` AC4 for the CSP, discharge the AC1 note against `TST-029`. Partly done at carry-over; the AC itself is a REQS act and was not invented here. |
| **Design document drift** — `RVW-151`, `RVW-168` (DES-006/DES-008 not reconciled with the PREVIEW amendments; DES-009's `img-src` comment absent from `vite.config.ts`) | The design file is the artefact a future reader trusts, and it currently under-documents the delivered system (see "What Could Be Improved"). | **Sprint-3 DESIGN** (0 pt). The carry-over removed the false "not built yet" markers; the missing contract detail remains open by decision, not by omission. |
| **Policy guard not extended to the sprint-2 rules** — `RVW-152` (`DOMAIN_FUNCTIONS` omits `nextStatus` and `advanceApplication`, so a component could re-implement the advance rule and the policy suite stays green) | The "one module owns each rule" invariant is machine-checked for sprint-1 rules only. | ~0.05 pt code, one line in `src/policy.test.ts:52`. **Unowned** — cheap enough to fold into any policy task. |
| **Untested and flaky coverage** — `RVW-142` (`newId` non-secure-context fallback never executes), `RVW-158` (`nextStatus`'s `index === -1` guard never taken), `RVW-160`/`RVW-159` (assertions that cannot fail; a test pinning JS `mouseenter` instead of CSS `:hover`), `RVW-161` (contract-relevant id control-character range half-tested), `RVW-162` (test harness leaks a throwing-store fixture), `RVW-164` (AC7 unasserted at the cap boundary) | The suite is 96.84 % lines but has known dead branches and at least two assertions that are load-bearing only by appearance. | Test-quality task, ~0.5 pt. **Unowned.** |
| **Accessibility polish** — `RVW-170` (bidi `Cf` characters let a rendered company differ from its announced name — the residual DESIGN forwarded to REVIEW), `RVW-173` (accessible name omits the role), `RVW-174` (possible double announcement), `RVW-175` (~26 px action target) | `RVW-170` is the one with a security shape: the user can be made to advance a row other than the one announced. | `RVW-170` → storage/domain task (row 1) because the fix is validation, the rest → a ~0.5 pt UX task. **Unowned.** |
| **Comment/implementation drift** — `RVW-169`, `RVW-177` (comment says `theme.text`, border is `theme.controlBorder`), `RVW-179` (workflow comment advertises a capability the sprint disproved), `RVW-176` (`applyReset` performs side effects during render) | In this codebase a comment *is* the specification, so a wrong comment is a wrong spec. `RVW-179` in particular retained a claim falsified in the same sprint. | Fold into whichever task touches the file; **`RVW-179` belongs to the deploy-workflow row** and should not be closed by an unrelated edit. |
| **Presentation artefacts in the sprint archive** — `RVW-165` (`standup-deck.html`/`.pdf` entered the diff with no TASK, no REQ; a 290 kB binary sits in `docs/sprints/sprint-02/`) | Sprint archives accumulate binaries that belong to neither the delivery nor the design. | Disposition already recorded (`plan.yaml` scope_changes, `plan-summary.md`): keep, move to `docs/presentations/` under its own artefact id at sprint 3. **Not a code task.** |
| **Satisfied pool items left `open`** — `RVW-166` (`TASK-010` was satisfied by `DEC-010`; `TASK-011` by `DES-007`/`DES-008`) | A future PLAN can re-execute settled work and spend points on it. | Backlog hygiene at sprint-3 PLAN: close both with a trace to the DEC/DES that satisfied them. **Not done here** — closing a TASK is a state transition this activity does not own. |
| **Findings with no code work left — accounted, not silently dropped** — `RVW-146`/`RVW-147` (closed in-sprint by `TASK-013` + `TCP-003`, though their `review.md` status still reads `open` because that file is the historical record); `RVW-144`/`RVW-145` (LOW by the devil's advocate: self-documented instrumentation limits and strategy wording, no consumer); `RVW-167` (the seeded preamble — fixed in this run's `sprint-03/reqs.md`, where the carry-over preamble no longer claims nothing has been worked on); `RVW-181`/`RVW-182` (process findings: disposition recorded in `plan.yaml.coherence.scope_changes`; the mechanism fix is theme T2 below, not a code change) | If these are not accounted for, the debt list silently under-reports by 7 and the next reader cannot tell "resolved" from "forgotten". | No sprint-3 TASK. `RVW-146`/`RVW-147` should be closed in the review file's next amendment; `RVW-181`/`RVW-182` ride the T2 proposal. |

**Accounting check:** `review.md` records 45 findings; 3 fixed (`RVW-140`, `RVW-141`, `RVW-178`);
the 14 rows above name all **42** remaining, with no duplicates left unlabelled. The `20` repeated in
`release.md`/`plan-summary.md`/`status.yaml` is not a fourth subset — it is the mistake described in
O16 (Axe 2).

### Learning Notes Generated

_No new `LRN-` note was written this sprint. `LRN-001` (red → green) was created in sprint 1 and
was not re-taught; the traceability note remains the one declined topic, and it now has a sharper
specimen (`RVW-178`) — see Axe 3._

| Note | Topic | Trigger |
|---|---|---|
| not written | No new note was warranted — no concept was explained twice, and the one declined topic (`LRN` traceability) was not offered this sprint because no activity start had a slot free before the freeze | `status.yaml → learning_preambles` (2 of 3 slots used in sprint 1; the sprint-2 budget was never opened) |

## Axe 2: Methodology Capitalization

_What worked and what did not in the GSE-One methodology itself this sprint.
Aligned with compound.md activity §2.1–§2.6 — Axe 2 (Methodology Capitalization) steps._

**Route: `local export + teaching (no tickets — user decision: the observations are learning material for this project, not reports upstream)`.** Synthesis only — no `methodology-feedback.md` was written
and no ticket was drafted. The closure Gate (§2.3) is the orchestrator's to run; `config.yaml →
github.enabled: true` and the upstream (`github.com/nicolasguelfi/gensem`) resolves, so routes 1–3
are all available to it.

### Observations Gathered

Sources scanned: `docs/sprints/sprint-02/review.md` (45 findings, including the 8 `[AI-INTEGRITY]`
entries and the two process-tagged ones), `.gse/decisions.md` (**no `Type: methodology-deviation`
entry carries `Sprint: 2`** — the three such DECs in the journal are `DEC-001`/`DEC-002` with
`Sprint: null` and `DEC-009` with `Sprint: 1`; this sprint produced none, which is itself a change
from sprint 1's three), `.gse/status.yaml → activity_history[*].notes` (12 closures) and
`workflow_observations[]` (18 raw sprint-2 entries), `plan-summary.md` (scope changes, coherence
alerts, activity flow), `plan.yaml` (`coherence.scope_changes`, `budget`, `risks`), `release.md`,
`TCP-002`, `TCP-003`, `docs/sprints/sprint-01/{compound,plan-summary}.md`, and the coach advice
already collected this sprint (`sustainability`, `quality_trends`, `sprint_velocity`) — reused as
input, not re-derived.

| # | Observation | Source | Theme | Severity |
|---|---|---|---|---|
| O1 | Budget closed 3/3 **before** REVIEW began, so the dynamically inserted `fix` activity had zero points; 3 of 45 findings were fixed by an explicit scope decision and the rest carried. | `plan-summary.md` §Coherence `budget_pressure`; `plan.yaml.budget`; coach `sprint_velocity` 2026-12-11T09:45Z | T1 | HIGH |
| O2 | Finding density was 15 per delivered point (45 findings / 3 points), both HIGHs in the storage write path, with five siblings left open in the same module. The ratio was visible during PRODUCE and changed no decision. | coach `quality_trends` 12:35Z; `review.md` §Summary | T1 | HIGH |
| O3 | Carried findings have no owning backlog item: pool `TASK-008..013` own none of the open findings (`TASK-013` owns only the owed deploy check, which it discharged). | `backlog.yaml`; `plan-summary.md` §Risks; coach `quality_trends` | T1 | HIGH |
| O4 | Scope Reconciliation reported "aligned" on a 380-line + 290 kB untraced diff, and its `activity_start_sha` was cleared at the same closure, so nothing could re-read the diff afterwards. The mechanism checks that `Traces:` trailers are *present*, not that their ids are in `plan.yaml.tasks`. | `RVW-181`; `RVW-165`; commit `d7fd93b`; `plan.yaml.coherence.scope_changes` (retrospective entry) | T2 | HIGH |
| O5 | Anti-framing is absent from eight Gate-tier decisions; `DEC-010`'s excluded alternative ("an explicit no-CSP DEC", sprint 1's actual position) survives only inside a rationale clause. | `RVW-182`; `.gse/decisions.md` DEC-004..011 vs DEC-003/012/013 | T2 | MEDIUM |
| O6 | A machine-readable field reported `test_evidence.status: pass, pass_rate: 100` while the sibling campaign stated the acceptance criterion was unsatisfied. The reviewer's fix (`partial`) was correctly refused as out-of-enum; the hole was closed by creating an owner. | `RVW-146`, `RVW-147`; `TCP-002` PROVEN/OWED | T2 | MEDIUM |
| O7 | Both built-output specs `context.skip()` without `dist/`, nothing in any pipeline builds before testing, and the reported "108/108" cannot distinguish a test that ran from one that skipped. | `RVW-143`, `RVW-184`; `package.json`; `.github/workflows/pages.yml` | T2 | MEDIUM |
| O8 | A phantom trace edge (`TST-015`) survived a whole sprint **and a re-seed** because five reviewers audited edges for missing entries and none for resolvable ones; `RVW-149` shows the reverse direction (a proven AC reading "not asserted"). Carry-over propagates a false edge for free. | `RVW-178`, `RVW-149`; `sprint-01/review.md:189`; `sprint-01/compound.md` debt row | T3 | HIGH |
| O9 | An acceptance fact verified after the merge was owned by an *activity*, not an artefact, until the coach's sustainability advisory forced a `TASK`. | `RVW-147` → `TASK-013` → `TCP-003`; coach `sustainability` 09:45Z and 12:35Z | T4 | MEDIUM |
| O10 | P16 calibration: `consecutive_acceptances` peaked at 1 against an intermediate threshold of 5 across ~19 Gates and 0 `Discuss` selections; `fix_attempts_on_current_symptom` never moved above 0; two sprints closed at exactly 100 % of a 3-point budget. The counters only became readable this sprint (first write in the project's history, 10:01:17Z). | `status.yaml` counters; `plan-summary.md` §Outcome metrics; coach `engagement_pattern` / `profile_calibration` | T5 | MEDIUM |
| O11 | Only **one** `plan-summary.md` carries a `## Outcome Metrics` section. Sprint 1's archive holds the same numbers under `## Budget` and `## Quality evidence`, so a literal reading of the calibration rule ("skip if fewer than 2 archives carry the metrics section") yields 1 archive, not 2. | `sprint-01/plan-summary.md`; `sprint-02/plan-summary.md` | T5 | LOW |
| O12 | Two of six reviewers exhausted their step budget before their final verification sweep; sprint 1's devil's advocate listed five unchecked items. Both sprints report "not verified" as prose, so an unexamined area reads identically to a clean one. | `review.md:27-29` and §"Not verified — reviewer step budgets"; `sprint-01/review.md:24-27` | T6 | MEDIUM |
| O13 | The coach returned **completely empty output** twice (14:58:07Z at sprint promotion, 15:33:37Z after the resume) and worked normally from 09:45Z onward. The only thing distinguishing "ran and had nothing to say" from "did not run" was a narrative entry the orchestrator wrote by hand. | `workflow_observations` 14:58:07Z, 15:33:37Z (with `evidence: ses_d9f8…` ) | T6 | MEDIUM |
| O14 | Four LC02 closures on 2026-12-10 (`reqs` 15:05:39Z, `design` 15:12:57Z, `preview` 15:15:44Z, `tests` 15:24:56Z) left **no** coach observation; the next entry is 15:33:37Z. This is a narrower recurrence of sprint 1's HIGH (seven unobserved closures) — the coach now runs during PRODUCE/REVIEW/FIX but not during the design half. | `activity_history` timestamps vs `workflow_observations` timestamps | T6 | HIGH |
| O15 | The recorded activity order contradicts the git history: `deliver` is stamped `11:35Z` and `fix` `12:30Z`, while the commits show the fixes merged (`b488f47`) before the delivery (`84a4afd`), with the LC03 write (`ffbc8a9`) after both. | `plan.yaml.workflow.completed`; `activity_history`; `git log` | T3 | MEDIUM |
| O16 | The carried-findings count is **20** in `release.md`, `plan-summary.md`, the `plan.yaml` FIX note and `status.yaml.review_findings_open`, while `review.md`'s own statuses account for **42** open (20 MEDIUM + 22 LOW). `20` equals the MEDIUM count minus the one fixed MEDIUM: the 22 LOW findings vanished from the number but not from the file. | `review.md` per-finding `Status:`; `release.md:54`; `plan-summary.md` §Outcome metrics; `status.yaml:477` | T3 | MEDIUM |
| O17 | The seeded-file preamble still asserted "Nothing here has been worked on yet: `status: seeded`" above seven `REQ-004` and ten `REQ-005` approved acceptance criteria. The seed's own boilerplate becomes false the moment the sprint works on it, and nothing rewrites it. | `RVW-167`; `reqs.md:18-21, 28-34` | T2 | LOW |

### Themes (Consolidated)

| Theme | Effective practices | Friction points | Missing capabilities | Improvement proposal |
|---|---|---|---|---|
| **T1 Remediation without a budget line** (O1, O2, O3) — the sprint's largest cost is produced by REVIEW, which runs after the budget is closed, and the resulting items have neither points nor owners | The FIX pass ran at all, both HIGHs closed, and the carry was disclosed rather than absorbed (`plan-summary.md` names the 3-of-45 outcome; the coach's advisory is preserved verbatim). The scope decision was at least presented as a decision. | No field holds remediation, so remediation cannot be negotiated — `budget_pressure` fired only after the freeze was already in force. Carried findings are described as "20" with no TASK id anywhere, so the next PLAN has nothing to schedule. The same advice was emitted at sprint-1 close and at sprint-2 TASK-007 closure and adopted neither time. | A second budget line, and an owner rule for carried findings. | Write `plan.yaml.budget.review_driven: {items, points_estimate}` at REVIEW closure; have `complexity_budget` and `sprint_velocity` read `consumed + review_driven`; before DELIVER, every open finding must carry an owning `TASK` id or an explicit `accepted-risk` DEC. Third emission of this advice should be a DEC, not a fourth advisory. |
| **T2 Vacuously-passing checks** (O4, O5, O6, O7, O17) — five mechanisms whose failure mode is "returns green": Scope Reconciliation, the anti-framing field, the `test_evidence` status, the built-output specs, and the seeded preamble | Each failure was still found, and always by a human-readable cross-check: the scope miss by a reviewer reading `git diff`, the owed fact by the campaign's prose, the skip by a reviewer reading `package.json`. The redundancy between prose and fields is what saved the sprint. | Every one of these is a **presence** check standing in for a **re-derivation**. A trailer exists → aligned. A field exists → framed. A suite passes → proven. A file is seeded → unused. None can fail while the underlying fact is false. | A read-back step: after each write, re-derive the value from the artefact it describes and assert equality. | (a) Scope Reconciliation compares the diff's paths against `plan.yaml.tasks` + REQ/DEC ids, not against trailer syntax, and keeps `activity_start_sha` until COMPOUND reads it. (b) `Excluded alternative:` becomes mandatory for `Tier: Gate`, audited by `/gse:audit`. (c) A campaign with an OWED fact may not be paired with `test_evidence.status: pass` — the field must follow the owed fact, and the owner rule (T1) closes it. (d) A recorded campaign fails rather than skips on a missing `dist/`. (e) The seeded preamble is generated from the file's own contents instead of copied. |
| **T3 Trace edges are checked for presence, never for truth** (O8, O15, O16) — three values that describe the sprint and are not re-derived: a trace edge, an activity timestamp, a finding count | The devil's advocate found the phantom edge; the fix cost exactly what sprint 1 estimated (0.2 pt), which validates the estimation practice. `TCP-002`'s PROVEN/OWED split is the honest pattern that made O6 visible at all. | A false edge is inherited for free by Step 4.5, so the cost compounds per sprint. Timestamps and counts are maintained by hand from memory while the authoritative table sits one file away. | A resolution check on trace ids, and derived counts. | Extend `project-audit.py --check traceability`: "TST id referenced by a REQ but implemented by no test" as MEDIUM, run at TESTS closure and again in Step 4.5. Derive `review_findings_open` from the review file. One clock per sprint for `completed_at` (the moment the activity's commits are on the integration branch). |
| **T4 Obligations owned by activities** (O9) — a fact verified after the merge had no artefact owner until a coach advisory created one | The coach's sustainability axis caught it **twice** (09:45Z and 12:35Z) and the second time produced a TASK, a campaign and a closed fact within the sprint — the first time an advise→artefact→evidence chain completed end-to-end in this project. | The value of the advisory was that a human read it. Nothing in the methodology forces an "owned at DELIVER" obligation into a TASK at the moment the AC is written. | An owner rule at AC-writing time. | At TESTS closure, any acceptance criterion whose verification lands after the activity (`deploy`, `merge`, `next-day`) must name a `TASK` id in the REQ's trace line, or the criterion is marked `deferred` and cannot be reported as satisfied. |
| **T5 Calibration constants are neither contradicted nor validated at two sprints** (O10, O11) — the P16 pushback thresholds, the root-cause escalation thresholds, and the 3-point budget all read as inert against the observed data | The constants are explicit and named, so the question is answerable at all — sprint 1 could not even compute the counters. The first counter write in the project's history happened this sprint (10:01:17Z), which is what makes sprint 3 the first sprint where the measurement exists. | A literal reading of the calibration step yields **one** usable archive, not two: sprint 1's `plan-summary.md` has no `## Outcome Metrics` section (the numbers are under `## Budget` / `## Quality evidence`). With one archive, "uncontradicted" and "unvalidated" are the same statement. `consecutive_acceptances` has been structurally unable to reach 5 for most of the project's life because the counter was not being written. | Metrics recorded at a stable, machine-readable heading, and enough sprints to make a trend meaningful. | **No recalibration proposed.** Repeating a threshold change on two sprints would be fitting noise, and the pushback counter has one working sprint behind it. Fix the recording (`## Outcome Metrics` in every `plan-summary.md`) and re-read at sprint 4 with three archives. One genuine signal to carry forward: sprint 2 produced 45 findings against 10 in sprint 1 on the same 3-point budget, so finding density — not the pushback counter — is the metric that moved. |
| **T6 Sub-agent budgets and coach liveness are reported, not measured** (O12, O13, O14) — two of six reviewers ran out of steps, the coach returned empty twice, and four LC02 closures left no observation at all | Every one of these was recorded rather than silently dropped: `review.md` has an explicit "Not verified" section naming each reviewer's gap, the empty coach responses have ledger entries with timestamps and session ids, and O14 was discoverable only because both ledgers exist. The skip-as-observation discipline introduced after sprint 1 is working where it fires. | "Not verified" is prose inside a section, so it has no arithmetic. Empty coach output is indistinguishable from a successful silent skip except by the narrative entry the orchestrator must remember to write. The coach fires during the produce half of a sprint and not during the design half — the half where its process-deviation axis has the most to say. | A countable verification contract per sub-agent, and a liveness signal that does not depend on the agent remembering to narrate. | Give each REVIEW perspective a scope box and a `verified x/N` line, reported as a field. Record coach invocations mechanically (timestamp + moment + axes activated) in `status.yaml` before the narrative, so a gap is visible without a story. Bind the coach to the LC02 design closures explicitly, not only to PRODUCE/REVIEW/FIX. |

### Calibration falsifiability review

**Archives available: 2** (`docs/sprints/sprint-01/plan-summary.md`,
`docs/sprints/sprint-02/plan-summary.md`). Only one of them carries a section literally named
`## Outcome Metrics` (sprint 2); sprint 1's numbers exist but sit under `## Budget` and
`## Quality evidence`. The skill's rule ("skip silently if fewer than 2 archives carry the metrics
section") therefore triggers on a literal reading — this review is written anyway, and says what
2 data points can and cannot support, because the alternative (silently skipping) is the failure
mode T2 describes.

| Constant / metric | Sprint 1 | Sprint 2 | Reading |
|---|---|---|---|
| Budget planned / consumed | 3 / 3 | 3 / 3 | Stable at 100 %. No sprint has ever closed under budget, so the ceiling has never been tested — it is a ceiling that fits by construction, not a measured capacity. |
| Review findings | 10 (1 HIGH, 9 MEDIUM) | 45 (2 HIGH, 21 MEDIUM, 22 LOW) | 4.5× the finding count on the same budget. Finding density is the metric that moved; pass rate and coverage did not. |
| Review rounds / fix rounds | 1 + 1 | 1 + 1 | Rework count did **not** rise with finding density. The devil's advocate ran in both sprints, so the "high rework with zero DA escalation" contradiction does not apply. |
| `consecutive_acceptances` | 0 (counter never written) | 1 (first write in project history) | The intermediate threshold is 5. Observed maximum 1, across ~19 Gates and 0 `Discuss` selections. **Unfalsified, not validated** — the counter was inert for most of the period, so the low value is not evidence of healthy pushback. |
| `fix_attempts_on_current_symptom` | 0 | 0 | Escalation threshold 3 never approached. One symptom sequence (RVW-140 → the related storage family) resolved on the first patch, so the constant was never under pressure. |
| Health at close | 7.8 | 7.5 (`status.yaml`, at REVIEW closure) — **`release.md` says 7.3** | Down 0.3–0.5 while test pass rate went 100 % → 100 % and coverage rose. The health score is responding to finding density and design debt, which is the right behaviour; the two published values disagreeing is a T3-shaped defect. |
| Tests / coverage | 61 / 96.29 % | 112 / 96.84 % | Monotone. But note `RVW-143`: the count cannot distinguish a test that ran from one that skipped. |

**Verdict.** No constant is *contradicted* by two sprints of data; none is *validated* either. The
honest statement is: **the calibration is unfalsified at n=2, and one of the two archives lacks the
metrics heading the check reads.** No threshold change is proposed. The single finding that survives
scrutiny is that a 3-point budget has now produced 15 findings per point and the methodology has no
mechanism that reacts to that ratio (T1) — which is a missing capability, not a mis-set constant.

### Closure Gate Outcome

- **Observations collected:** 17
- **Themes identified:** 6 (T1 remediation budget, T2 vacuously-passing checks, T3 trace/timestamp/count fidelity, T4 activity-owned obligations, T5 calibration, T6 sub-agent and coach observability)
- **Severity split:** 6 HIGH / 9 MEDIUM / 2 LOW
- **Route chosen:** `local export + teaching (no tickets — user decision: the observations are learning material for this project, not reports upstream)` — not decided by this run. On the skill's §2.3 menu the available routes are: 1 local export (`methodology-feedback.md`), 2 GitHub tickets (upstream resolves: `github.com/nicolasguelfi/gensem`, `github.enabled: true`), 3 both, 4 Discuss. The 3-ticket cap (`compound.max_proposed_issues_per_sprint: 3`) would select T1, T2 and T3 if route 2 or 3 is chosen.
- **References:**
  - `methodology-feedback.md`: **not produced** (route pending)
  - `compound-tickets-draft.yaml`: **not produced / not updated** (route pending — the file still holds sprint 1's three entries, all `skipped`)
- **Workflow ledger:** 18 raw observations from 8 axes (sustainability 3, workflow_health 3, sprint_velocity 2, process_deviation 2, quality_trends 2, engagement_pattern 2, profile_calibration 2, pedagogy 2) condensed into 8 `summarized: true` entries by Step 2.7 — written to `.gse/status.yaml` by this run; the raw entries are retained in place and marked `summarized: true`.

## Axe 3: Competency Capitalization

_User's learning journey — update notes, competency map, propose next topics.
Aligned with compound.md activity §3 — Axe 3 (Competency Capitalization) steps._

### Learning Notes Updated / Created

| LRN- | Topic | Source (sprint evidence) | Note file |
|---|---|---|---|
| — | **No new note created this sprint** — and none is warranted | Nothing in the sprint required a concept to be explained twice, and the one topic the coach wanted to teach was never offered (no free activity start before the freeze). `LRN-001` (red → green) is sprint 1's note and was not re-taught. Next free `LRN` id remains `LRN-002`. | none |

### Competency Map Updates

_`.gse/profile.yaml` holds `dimensions` and `learning_goals` only — there is no competency map
section to diff, and `profile_drift_signals: {}` is empty. The honest conclusion is **no drift and
no new note**, so this table records observations for the orchestrator to persist rather than a
diff it can apply._

| Area | Before | After | Evidence |
|---|---|---|---|
| **Gate reading / pushback** (declared learning goal: "sprint / Gate / traceability cycle") | Sprint 1: one unresolved hypothesis — either the profile under-states the level, or the Gates were accepted without being read | **Counter-evidence recorded, hypothesis weakened.** The third observation this sprint is not drift: merge-first reordering was declined on guardrail grounds, the carried findings were left visible with their statuses intact (42 in the review file, recorded as 20 in the state — the count error is O16, the *visibility* is the behaviour), and mutation evidence was demanded before new assertions were trusted. A user accepting Gate-tier prose at expert density while refusing a convenient reordering is exercising judgement, not rubber-stamping. | coach `profile_calibration` 12:35Z; `workflow_observations` engagement entries; `counters_last_write` now populated |
| **Budget / scope negotiation** | Demonstrated once (sprint 1: asked "which is fastest?" before the re-slice) | **Demonstrated under pressure** — the delivery-day trade (review now, repair tomorrow, demo the local build and *say* it is the local build) was accepted as a trade with its consequence stated, not as a shortcut. | `workflow_observations` sustainability 09:45Z `adopted: "partly"`; `plan-summary.md` §Coherence |
| **Traceability as a mechanism** | Deliberately deferred: declined `not-now` at sprint-1 FIX, with three trace defects as the material | **Still deferred — but the material is now sharper and cheaper to teach.** `RVW-178` is a trace edge to a test that never existed, sitting on the precondition for the artefact the sprint published. The fix cost 0.2 pt and the explanation is one page. | `RVW-178`; `learning_preambles` (declined 2026-12-10T14:13Z, sprint-scoped so re-offerable) |
| **Test evidence as a claim vs a count** | Exposed but not internalised (sprint 1: "142/142" was a count, narrowed by review to 42 behaviours) | **Reinforced, not yet internalised** — "108/108, 96.8 % lines" was quoted in the campaign, the release note and the state file, while two of those tests could skip and one did not exist. The lesson now has a second specimen. | `RVW-143`, `RVW-178`, `RVW-184`; `TCP-002`; `release.md:52-55` |

### Proactive LEARN Proposals

_Both are proposals only. Per P14 the preamble is offered at the next activity start, not enforced
here, and the orchestrator owns the offer._

1. **"Traceability as an executable claim — a trace edge to a test that doesn't exist"** *(the
   strongest candidate; declined `not-now` in sprint 1, so it is re-offerable and now has a much
   better specimen)* — the material is `RVW-178`: `REQ-003` AC2, the precondition for publishing to
   Pages, was traced to `TST-015` for two sprints; `TST-015` never existed; a build with `base: '/'`
   would have shipped a broken subpath while 108/108 stayed green. The lesson is not "write trace
   links" — it is what a trace line does and does not prove, and why the cheapest defect to fix is
   the one a `grep` would have found. ~5 min quick / ~15 min deep.
2. **"PROVEN vs OWED — what a test campaign may and may not claim"** — grounded in `TCP-002`'s own
   split and in `RVW-146`/`RVW-184`: a campaign can honestly record that an acceptance criterion is
   unsatisfied while the machine-readable field next to it says `pass`, and both can be maintained
   by the same careful agent on the same day. Teaches the difference between evidence, a proxy, and
   a procedure. ~15 min deep.

**Not proposed:** a `/gse:hug --update`. The coach recorded no drift, `profile_drift_signals` is
empty, and the third observation was counter-evidence rather than a mismatch — proposing a profile
change here would be manufacturing a signal.

## Integration Outcomes

*Populated by `/gse:integrate` (Axe 2 routing) — runs after COMPOUND. Empty until integration runs.*

### Submitted Issues

| Source observation | Target | Issue URL |
|---|---|---|
| — (integration not yet run; Axe 2 route `local export + teaching (no tickets — user decision: the observations are learning material for this project, not reports upstream)`) | — | — |

### Deferred

| Source observation | Reason | Re-propose when |
|---|---|---|
| Themes T1–T6 | Axe 2 route not decided (Closure Gate §2.3 belongs to the orchestrator) | at `/gse:integrate Axe 2`, or when the route Gate runs |
| Theme T1 (remediation budget) | third emission on the same theme — sprint-1 close, sprint-2 TASK-007 close, now | if not adopted at sprint-3 planning, record it as a DEC rather than advising again |
| Themes T4, T5 (activity-owned obligations, calibration) | over the 3-ticket cap if route 2 is chosen; carry to local export | if the same theme recurs in sprint 3 |
| Learning proposals 1 and 2 (Axe 3) | offered at the next activity start, not accepted here | sprint 3 first activity |

## Summary

### Key Metrics

| Metric | Value |
|---|---|
| Items completed | 3 sprint TASKs (TASK-004, TASK-005, TASK-007) + `TASK-013` (pool, created and closed inside the sprint) + 3 findings fixed (RVW-140, RVW-141, RVW-178) |
| Complexity consumed | 3/3 planned points, 0 remaining. Review-driven work outside the budget: 45 findings, **3 fixed, 42 open per `review.md`'s statuses** (20 MEDIUM + 22 LOW) — note that `release.md`, `plan-summary.md` and `status.yaml` record **20**, which is wrong by 22 (O16) |
| Review findings resolved | 3 of 45; **0 HIGH open** |
| Learning notes generated | 0 (no note warranted; 2 LEARN topics proposed, not accepted) |
| Health score delta | 7.8 → 7.5 (−0.3) per `status.yaml` at REVIEW closure; `release.md` publishes **7.3**, so the two close-of-sprint figures disagree (flagged, not reconciled — `status.yaml` is the state of record) |
| Test evidence | 112/112 pass, 96.84 % lines, thresholds 60/60 enforced (TCP-002 + the FIX run); live URL verified 200 + CSP + interactive add/advance/reload (TCP-003) |
| Consolidation | 6 REQs carried (0 retired), 0 added, 1 changed (`REQ-001`), 21 TSTs authored this sprint (TST-019..039, all stay in sprint 2), 0 feature slugs inferred, traceability check clean, REQ id guard OK |

### Top 3 Takeaways

1. **The methodology measured the work it planned and nothing else.** 45 findings against 3 points is the sprint's real shape, and it was recorded as `3/3 consumed, 0 remaining` with the entire remediation pass owned by nobody (T1, coach `sprint_velocity` ×2). Third emission: the advice stops being advice at sprint-3 planning.
2. **Every mechanism that failed this sprint failed by returning green.** Scope Reconciliation said "aligned", `test_evidence` said `pass`, the built-output tests said "108/108", the seeded file said "nothing worked here yet", and the decisions journal said "Gate" without an excluded alternative (T2, T3). Presence checks stood in for re-derivations, and the redundancy between prose and fields is the only reason anything was caught.
3. **A trace edge and a count are both claims, and both were taken on trust.** `TST-015` never existed for two sprints on the one criterion the publish depended on (`RVW-178`), and the carried-findings count was 20 in four artefacts against 42 in the file it describes (O16). Neither is a coding defect; both are the same defect — a number nobody re-derives.

## Integration (via /gse:integrate, 2026-12-11)

**Axe 1 — project.** Routed into `.gse/config.yaml` as `review.custom_checks` (5 checks), each
naming a defect that survived a green test run this sprint: recompute counts, derive timestamps from
git, resolve trace edges, treat skips as unrun, require the excluded alternative on Gate-tier DECs.

**Axe 2 — methodology.** **No issues were submitted.** The user's decision: the observations are
learning material for this project, not reports to the upstream maintainer. `.gse/compound-tickets-
draft.yaml` held three sprint-1 tickets, all already `skipped` by the user at that time, and was
deleted so a later run cannot re-propose them silently. The themes live in
`docs/sprints/sprint-02/methodology-feedback.md` and `docs/learning/LRN-002-verify-your-records.md`.

**Axe 3 — competencies.** `profile.yaml` gained a `competencies` map with three evidence-backed
entries (sprint discipline, traceability verification, mutation thinking) and one learning goal
(LRN-002's three recomputations). No learning note was manufactured beyond LRN-002.

**Debt routing deferred by the Sprint Freeze.** Fourteen pool findings still have no owning TASK
(42 open findings total). Creating TASKs is a write into a frozen sprint, so the routing plan is
recorded here for sprint-3 PLAN instead: open with `src/storage.ts` as one ~2 pt contract task
(RVW-150/153/154/169/183), price TASK-009's CI next to it (closes RVW-143/184), and close TASK-010/011
(RVW-166). RVW-153 must land before TASK-012's deadline field, or the first required field wipes
every stored list.
