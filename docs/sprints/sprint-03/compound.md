---
gse:
  type: compound
  sprint: 3
  branch: gse/sprint-03/integration
  traces:
    derives_from: [PLN-003, RVW-190, RVW-191, RVW-192, RVW-197, RVW-199, RVW-201, RVW-204, TASK-017]
    implements: []
    tested_by: [TCP-004, TCP-005]
    decided_by: [DEC-013, DEC-015, DEC-016]
  status: draft
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Capitalization — Sprint 3

> **Alignment report:** [alignment.md](alignment.md) — requirements ↔ tests check and next-sprint
> carry-over, written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode only).

Sprint 3 delivered `PLN-003` as **v0.3.0** (tag `754a425`, 2026-12-11T14:21:42+01:00) and **v0.3.1**
a hotfix eleven minutes later (tag `b1605b1`). Two 2-/1-point tasks (TASK-014 storage contract,
TASK-009 CI), 3/3 points, 0 remediation, 179 tests, 97.33 % lines. No visible feature: the sprint
made the stored list survive its own next feature and made the evidence chain executable.

This run was instructed to **recompute rather than quote**, because a previous compound propagated a
carried-findings count that disagreed with the review file by 22. It found the same class of defect in
four places in one sprint — including in the numbers this compound would otherwise have quoted.

## Recomputed numbers (and where the sprint's own records disagree)

Every figure below is derived from `docs/sprints/sprint-03/review.md` statuses, `git log`, or `src/`
— never from a summary that describes them. The "claimed" column cites where the wrong number lives
so the disagreement is auditable, not just corrected here.

| # | Metric | Claimed (source) | Recomputed | Why the difference |
|---|---|---|---|---|
| C1 | Findings at REVIEW close | **13** — 1 HIGH, 9 MEDIUM, **3 LOW** (`review.md` §Summary; `plan-summary.md` §Outcome metrics; `plan.yaml` review note; `status.yaml` review note) | **14** — 1 HIGH, 9 MEDIUM, **4 LOW** | The LOW section holds four findings with four ids: RVW-200, RVW-201, RVW-202, **RVW-203**. The summary table's substance cell describes three of them; RVW-203 (the `Cf` rule with no acceptance criterion) was counted out of its own table. **Independent corroboration:** `project-audit.py`'s `review-severity-format` check counts **14** `RVW-NNN (SEVERITY)` headings in this sprint's review file — the deterministic tool agrees with the body, not with the three prose artefacts. |
| C2 | Second adversarial pass | **5** — 1 HIGH, 4 MEDIUM, **"all closed"** (`plan-summary.md`; `release.md`) | **4 new** — RVW-204 (HIGH), RVW-205, RVW-206, RVW-208 (MEDIUM); the fifth row is **RVW-191 re-listed**, which was **withdrawn**, not fixed | The pass re-opened one of its own subjects to correct the record. Counting that row as a new closed finding both double-counts the id and overstates the fix rate. |
| C3 | Total unique findings | **18** (13 + 5) — right total, wrong composition | **18** — 2 HIGH, 12 MEDIUM, 4 LOW | The two errors cancel: one LOW dropped from the first pass, one withdrawn premise added to the second. A total that survives two independent arithmetic errors is a coincidence, not a check. |
| C4 | Findings fixed | **12** (`plan-summary.md`) | **10** — RVW-190, 193, 194, 195, 196, 198 (commit `625e175`), RVW-198 also `d7228a6`, RVW-204, 205, 208 (`a0cb4e8`), RVW-206 (timeouts) | 12 = first-pass 7 + second-pass 5. The first pass counts RVW-191's rationale rewrite as a fix; the second pass counts RVW-191 again. RVW-191 was withdrawn — remove both rows and the count is 10. RVW-206 carries `Status: fixed` with **no** `fixed_by_commit`. |
| C5 | Findings carried | **8** — 4 MEDIUM, 4 LOW (`plan-summary.md`; `status.yaml → review_findings_open: 4` "8 total with the four LOW") | **7 by `Status:`** (3 MEDIUM + 4 LOW) or **8 by substance** (+RVW-195b) | RVW-195 is marked `Status: fixed`; `release.md` and `review_findings_open` both list **RVW-195b** as open, and RVW-205 fixed only the clear-before-save half. The review's status vocabulary cannot express "half fixed", so the file and the counter disagree by exactly one. |
| C6 | Review/fix rounds | **"four"** (`plan-summary.md` §Coherence) | 2 review rounds (initial + DA pass on the fixes) + 2 fix rounds (`625e175`/`d7228a6`, `a0cb4e8`) **+ 3 hotfix commits after the tag** (`1b261d2`, `1507dcc`, `1d48bf5`) | The four rounds are right for reviews; the delivery-day hotfixes are also fixes, each triggered by a red CI run, and are counted nowhere. |
| C7 | Activity timestamps | "The whole sprint's closure timestamps run ahead of git (`DEC-016`: ~1h20)" | Drift is **not constant**: plan +17 min, reqs +41, design +68, tests +69, produce#1 +81, produce#2 +94, review +107, **fix +117**, deliver +78 | Computed per activity from `git log --format='%cI %s'` against `activity_history`. A single average hides that the drift grows through the sprint and shrinks at DELIVER — the opposite of a clock offset, which is what DEC-016's wording implies. |
| C8 | Hotfix commit | "hotfixed to **`19d0461`**" (`plan-summary.md`) | Tag `v0.3.1` points at **`b1605b1`** | `19d0461` is the last hotfix; the tag is on the finalize commit that contains it. `release.md` documents **v0.3.0 only** — a released tag with no release note. |
| C9 | Coach observations, sprint 3 | "8 raw observations" (`status.yaml`) | 8 raw, **all timestamped 11:20:00Z** — the sprint-3 *opening*. **Zero** observations from the 9 in-sprint closures (first closure by git: 11:33:57Z) | The ledger looks populated for sprint 3 because the opening wrote eight entries. Recomputing by timestamp shows the coach ran at the planning boundary and never again. |
| C10 | P16 counters at close | `consecutive_acceptances: 1` (`status.yaml`) | **Not a sprint-3 measurement.** `counters.py health` → `stale: true`, **9 transitions since the last write at 2026-12-11T10:01:17Z**, which is *before* sprint 3 opened | The value 1 is inherited from sprint 2. Every sprint-3 Gate went unrecorded, and the deterministic backstop fired. |
| C11 | TST implementations | "12 TSTs (040–051)" + TST-052 | **13 declared, 12 executable.** 51 distinct TST ids resolve in `src/` (TST-001–050, TST-052); **TST-051 resolves to nothing** | TST-051 is the Chrome page-load measurement, owed by TASK-008/TASK-013. It is a declared test, not a written one — so it was deliberately **not** added as a `tested_by` edge (see alignment, `REQ-101`). |
| C12 | Appendix number that is *right* | Finding density 10 → 45 → **18** | **18 confirmed** (C3) | Worth stating: the series the coach and the brief carry is correct even though its derivation in `plan-summary.md` is not. Per delivered point: 3.3 → 15 → 6. |

**What the numbers say together:** six of the twelve rows correct a figure or a reference that the
sprint's own records got wrong (C1, C2, C4, C5, C8, C10), and two more (C7, C9) show that a stated
fact was true only in aggregate. All were produced by the same agent on the same day as the review
that established the truth. Sprint 2 wrote this habit into `LRN-002` and into
`config.yaml → review.custom_checks[0]` ("Recompute every count from the artefact that holds it").
Sprint 3 shows the rule was written and not executed — see theme **M3**.

## Axe 1: Project Capitalization

_What was learned during this sprint that improves future production._

### What Went Well

| Item | Impact | Reusable? |
|---|---|---|
| **The contract was written before the code, seam by seam** — `DES-010..DES-014`, hardened by the Step 5.5 security pass, `DEC-015` | 14 findings at review and **none of them contested the design**. The review's own words: "The design was right and the edges were untested." Thirteen TSTs (TST-040–052, one of them unwritten) landed against a contract that already named the trust rule for the envelope, the first-copy-wins quarantine, the split reset and the four write reasons. No contract was renegotiated mid-build. | Yes — this is sprint 2's pattern (`DEC-011` before `storage.ts` existed) applied to a change that could destroy stored data. A boundary specified before it is built arrives as tests, not as findings. |
| **ATDD evidence that survives inspection** — `8fa073f` (tests) → `ebc1c96` (implementation) | 47 acceptance cases committed first, **46 failing for the right reason** (the 47th asserted behaviour that already existed). A reader a year later can check the red commit without re-running anything. | Yes — the red commit is the cheapest proof that a test tested something. |
| **Eight mutation proofs across two tasks** — `TCP-004` (4), `TCP-005` (4) | Each new assertion was reverted, watched fail, and restored: malformed envelope, quarantine overwrite, notice clearing, listener-writes; then permission scope, bundle origin, step ordering, missing `dist/`. The CI ordering proof printed the failure (`591 > 741`). | Yes — "a new assertion ships with its revert transcript" is now a house rule with eight instances. |
| **Two claims were withdrawn rather than shipped** — `RVW-191` (premise), the CI skip guard (`TASK-017`) | The guard could not be shown to fire on the runner, so it was removed and the limitation published in `release.md`, `ci.yml` and a pool TASK. A wrong premise about a measurement was corrected in `c8a75c8` and the withdrawal recorded in `review.md` rather than deleted. | Yes — the withdrawal *is* the deliverable. Contrast sprint 2, where an unproven `test_evidence.status: pass` stood next to an owed fact. |
| **An empty agent response was treated as a gap, not as silence** — `review.md` §Coverage | `test-strategist` and `security-auditor` returned nothing on first dispatch; both were re-dispatched with narrow, question-led briefs and both reported immediately. The empty output is recorded in the review, so a later reader can tell "no findings" from "not run". | Yes — and it is a *correction* to sprint 2's T6, where the same event was only narratable by hand. |
| **A second adversarial pass reviewed the patches, not the reports** | It confirmed six fixes as correct and found five problems, including **RVW-204 (HIGH)**: after an over-cap load the session was read-only with no remedy while `commit()` still announced "Added …" for nothing. The first pass could not have seen it — the seam only existed after the fix. | Yes — a fix pass creates seams of its own. Review the diff the fix produced, not the report of the finding it closed. |
| **`OQ-006` was answered before the feature that depends on it** — `DEC-014`, revised A→B the same day at the user's call | `TASK-012` is now sized at 3 points against a known channel, with the "cannot fire while the tab is closed" limitation written into its acceptance criteria. Sprint 4 can plan rather than discover. | Yes — the cost of a channel question is paid most cheaply at REQS, one sprint before the field lands. |
| **CI's first real runs were treated as findings** | Two red runs, both real: the first was a product defect (the built-output specs were not working-directory independent, `1b261d2`); the second was an unexplained divergence between the runner's shell and the vitest process about `dist/`, which no retry resolved and which became a withdrawn guard (`TASK-017`) rather than a green badge. The third run was green. Neither red was retried until it passed. | Yes — "expect a red first run and treat it as the finding it is" was written at PLAN as a mitigation and it happened exactly as written, including the case where the finding had no fix. |
| **The release notes state their own verification limit** | `release.md` says the storage contract is verified in jsdom with a real `localStorage` and by mutation, **not** in two real browser tabs; and that the live URL was re-checked after deploy. | Yes — sprint 2's practice, still holding at the point where it is most tempting to overclaim. |

### What Could Be Improved

| Item | Root Cause | Action |
|---|---|---|
| **RVW-190 (HIGH): a fix closed one write route and left the other, reopening `DEC-013`** — a 700-entry store loads as 500; a **status advance** then calls `save(500)`, which is *under* the cap, so it succeeds and erases entries 501–700. `DEC-013`'s own context names this exact case. TST-046 exercised only the add path (500→501), where the cap fires. | The guard was written against the **quantity** the finding named ("a 500-entry array is written back"), not against the **event** ("any write composed from a truncated read"). The advance path composes a fresh 500-item array from state, so a length check cannot see the loss. The fix was verified on the route the finding cited and nowhere else. | **Class rule:** after a data-loss fix, enumerate every call site that can produce the guarded value (`grep -n "save("`), and for each one name the input that defeats the guard. A guard that only fires on the route named in the report is a guard on the report. RVW-204 then exposed the second half: a blocked session must also *say* it did not save. |
| **RVW-191: a root cause was asserted from a number nobody measured** — "the tee captures only npm's banner (~52 bytes)" was reported HIGH and argued down to MEDIUM. Re-measured at the fix commit: **1645 B on stdout**, 1020 B on stderr. The tee was never blind; the premise was withdrawn and `2>&1` kept as belt-and-braces. | The measurement was hypothesised (`vitest writes to stderr`) and written as if taken. Nobody ran the command and counted. The finding's *conclusion* (add `2>&1`) survived; its *evidence* did not. | A finding that rests on a measurement must carry the command and its byte count at report time, or it is a hypothesis and must be labelled one (P15). RVW-198 is the same defect one layer down: TST-050 asserted that the guard was *written*, never that it *fires*. |
| **`preview` was skipped on a false premise** — `plan-summary.md`: "preview was skipped — the sprint changed no visible UI." The sprint added a `role="status"` load-notice region, a copy affordance with success **and** failure copy, and a "changed in another tab — reload" prompt. It then produced **two UX MEDIUMs** (RVW-192, RVW-193) on exactly those surfaces. | The skip test reads "does the sprint add a *feature*", not "does it change what a user *sees or hears*". A storage contract that adds three user-visible messages passes a feature-based test while failing a surface-based one. | The preview skip criterion becomes **surface-based**: any new or changed user-visible string, status region, control or prompt is preview material, whatever the task's `artefact_type`. The UX findings are the falsification of the skip, and they arrived one activity too late to prevent anything. |
| **Remediation ran at 0 points for the third sprint** — 10 findings fixed, 3 hotfix commits made, all outside a 3/3 budget with `remediation: 0` recorded explicitly at PLAN | `plan.yaml.budget` counts planned TASKs only. `plan-summary.md` notes "the coach's reserve advice has now been emitted three times without adoption — it becomes a DEC at the next planning Gate per compound T1" — **and no such DEC exists** (`decisions.md` holds none). | See theme **M1**. The coach has now emitted the same advice three times (sprint-1 review closure, sprint-2 TASK-007 closure, sprint-3 opening — its own words: "3rd and final emission") and withheld a fourth at sprint-2 FIX as saturation. The escalation rule itself is prose, which duplicates the defect it was written to fix. |
| **The sprint's own summary carried four arithmetic errors** (C1–C5) | The numbers were maintained by hand from a mental tally at DELIVER, one activity after the review that holds the truth — the same mechanism sprint 2 diagnosed and `LRN-002` teaches against. | Derive the numbers at DELIVER from `review.md` by status, and let `plan-summary.md` cite the command, not the value. `review.custom_checks[0]` already says this; it was not executed. The durable fix is a script, not a check. |
| **`ci.yml` still describes a control it withdrew** | The REMOVED block and the "what CI can prove" comment were added honestly, but the file's **header** still says "`CI_REQUIRE_BUILD=1` makes that skip a hard failure … and the guard step after the run catches a summary that still reports skipped tests" — a step that no longer exists, asserting an env var two runs never observed. | `TASK-017`'s fourth acceptance clause ("the workflow comment stops describing a control that is not in place") is **not yet met**. A withdrawn control needs its description removed in the same commit, not in a later one. |
| **`release.md` documents v0.3.0 only** | The hotfix was tagged `v0.3.1` eleven minutes after delivery; the release note was already written and was not amended. | A tag without a release note is a version nobody can read. Either the hotfix is a patch entry in `release.md`, or it is not a tag. |
| **`RVW-195` and `RVW-206` carry `Status: fixed` without a `fixed_by_commit`; RVW-195 is half fixed** | The review's per-finding status vocabulary has no partial state, and the second pass fixed a different half of the same finding (`RVW-205`). | Finding status needs `fixed(commit)` — a commit ref is the evidence, not the word. The "half fixed" case is what made C5 unresolvable from the file. |
| **Process-deviation scan (required this run)** — three deviations, from `plan-summary.md` and `review.md`: (1) `preview` skipped on a false premise (above); (2) **an unowned known gap**: `pages.yml` deploys a commit CI would reject — recorded in `review.md` ("missed by everyone, owned by nobody") and in `TCP-005`'s concessions, and owned by no AC, DEC or TASK; (3) **a missing activity row**: `activity_history` holds 9 entries and starts at `plan` — `collect` and `assess` were never appended, although `plan.yaml` records their timestamps (11:32Z, 11:40Z). The authoritative source for `completed_at` therefore has no row for two activities whose times exist elsewhere. | (1) skip criteria keyed to artefact type; (2) a recorded concession is treated as discharged — the campaign's "concessions stated rather than hidden" section has no owner column; (3) `activity_history` is appended by hand at closure, and the two activities before PLAN are written into `plan.yaml` directly. | (1) surface-based preview criterion (above); (2) a recorded concession must name its owner or be escalated into a `DEC` at DELIVER — "stated" is not "owned"; (3) `collect`/`assess` append their own `activity_history` rows, or a validation compares `plan.yaml.workflow.completed` against `activity_history` and fails on a mismatch. |

### Patterns Discovered

_Reusable patterns, techniques, or approaches worth remembering._

1. **Guard the event, not the quantity named in the finding** — a data-loss guard must be proved against every route that can produce the guarded value, not against the one the report happened to walk. Evidence: RVW-190 vs DEC-013; the advance path wrote 500 items, which is *legal* under a 500-item cap. When applying: `grep` the call sites, then write one test per site.
2. **A write that is refused must also be reported** — the guard is only half the contract; the caller has to say "not saved". Evidence: RVW-204, found after RVW-190's fix, where `commit()` returned void and the UI announced "Added …" for a write that did not happen. When applying: make the guarded function return a result and make every caller render it.
3. **Withdraw, name the owner, keep the assertion you can prove** — when a control cannot be shown to fire, remove it, publish the limitation and create the item that will diagnose it; keep the half that does hold (here: build-before-test and the artefact assertion). Evidence: `TASK-017`, `release.md` Known Issues, the `ci.yml` REMOVED block.
4. **Re-brief an empty agent rather than record a pass** — a perspective that returns nothing has not looked; a narrow, question-led brief turns silence into a report. Evidence: `test-strategist` and `security-auditor` both reported immediately on re-dispatch.
5. **Review the fix as its own change** — the seam a fix creates is not visible in the report that prompted it. Evidence: the second DA pass (RVW-204/205/206/208 on patches, six confirmations).
6. **A measurement in a finding is evidence and needs a transcript** — command, environment, number. Evidence: RVW-191's 52 B → 1645 B; contrast `TCP-005`, which records command, exit code and byte-level ordering proof.
7. **Carry the version in the payload, not the key** — one home for the schema version, with a downgrade rule that is absolute. Evidence: `DES-010`/`DEC-015`; the payload is `{v: 2, applications}` in the unchanged key, and a newer `v` is unreadable and never overwritten. Generalises to any persisted format: a key is a namespace, a version is a schema.
8. **First copy wins on any recovery path** — when preserving something unreadable, write only into an empty destination, and word the notice from whether *this* read wrote it. Evidence: RVW-194 (`quarantined` meant "a copy exists", inviting the copy of a *different* payload) and its fix.

### Best Practices Confirmed

1. **Contract text before code, including the trust rule for the container** — `DES-010` specified own-property reads, `typeof v === 'number' && Number.isInteger(v) && v >= 1`, and six named fixtures. Evidence: no envelope finding at review; TST-042's five cases failed for the right reason under mutation.
2. **A security pass before build, not after** — it found a **HIGH** in the draft design ("the only documented remedy deleted the preserved backup"), which became the split reset (`?reset` / `?reset=all`). Evidence: `DEC-015`, `DES-011`; fixing that after code existed would have been a rework of the whole recovery path.
3. **Adversarial severity moves in both directions** — **four** HIGHs argued down to MEDIUM (dead CI guard, mount announcement, copy affordance, and `quarantined` conflating copies) and one confirmed *sharper*. A pass that only escalates is inflating; one that moves both ways is measuring. Evidence: `review.md` §AI Integrity.
4. **A skipped check is unrun, never passed** — the built-output specs skip without `dist/`, and both campaigns say so (`TCP-004`: "built-output specs therefore executed"; `TCP-005`: the four mutation proofs). Evidence: `TASK-009`'s design, and the honest withdrawal when the runner would not cooperate.
5. **The run that fails is the finding** — two red CI runs produced two real defects and no retry-until-green. Evidence: `1b261d2` (cwd-independent specs), `TASK-017` (fs/env divergence).
6. **A refused state value beats a convenient one** — `RVW-195`'s "half fixed" was not written as `partial`, and `RVW-191`'s premise was withdrawn rather than left downgraded. Evidence: `review.md` statuses; contrast sprint 2's `test_evidence: pass` beside an owed fact.

### Technical Debt

_Each open item a future sprint must own, and where it belongs. **No TASK was created, edited or
transitioned by this run** — the owner column names the pool item that can legitimately absorb the
item at sprint-4 planning, or states that no pool item exists. The count is reconciled in the row
below the table, not asserted._

| Debt item | Impact | Remediation / owning item |
|---|---|---|
| **RVW-192** — the load notice is populated at first paint, so the live region announces nothing at mount | A screen-reader user may never hear the one message that matters (data could not be read). MEDIUM, open. | **TASK-015** (a11y and copy polish, 1 pt) is the right surface, but its acceptance criteria name RVW-173/174/175/180 and **not** RVW-192/195b. Amend TASK-015's ACs at sprint-4 REQS — an edit, not a new task. |
| **RVW-195b** — `hasUnpersistedIntent` tracks "typed at least once", so typing and abandoning leaves the session permanently in "changed in another tab" mode | The DES-013 guard misfires for the rest of the session; the user is told to reload when nothing changed. MEDIUM, open by substance (C5). | **TASK-015**, same AC amendment as above. The fix is a draft-content comparison, one state variable. |
| **RVW-197** — TST-047 proves "the listener never writes" by byte equality with no `save` spy, and has no failed-save → foreign-write → reload case | The claim "the unsaved row is not dropped" is unverified, and an echo write of identical bytes would pass. MEDIUM, open. | **No pool item owns test quality.** The nearest is TASK-016 (records hygiene) but its scope is state files. This is a genuine pool gap — record it at sprint-4 planning; do not re-spend it as a finding. |
| **RVW-199 / REQ-102** — the manual two-tab pass REQ-102's measurement requires is still unrecorded; the jsdom model is one realm | REQ-102 is a **Must** NFR whose target is "zero silent losses in four scenarios" and one of the four has never been observed in a browser. MEDIUM, open. | **TASK-013 is delivered** (live URL, add/advance/reload) and cannot absorb it. The shape that worked twice is "owner as artefact": a 1-pt test TASK recording one manual two-tab pass. Not created here. |
| **RVW-200** — `?reset=all` clears the quarantine from any URL, so a shared or bookmarked link destroys the backup | The one path that destroys the preserved copy is reachable by a link. LOW, open. | **No owner.** TASK-015 is copy/a11y; the fix is a deliberate confirmation for `all`, i.e. a storage/interaction change. Pool gap. |
| **RVW-201 / RVW-202** — the Shared State table still says `loadNotice` is "set once" (the failure DES-013 names), `crossTab`/`lastWritten`/`hasUnpersistedIntent` are missing, and the Interface-additions block claims `applyReset()` removes both keys | The design file is the artefact a future reader trusts, and it currently contradicts the code on the exact property the sprint fixed. LOW, open. | **Partially repaired by this run** in the seeded `sprint-04/design.md` (see alignment.md §Design overview changes). The sprint-03 file stays as written. **TASK-016** ("make the state files say what is true") is the natural owner for the residue, but its acceptance criteria name state files, not `design.md` — an AC amendment at sprint-4 planning, not a new task. |
| **RVW-203 / RVW-170** — the `Cf` rule shipped with **no acceptance criterion**, and three artefacts disagree about who owns RVW-170 (`TASK-014`'s description says it absorbs it; `reqs.md:163` assigns it to TASK-015; `review.md` RVW-203 says the code absorbs it) | A shipped validation rule no requirement demands can be removed by any change without failing anything; and "who owns it" currently has three answers. LOW, open. | **Sprint-4 REQS** (0 pt): add the criterion, and resolve the ownership in one place. Emoji ZWJ rejection is a decision, not a bug — it needs a DEC, not a task. |
| **RVW-152** — `DOMAIN_FUNCTIONS` in `src/policy.test.ts` still lists only `validateDraft`, `addApplication`, `countByStatus`, so a component could re-implement `nextStatus`/`advanceApplication` and the policy suite stays green | The "one module owns each rule" invariant is machine-checked for sprint-1 rules only. Carried since sprint 2. | **No owner.** ~0.05 pt, two array entries. Fold into whichever task next touches `policy.test.ts`; named so it is not lost a third sprint. |
| **TASK-017** — CI cannot prove the built-output specs ran: two runs showed the shell seeing `dist/index.html` while vitest reported it missing at the same path, and neither exported flag was observed by the spec | A *skipped* built-output spec passes CI; only a *missing artefact* fails. The fail-on-skip guard is withdrawn. | **TASK-017** (pool, open, 1 pt) owns it — created inside this sprint, from `review.md` and the delivery-day runs. |
| **`pages.yml` can deploy a commit CI would reject** — deploy depends on its own build job, not on the CI workflow | A deploy is only as trustworthy as the CI run on the same SHA; nothing enforces it. Recorded in `TCP-005` and named by `review.md` as "owned by nobody". | **No owner, no AC, no DEC.** The cheapest closure is a `needs:`/`workflow_run` gate plus an AC amendment in `REQ-003`; either way it needs a decision at sprint-4 REQS. |
| **Lint is not in CI** (`TCP-005` concession) | A lint regression can reach `main` unnoticed; `npm run lint` is green locally today. | **No owner.** ~2 workflow lines. Named rather than silently dropped. |
| **RVW-165's disposition never executed** — sprint 2 recorded "keep, move to `docs/presentations/` under its own artefact id at sprint 3"; `sprint-02/` still holds `standup-deck.html`, `standup-deck.pdf`, `summary-deck.pdf`, `summary-deck.pptx` (~450 kB) | Sprint archives accumulate binaries belonging to neither the delivery nor the design; a promised disposition that did not happen is worse than an unmade one. | **No owner.** A file move plus a frontmatter id. Out of this run's scope (it may not write outside its allowed files). |
| **TST-051 declared, never written** — the Chrome page-load measurement (`REQ-101` case 2) | `REQ-101` remains **unverified**; 341.5 ms in jsdom is not evidence either way. | **TASK-008** (pool, open) owns the measurement; TST-051 becomes real when it runs. Deliberately **not** added as a `tested_by` edge (alignment.md). |
| **Emoji are rejected in company/role** — the `Cf` validation refuses ZWJ sequences such as 👩‍💻 because U+200D is `Cf`; tested and documented | The user cannot record "Acme 👩‍💻" — possibly correct, possibly an over-broad rule. Stated in `release.md` as an open decision. | **No task.** A DEC at sprint-4 REQS/DESIGN, because "narrow the rule or keep it" is a product decision. |

**Accounting check:** `review.md` accounts for **18** findings across two passes (C3): **10 fixed**
(C4), **1 withdrawn** (RVW-191), **7 open by `Status:`** (RVW-192, 197, 199, 200, 201, 202, 203) —
**8 open by substance** with RVW-195b (C5). The rows above name all 8, plus TASK-017 and the five
non-finding debts (`pages.yml`, lint, the deck disposition, TST-051, the `Cf` decision) that no
finding owns. Nothing is dropped to make the table look complete.

### Learning Notes Generated

| Note | Topic | Trigger |
|---|---|---|
| **LRN-003** — `docs/learning/LRN-003-trace-edges.md` | "Trace edges are promises, not notes": a `tested_by` edge claims that a specific check would go red, and nothing verifies that promise. Specimen: `TST-015` resolved to nothing for two sprints (`RVW-178`). | Coach pedagogy preamble accepted at the sprint-3 opening (11:25Z), carried from sprint 1's `not-now` with a sharper specimen. `status.yaml → learning_preambles` records `accepted` → `LRN-003`. **Written during the sprint, not by this run.** |
| not written | No second note was warranted: no concept was explained twice this sprint, and the two proposals below were not accepted during an activity start. | This run creates no note (Axe 3 below proposes, it does not write). |

## Axe 2: Methodology Capitalization

_What worked and what did not in the GSE-One methodology itself this sprint.
Aligned with compound.md activity §2.1–§2.6 — Axe 2 (Methodology Capitalization) steps._

**Route: pending orchestration Gate — synthesis only.** Per this run's scope, no
`methodology-feedback.md` and no ticket drafts were written; the §2.3 Closure Gate belongs to the
orchestrator, and `config.yaml → github.enabled: true` with a resolvable upstream means all three
routes are open to it. Themes are numbered `M1–M5` (distinct from sprint 2's `T1–T6`, which are
referenced by name where they recur).

**Coach invocation at the §2.0 feed was not performed by this run** — the skill assigns that
invocation to the orchestrator, and this is a delegated context. The cross-sprint signal was instead
merged from `status.yaml → workflow_observations[]` (55 entries when read; 63 after this run's Step 2.7 append), `counters.py health` and the
briefing's own recap. Disclosed because "the coach was not invoked" and "the coach had nothing to
say" must stay distinguishable.

### Observations Gathered

Sources scanned: `review.md` (18 findings, including the AI-Integrity table and the process
paragraphs), `.gse/decisions.md` (**one** `Type: methodology-deviation` entry with `Sprint: 3` —
`DEC-016`, an Inform-tier state repair; sprint 1 had three, sprint 2 none),
`status.yaml → activity_history` (9 entries) and `workflow_observations` (8 raw sprint-3 entries, all
from the opening — C9), `plan-summary.md` (scope changes, coherence alerts, outcome metrics),
`plan.yaml` (`budget`, `risks`, `coherence`), `release.md`, `TCP-004`, `TCP-005`, `.github/workflows/ci.yml`,
`docs/sprints/sprint-01|02/{compound,plan-summary}.md`, `counters.py health`, and the three
`plan-summary.md` archives for the calibration review.

| # | Observation | Source | Theme | Severity |
|---|---|---|---|---|
| O1 | Remediation ran at 0 points for the third consecutive sprint: 10 findings fixed and 3 hotfix commits, all outside a 3/3 budget with `remediation: 0` recorded at PLAN. | `plan-summary.md` §Mode and budget, §Coherence; `plan.yaml.budget`; `activity_history` fix/deliver notes | M1 | HIGH |
| O2 | `plan-summary.md` commits to escalating the coach's reserve advice into a DEC at the next planning Gate ("per compound T1") — **no such DEC exists**, and none of the four pool tasks that could own it was created. The escalation rule is prose. | `plan-summary.md` §Coherence; `.gse/decisions.md` (no remediation entry); `backlog.yaml` | M1 | HIGH |
| O3 | Four MEDIUM and four LOW findings have no owning pool item (RVW-192, 195b, 197, 199, 200–203); TASK-017 is the only finding this sprint that got one. The owner rule proposed at sprint 2 (`T1`) was not adopted. | `backlog.yaml`; `review.md` statuses; C5 | M1 | MEDIUM |
| O4 | A test asserted that a guard was **written**, never that it **fires** (TST-050, `RVW-198`) — the same shape as the dead `tee` it was written to replace. | `review.md` RVW-198; `src/policy.test.ts`; `d7228a6` | M2 | HIGH |
| O5 | A finding's root cause rested on an unmeasured number (52 B) and was re-measured at 1645 B; the premise was withdrawn. The conclusion survived; the evidence did not. | `review.md` RVW-191; `c8a75c8`; `ci.yml` comment | M2 | HIGH |
| O6 | `COVERAGE`-style vacuous checks persist after being named twice: the built-output specs skip without `dist/` (fixed inside CI by TASK-009), and CI then failed to prove they ran — so the mechanism "green means executed" is still false on the runner. | `review.md`; `plan-summary.md` §Risks; `TASK-017`; `ci.yml` REMOVED block | M2 | HIGH |
| O7 | `ci.yml`'s header still describes the guard it withdrew ("the guard step after the run catches a summary that still reports skipped tests") while the body removes it. TASK-017's fourth AC is unmet. | `.github/workflows/ci.yml` header vs REMOVED block | M2 | MEDIUM |
| O8 | Four independent arithmetic errors in the sprint's own summary (C1, C2, C4, C5), one activity after the review that held the truth — despite `LRN-002` and `review.custom_checks[0]` mandating recomputation. | `plan-summary.md`; `review.md`; `status.yaml`; LRN-002; `config.yaml` | M3 | HIGH |
| O9 | A per-finding status cannot express "half fixed": RVW-195 reads `fixed`, RVW-195b is listed open in `release.md` and counted in `review_findings_open`. Two artefacts, one finding, two answers. | `review.md` RVW-195/205; `release.md`; `status.yaml:4` | M3 | MEDIUM |
| O10 | Activity timestamps drift progressively from git (+17 min at plan, +117 min at fix) rather than by a constant offset; the hotfix commit named in `plan-summary.md` (`19d0461`) is not the commit `v0.3.1` tags (`b1605b1`); `release.md` has no v0.3.1 entry. | `git log --format=%cI`; `activity_history`; `git rev-list -n1 v0.3.1`; `release.md` | M3 | MEDIUM |
| O11 | The coach ledger has 8 sprint-3 entries, all timestamped at the sprint opening; no observation was written at any of the 9 in-sprint closures. Sprint 2's `T6`/`O14` (design-half closures unobserved) recurred at full width. | `status.yaml → workflow_observations`; `activity_history`; C9 | M4 | HIGH |
| O12 | The P16 counters were not written all sprint (`counters.py health`: stale, 9 transitions, last write before the sprint opened), so `consecutive_acceptances: 1` is an inherited value being read as a measurement. | `counters.py health`; `status.yaml`; C10 | M4 | MEDIUM |
| O13 | Two reviewer perspectives returned empty output and were re-dispatched with narrow briefs; both reported immediately. The empty output is recorded in `review.md` rather than read as "no findings" — a genuine improvement over sprint 2's `T6`. | `review.md` §Coverage | M4 | LOW |
| O14 | `preview` was skipped on the premise "the sprint changed no visible UI" while the sprint added three user-visible surfaces, and the review then raised two UX MEDIUMs on them. The skip test is keyed to feature/artefact type, not to surface. | `plan-summary.md` §Activity flow; `review.md` RVW-192/193; `release.md` §What's New | M5 | MEDIUM |
| O15 | A recorded concession was treated as discharged: `pages.yml` may publish a commit CI would reject — named in `TCP-005` and `review.md` ("owned by nobody") and owned by no AC, DEC or TASK. Likewise lint is absent from CI, named in `TCP-005` only. | `TCP-005` §Concessions; `review.md` closing paragraph; `.github/workflows/*` | M5 | MEDIUM |
| O16 | `activity_history` holds 9 entries beginning at `plan`; `collect` and `assess` have no row although `plan.yaml` records their completion times. The deterministic audit **does** flag this (`workflow-artefacts`, MEDIUM) — but reports **all nine** activities as missing, because `plan.yaml` spells them `collect` and `activity_history` spells them `/gse:plan`. Two rows are genuinely absent; seven are a spelling convention. | `status.yaml`; `plan.yaml.workflow.completed`; `project-audit.py --json` (workflow-artefacts finding) | M5 | LOW |
| O17 | Finding density moved 10 → 45 → 18 across three sprints on an identical budget and mode (3.3 → 15 → 6 per point). Sprint 3, the lowest density, is also the sprint with the fewest contract findings — so density is measuring *where* defects live, not *how many* the work contains. | three `plan-summary.md` archives; `review.md`; C12 | M1 | MEDIUM |

### Themes (Consolidated)

| Theme | Effective practices | Friction points | Missing capabilities | Improvement proposal |
|---|---|---|---|---|
| **M1 Remediation is real work with no line, no owner and no escalation** (O1, O2, O3, O17) — the sprint's largest cost is produced by REVIEW, after the budget closed, and the resulting items have neither points nor owners. The escalation rule written at sprint 2 ("third emission becomes a DEC") did not execute. | The scope decision was disclosed as a decision, not absorbed: `plan-summary.md` says 10 fixed / 7–8 carried and names the reason. The coach's advice is preserved verbatim three times, so the repetition is auditable. Sprint 3 *did* create one owner (TASK-017) the moment a finding had an owner-shaped remedy. | Remediation cannot be negotiated because no field holds it. Carried findings are described in prose with no TASK id, so the next PLAN has nothing to schedule — 8 of 8 open findings are unowned. The escalation rule is itself a sentence in a summary, i.e. the same "presence check standing in for a mechanism" that sprint 2's `T2` diagnosed. | A second budget line, an owner rule with a default, and an escalation that writes state instead of prose. | (a) `plan.yaml.budget.review_driven: {items, points_estimate}` written at REVIEW closure, read by `complexity_budget` and `sprint_velocity` as `consumed + review_driven`. (b) Before DELIVER, every open finding must carry an owning `TASK` id or an explicit `accepted-risk` DEC — an unowned finding fails DELIVER's integrity pass. (c) **The escalation stops being prose**: the reserve advice stands at 3 emissions and 0 adoptions, and the summary already promised a DEC at the next planning Gate — sprint-4 PLAN either adopts it or authors that DEC there. No fifth advisory. (d) Report density **split by class** (contract/seam findings vs vacuous-check findings) rather than as one number, because the 10 → 45 → 18 swing tracks where defects were looked for, not how much work there was. |
| **M2 A check that cannot fail is not a check** (O4, O5, O6, O7) — three mechanisms reported green while asserting nothing, and one comment still advertises a withdrawn control. | Every one was eventually caught by a human-readable cross-check, and two were **withdrawn** instead of shipped — the honest outcome. The mutation-proof practice (8 instances) is what made the vacuity visible. | The project has no rule that a new guard must be shown to fail *before* it is trusted, so TST-050 could assert the guard's text and pass. Measurements inside findings are written as if taken. A withdrawal leaves its description behind in the same file. | Mutation-first for guards, and a "withdraw the description with the control" rule. | (a) Any new or changed guard ships with the revert transcript in its campaign (the `TCP-004`/`TCP-005` pattern becomes mandatory, not exemplary). (b) A finding that rests on a number carries command + output, or is labelled a hypothesis (P15). (c) A withdrawal commit must remove the claim from the artefact that made it — TASK-017's AC already says this; make it a review check. |
| **M3 Records are still maintained by hand one activity after the truth exists** (O8, O9, O10) — counts, a partial status, timestamps and a tag name. | The errors are now cheap to find because the authoritative artefacts are clean and derived-able: `review.md` statuses, `git log`, `git rev-list`. Three of the four were caught *by this run* with one command each — a status count, a commit grep, and `git rev-list -n1 v0.3.1`. | The rule (`LRN-002`, `review.custom_checks[0]`) was written at sprint-2 close and was not executed one sprint later — the same fate as the coach-contract rule written at sprint-1 close, which is why "written" is not the missing capability here; an executable step is. `activity_history` drifts because it is appended by hand. No status value can say "half fixed", so two files disagree by one by construction. | A derived-numbers step at DELIVER, and a status vocabulary that can carry a commit. | (a) DELIVER computes `plan-summary.md`'s metric table from `review.md` (`grep -c`) and `git log`, and cites the command. (b) `Status: fixed` requires `fixed_by_commit`; a half-fixed finding is `fixed-partial` with both refs. (c) A validation compares `activity_history` against `plan.yaml.workflow.completed` and fails on a missing row (this would have caught O16 and O10's parent). (d) A tag must have a release-note entry, or the tag is not cut. |
| **M4 Observation liveness: perspectives improved, the coach did not** (O11, O12, O13) — the two empty reviewer dispatches were handled correctly; the coach ran at the planning boundary and never during the sprint. | Re-dispatching with a narrow brief converted silence into a report, and the empty output is recorded — exactly the behaviour sprint 2 asked for. The counters' deterministic backstop **fired** and was readable in one command. | The coach contract (Step 5 of Sprint Plan Maintenance) was unmet for nine closures, and nothing in the sprint noticed — the ledger's 8 entries made it *look* observed. `consecutive_acceptances` therefore measured the agent's diligence, not the user's engagement, for the third time. | A liveness signal that does not depend on the agent remembering to narrate. | (a) Record coach invocations **mechanically** (timestamp + moment + axes) before the narrative entry, so a gap is arithmetic. (b) Bind the coach to the LC02 closures explicitly — `reqs`, `design`, `tests` — the half of the sprint where it never fires. (c) Either derive the P16 counters from Gate responses programmatically, or record a DEC that the project does not use them: a counter written "when remembered" is worse than no counter, because it produces a number that reads as a measurement. |
| **M5 Skip tests and dispositions are keyed to the wrong noun** (O14, O15, O16) — `preview` skipped on "no feature" while the sprint changed surfaces; a campaign's concession was counted as discharged; two activity rows were never written, and the audit that catches it reports nine. | Each was recorded rather than hidden — the skip reason, the concession, and (eventually) the mismatch. `plan.yaml` and `activity_history` disagreeing is how O16 became visible at all, and the deterministic check does fire. | A skip test written against `artefact_type` cannot see a UX change inside a storage task. A "concessions stated rather than hidden" section has no owner column, so stating is mistaken for closing. And a check whose evidence cannot be read at face value is worse than none: the workflow finding names all nine activities, so it would send a reader hunting for nine silent skips instead of one spelling convention plus two absent rows. | Surface-based skip criteria, an owner column for concessions, and evidence a human can act on. | (a) `preview` is skipped only when no user-visible string, status region, control or prompt changes — `artefact_type` is not consulted. (b) Every entry in a campaign's concessions section names an owner (`TASK-` id or DEC) or the campaign is incomplete; DELIVER's integrity pass reads it. (c) `collect`/`assess` append their own `activity_history` rows, or a validation compares `plan.yaml.workflow.completed` against `activity_history` **after normalising the activity name** and reports only the genuinely missing rows (same validation as M3c). |

### Calibration falsifiability review

**Archives carrying an outcome-metrics section: exactly 2 of 3** — `docs/sprints/sprint-02/plan-summary.md`
and `docs/sprints/sprint-03/plan-summary.md`, both under the heading `## Outcome metrics` (template
heading is `## Outcome Metrics (calibration data)`; neither matches it verbatim, so a literal-match
guard would still find 0). **Sprint 1 carries none** — its numbers sit under `## Budget`,
`## Tasks` and `## Quality evidence`. The skill's guard ("skip silently if fewer than 2 archives carry
the metrics section") **does not trigger this time**; it triggered at sprint 2, when only one archive
existed. Sprint 1's numbers are recomputed here from its own headings so that n=3 is usable.

| Constant / metric | Sprint 1 | Sprint 2 | Sprint 3 | Reading at n=3 |
|---|---|---|---|---|
| Budget planned / consumed / remediation | 3 / 3 / **0** | 3 / 3 / **0** | 3 / 3 / **0** | Three sprints at exactly 100 % with remediation recorded as zero while 10–45 fixes were performed. The 3-point ceiling has never been tested as a capacity — it closes by construction because the work that would exceed it is classified outside. **Unchanged conclusion from sprint 2, now with a third point.** |
| Findings (total; per delivered point) | 10 (≈30 with LOWs); 3.3 | 45; 15 | **18**; 6 | The series quoted by the coach (10 → 45 → 18) is correct (C12). It is **not** a capacity signal: sprint 3's low density comes from the contract being written first, not from less work. A metric that swings 5× with identical inputs measures where reviewers looked. |
| HIGH findings | 1 | 2 | **2** (RVW-190, RVW-204) | Both sprint-3 HIGHs were in the *fix* of a MEDIUM-class area, and RVW-204 was invisible to the first pass. Consistent with M2: severity concentrates where a change is made under time pressure. |
| Review / fix rounds | 1 + 1 | 1 + 1 | 2 review + 2 fix + 3 post-tag hotfixes | Rework rose for the first time, and it rose *after* the review — the fix pass was the risky activity. No devil-advocate escalation was needed (`fix_attempts` 0), so the "high rework with zero escalation" contradiction still does not apply. |
| `consecutive_acceptances` (threshold: intermediate = 5) | 0 — never written | 1 — first write in project history | **1 — not written this sprint** (C10) | **Now a genuine contradiction, structural rather than behavioural.** Across three sprints the counter has been written once. It cannot reach 5 because it is written when remembered; the observed 0-Discuss-selection pattern (~19 Gates counted in sprint 2, sprint 3's uncounted) is therefore unmeasurable. The counter measures diligence, not pushback — and an unwritten counter that reads 1 is worse than an absent one. |
| `fix_attempts_on_current_symptom` (threshold: intermediate = 3) | 0 | 0 | 0 | Never under pressure: every symptom in three sprints was resolved by the first patch that followed a read. **Unfalsified, and not falsifiable in this project** — the escalation path has no instance. |
| Tests / coverage | 61 / 96.29 % | 112 / 96.84 % | 179 / 97.33 % | Monotone, and still inflated: sprint 3's count includes built-output specs that skip when `dist/` is absent and one declared test (TST-051) that does not exist (C11). The number cannot distinguish ran from skipped, and sprint 3 added a case where the *runner* could not be shown to run them. |
| Health at close | 7.8 | 7.5 | **not re-derived** — `status.yaml` still holds the sprint-2 value; `release.md` says so | The one dimension the methodology computes at REVIEW closure was not computed in sprint 3, so there is no delta. Recorded as a gap, not as a stable 7.5. |

**Verdict.** At n=3 the calibration is **still not contradicted on a threshold value**, but two
structural conclusions are now supported by evidence rather than inference:

1. **The pushback counter is not a measurement of the user.** Written 1 time in 3 sprints, against a
   threshold of 5, with `counters.py health` reporting stale (9 transitions) *at sprint close*. The
   low observed value is an artefact of write discipline. No threshold change is proposed — the
   proposal is the mechanism (M4c): derive the counter from Gate responses, or retire it with a DEC.
2. **Finding density per point is not fit to be the capacity signal** that sprint 2's `T1` proposed
   to watch. It moved 3.3 → 15 → 6 on identical budgets, and its lowest value is the sprint with the
   most expensive verification work. The improvement stays (remediation needs a line and an owner)
   but the *metric* should be split by class (M1d) — and the missing number in all three archives is
   **remediation effort**, which no sprint has ever recorded.

No threshold recalibration is proposed. With three sprints, one unwritten counter and two missing
archive sections, fitting new constants would be fitting noise — which is the same verdict sprint 2
reached, now with the evidence to back the two mechanism proposals above.

### Closure Gate Outcome

- **Observations collected:** 17
- **Themes identified:** 5 (M1 remediation without a line or an owner, M2 checks that cannot fail,
  M3 hand-maintained records, M4 observation liveness, M5 skip tests and dispositions)
- **Severity split:** 7 HIGH / 8 MEDIUM / 2 LOW
- **Route chosen:** **`pending orchestration Gate`** — this run synthesised only (per scope). The
  §2.3 menu is: (1) local export `methodology-feedback.md`; (2) GitHub tickets (upstream resolves —
  `config.yaml → github.upstream_repo` is empty, so resolution order falls to the installed manifest);
  (3) both; (4) Discuss. With the 3-ticket cap, routes 2/3 would select **M1, M2, M3** by severity.
- **References:**
  - `methodology-feedback.md`: **not produced** (route pending)
  - `compound-tickets-draft.yaml`: **not produced** (route pending; no file exists for sprint 3)
- **Workflow ledger:** 8 raw observations from 8 axes condensed into 8 `summarized: true` entries by
  Step 2.7 — written to `.gse/status.yaml` by this run; the raw entries are retained in place and
  marked `summarized: true`.

## Axe 3: Competency Capitalization

_User's learning journey — update notes, competency map, propose next topics.
Aligned with compound.md activity §3 — Axe 3 (Competency Capitalization) steps._

### Learning Notes Updated / Created

| LRN- | Topic | Source (sprint evidence) | Note file |
|---|---|---|---|
| **LRN-003** | Trace edges are promises, not notes | Accepted preamble at the sprint-3 opening (11:25Z, coach pedagogy axis), carried from sprint 1's `not-now`; specimen `RVW-178`. Committed at `5589baf`. | `docs/learning/LRN-003-trace-edges.md` |
| — | **No new note created by this run** | Nothing in the sprint required a concept to be explained twice, and neither proposal below was accepted during an activity start. Manufacturing a note to fill a table would be the defect this compound is about. | none |

### Competency Map Updates

_Evidence only. `.gse/profile.yaml` holds a project-local `competencies` block (three entries before this run, four
after it, all `level: practising`) which is **not** the template's `competency_map.topics` schema (whose levels are
`not-seen | mentioned | explained | practiced`). That divergence predates this run and is recorded
below rather than silently normalised — a schema rewrite is an `/gse:hug --update` act, not a
capitalization edit._

| Area | Before | After | Evidence |
|---|---|---|---|
| **Sprint discipline — accepting a partial fix scope with its cost stated** | `practising` (sprint 2: accepted a 3-of-45 fix scope instead of declaring the sprint clean) | **`practising` — evidence extended, level unchanged.** A second sprint in the same shape: 10 of 18 findings fixed, 7–8 carried with visible statuses, and the release notes published the open items rather than a green table. | `plan-summary.md`; `release.md` §Known Issues; `review.md` statuses |
| **Claim withdrawal under pressure** *(new entry)* | absent | **`practising`** — accepted removing a CI guard and a finding's premise rather than keeping a control that could not be shown to work, with the gap named in the release notes and owned by TASK-017. Rejecting green-but-unproven is the same judgement as rejecting a convenient reordering in sprint 2. | `release.md` §Known Issues; `TASK-017`; `c8a75c8`; `ci.yml` REMOVED block; `review.md` RVW-191 |
| **Traceability verification** | `practising` (sprint 2: RVW-178 found and closed) | **unchanged.** Sprint 3's trace residue (REQ-005's new ACs had no `tested_by` edge; TST-052 has no `Validates:`) is an *agent* failure to derive, not user evidence either way. Extending this entry on that evidence would be manufacturing a signal. | `alignment.md`; `src/` resolution of TST-040–052 |
| **Mutation thinking** | `practising` (sprint 2: both new assertions reverted) | **unchanged.** Eight mutation proofs ran this sprint, but they were the producer's discipline, not a user demonstration; no artefact shows the user demanding one. | `TCP-004`, `TCP-005` |
| **Schema note** | — | `profile.yaml → competencies[*].level: practising` is outside the template's enum (`not-seen | mentioned | explained | practiced`). Recorded here; a normalisation belongs to `/gse:hug --update`. | `.opencode/templates/profile.yaml:63-70`; `.gse/profile.yaml:26-48` |

**Profile update applied by this run:** `sprint_discipline` evidence extended to sprint 3, one new
`claim_withdrawal` entry added, `last_practiced` updated to `2026-12-11`. No dimension, no learning
goal and no decision-involvement setting was changed — nothing in the sprint contradicts the declared
profile, and the coach recorded no drift (O12 shows the counter cannot support a drift claim either
way).

### Proactive LEARN Proposals

_Proposals only. Per P14 the preamble is offered at the next activity start; this run writes no note
and the orchestrator owns the offer. Two, not more: the cap is a limit, not a target._

1. **"Does the check bite? — mutation proof for guards, thresholds and green checks"** — the material
   is this sprint's own pair: TST-050 asserted that the skip guard was *written* and never that it
   *fires* (`RVW-198` → `d7228a6`), and a finding's root cause rested on a 52-byte measurement that
   re-measured at 1645 bytes (`RVW-191`, withdrawn). The lesson is not "write tests" — it is that a
   guard's own test can pass while the guard is inert, and that the cheapest proof is to break the
   thing and watch. ~5 min quick (the two specimens) / ~15 min deep (write a revert transcript, then
   withdraw a guard honestly). Grounded in `TCP-004`/`TCP-005`'s mutation tables and `TASK-017`.
2. **"A fix closes one route and reopens the other — sibling-path auditing after a fix"** — the
   material is `RVW-190`: `DEC-013` refused writes *over* the cap, and the advance path wrote *under*
   it, so the guard was satisfied and the data was lost. Generalises to any fix verified on the route
   the bug report walked. ~15 min deep. Grounded in `review.md` RVW-190/204 and `DEC-013`'s context
   paragraph.

**Not proposed:** a `/gse:hug --update`. The two counter-based drift hypotheses sprint 2 left open
are unanswerable this sprint (C10), and the sprint's own decisions (DEC-014's revision, DEC-016's
state repair and the withdrawal of a guard) all read as judgement under pressure, not as a profile
mismatch.

## Integration Outcomes

*Populated by `/gse:integrate` (Axe 2 routing) — runs after COMPOUND. Empty until integration runs.*

### Submitted Issues

| Source observation | Target | Issue URL |
|---|---|---|
| — (integration not yet run; Axe 2 route `pending orchestration Gate`) | — | — |

### Deferred

| Source observation | Reason | Re-propose when |
|---|---|---|
| Themes M1–M5 | The §2.3 route Gate belongs to the orchestrator, not this delegated run | at `/gse:integrate Axe 2`, or when the route Gate runs |
| Theme M1 (remediation budget) | third emission already made (and a fourth withheld as saturation); `plan-summary.md` promised a DEC at the next planning Gate and none was written | sprint-4 `/gse:plan --strategic`: adopt the reserve or author the DEC there — no fifth advisory |
| Theme M4 (counter mechanism) | needs a decision, not a ticket: derive or retire the P16 counters | sprint-4 PLAN, as a `DEC` |
| Themes M2, M3, M5 | over the 3-ticket cap if route 2 is chosen; M3's fix is largely local tooling (derive at DELIVER), not upstream | next compound if the theme recurs |
| Learning proposals 1 and 2 | offered at the next activity start, not accepted here | sprint-4 first activity |

## Summary

### Key Metrics

| Metric | Value |
|---|---|
| Items completed | 2 sprint TASKs (TASK-014, TASK-009) + 1 pool TASK created (TASK-017) + 10 findings fixed |
| Complexity consumed | 3/3 planned, 0 remaining, **remediation 0** recorded at PLAN. Review-driven work outside the budget: 10 fixes + 3 hotfix commits, unaccounted |
| Review findings resolved | **10 of 18** (2 HIGH, 12 MEDIUM, 4 LOW total); 1 withdrawn; **7 open by `Status:` / 8 by substance** (C3–C5) — `plan-summary.md`'s 12 fixed / 8 carried does not reconcile with `review.md` |
| Learning notes generated | 1 (LRN-003, written in-sprint; none created by this run); 2 LEARN topics proposed |
| Health score delta | **not measured** — `status.yaml` still holds 7.5 from sprint-2 REVIEW closure; `release.md` states it |
| Test evidence | 179 passing in 19 files, 97.33 % lines, 60/60 floors (`TCP-004` 166/19, `TCP-005` 120/16, union after FIX); 8 mutation proofs; CI red twice then green; **TST-051 (Chrome) never written** |
| Delivery | v0.3.0 `754a425` + v0.3.1 `b1605b1` (hotfix, no release-note entry) |
| Consolidation (Step 4.5) | 7 REQs carried (1 added this sprint, 3 changed, 0 retired), 13 TSTs declared (12 executable), 3 `tested_by` repairs applied, 0 feature slugs inferred, traceability check clean, REQ id guard OK — see `alignment.md` |

### Top 3 Takeaways

1. **The sprint's HIGH was created by the sprint's own fix.** `DEC-013` refused writes *above* the
   cap; the advance path wrote *at* it, so the guard was satisfied and entries 501–700 were erased
   (RVW-190), and the fix then announced "Added …" for a write it had refused (RVW-204). A guard is
   only proved against the routes you enumerate, and a fix pass is where the next HIGH comes from —
   which is why the second adversarial pass reviewed the patches and found it.
2. **Three green checks were not checks, and the sprint said so.** A test asserted a guard's text
   instead of its firing; a finding's evidence was a number nobody measured; the CI's fail-on-skip
   guard could not be shown to work on the runner and was **withdrawn** rather than shipped. The
   withdrawal is the deliverable — but its description is still in `ci.yml`'s header, which is the
   one part of the withdrawal that did not finish.
3. **The records were recomputed and four of them were wrong — one activity after the review that
   held the truth.** Findings at close / fixed / carried / second-pass: **13/12/8/5** in
   `plan-summary.md` against **14/10/7–8/4** in `review.md`, plus a timestamp offset that is not
   constant and a tag with no release note. `LRN-002` and `review.custom_checks[0]` both say to derive
   these numbers; the rule was written and not executed, which is precisely the defect class this
   sprint was about.

## Integration (via /gse:integrate, 2026-12-11)

**Axe 1 — project.** Three checks added to `.gse/config.yaml → review.custom_checks`, each naming the
defect it prevents: recompute at *activity closure* (M3 — five of twelve numbers were wrong), prove
every guard fires (M2 — TST-050 asserted a guard's text), and re-check skipped activities at REVIEW
(M5 — `preview` was skipped as "no visible UI" on a sprint that produced two UX findings on that UI).

**Axe 2 — methodology.** **No tickets** (standing decision: teaching material, not reports upstream).
The feedback document stands as the record. Two corrections are **proposed, not decided**, because
they change process and belong to a Gate:
1. **The missing budget-reserve DEC** (M1). Sprint 2's close promised it; it was never written. Sprint
   4 opens on TASK-012 at 3 points with zero reserve — the fourth sprint in that shape. This is the
   first decision of sprint-4 PLAN, not something INTEGRATE can settle.
2. **Owners for the 8 open findings.** Creating TASKs is a write into a frozen sprint; they are
   routed explicitly for sprint-4 PLAN instead.

**Axe 3 — competencies.** `profile.yaml` gained `claim_verification` (developing) and
`withholding_unproven_controls` (practising), both citing this sprint's evidence, and one learning
goal about judging whether a check is honest enough to keep.

**Deferred by design:** the coach-liveness defect (M4) is an orchestrator contract issue, not a
project one; it is carried in the feedback document and would need a methodology change upstream.
