---
gse:
  type: review
  sprint: 1
  branch: gse/sprint-01/integration
  status: reviewed
  created: "2026-12-10"
  updated: "2026-12-10"
  traces:
    derives_from: [PLN-001, REQ-001, REQ-002, REQ-003, REQ-101]
    implements: []
    tested_by: [TST-001, TST-002, TST-003, TST-004, TST-005, TST-006, TST-007, TST-008, TST-009, TST-010, TST-014]
    decided_by: [DEC-006, DEC-007, DEC-008, DEC-009]
---

# Review — Sprint 1

Seven perspectives ran in separate contexts against `gse/sprint-01/integration` @ `6433a8e`:
code-reviewer, requirements-analyst, test-strategist, security-auditor, architect, ux-advocate,
devil-advocate. Findings are **consolidated by theme**: seven reports produced ~60 raw entries and
many were the same defect seen from different angles. Source IDs are kept so any finding can be
traced back to the perspective that raised it.

**Devil's advocate is partial.** It exhausted its step budget after checking artefacts, git history
and all test sources. It did not run the suite, could not reproduce coverage, did not recover
DEC-009's pre-amendment text, and did not read `dashboard.html`. Its unchecked items are listed at
the end rather than silently dropped.

## Summary

| Severity | Count | Substance |
|---|---|---|
| HIGH | 1 | The three policy tests the strategy declares were never implemented |
| MEDIUM | 9 | Invariant contradiction in `countByStatus`; coverage floor unenforced and unrecorded; test-count inflation; ATDD claim narrower than stated; `npm run dev` clause unverified; OQ-005 never reached its REQ; form unstyled; coach silent all sprint; traceability inverted |
| LOW | ~20 | Test-assertion strength, config hygiene, contract-text drift, UX polish, `randomUUID` fallback, CSP disagreement |

Four perspectives independently found the same HIGH (`RVW-020`, `RVW-040`, `RVW-050`, `RVW-060`,
`RVW-080`). Convergence of that kind is treated as established, not as a matter of opinion.

---

## HIGH

### RVW-090 (HIGH) — TST-011/012/013/015 were never implemented, and the declared policy layer is 0%

- **Sources:** RVW-020 (code), RVW-040 (tests), RVW-050 (security), RVW-060 (architect), RVW-080 (devil)
- **Files:** `src/` (no policy test file), `eslint.config.js:15`, `docs/sprints/sprint-01/test-strategy.md:163-221`, `src/domain/applications.ts:6`, `docs/sprints/sprint-01/design.md:50`
- **Problem:** `TST-011` (domain imports nothing from React; single export site), `TST-012` (no raw-HTML sinks), `TST-013` (no server tier, no third-party origin) and `TST-015` (build smoke) have no code. `grep` for the four IDs across `src/` returns exactly one hit — a **comment** in `applications.ts:6` claiming TST-011 "enforces" the boundary. `REQ-003` AC3's only traced test is TST-013, which does not exist. The strategy declares a 20% policy layer; the delivered share is 0%.
- **Why it matters:** these are precisely the architectural and security invariants of the sprint. A stray `import { useState } from 'react'` in the domain, or a `dangerouslySetInnerHTML`, passes `npm test`, `tsc` and `eslint` silently. The source comment and the approved design both assert an enforcement that does not exist — a false claim inside the product is worse than an admitted gap.
- **Fix:** one policy test file (~30 lines) using `node:fs`: scan `src/domain/**` for react imports, scan `src/**` for the sink list, parse `package.json` for the forbidden deps, and assert `dist/index.html` asset paths when `dist/` exists (skip with a printed reason otherwise). Then the strategy's policy layer is real, and `REQ-003` AC3's trace points at something that runs.

## MEDIUM

### RVW-091 (MEDIUM) — `countByStatus` can return a total that disagrees with its own four counts

- **Sources:** RVW-021 (code), RVW-037 (requirements), RVW-042 (tests), RVW-063 (architect), RVW-082 (devil)
- **Files:** `src/domain/applications.ts:155-170`; `src/domain/applications.count.test.ts:108-129`; `ApplicationList.tsx:31`
- **Problem:** `total = list.length` is set before entries whose status is outside `STATUS_ORDER` are skipped. For a 3-row list with one unknown status, the chips read Pending 1 / Applied 1 / Interview 0 / Offer 0 / **Total 3** — a total that counts a row no chip accounts for. `TST-007` asserts both "sum of the four equals total" and this exception, so one test file states the invariant and violates it. The rendered list also shows a **blank** status cell for such a row (`STATUS_LABELS[status]` is `undefined`).
- **Why it matters:** `REQ-002` AC4 and DES-003 exist precisely to forbid a count disagreeing with the rows. Unreachable through the sprint-1 UI, but reachable through the sprint-2 storage boundary this defensive branch was written for. **This is my defect**: I wrote both halves of the contradiction into the strategy.
- **Fix:** derive `total` from the four counts (`sum`), and amend DES-003's contract text to "total = number of counted entries". Alternative: keep `total = list.length` and have the list filter unknown-status rows — but then say so. Either way one test must assert the chosen contract, not both.

### RVW-092 (MEDIUM) — "142/142" overstates breadth: 101 of those cases are one loop

- **Sources:** RVW-041 (tests), RVW-083 (devil)
- **Files:** `src/domain/applications.count.test.ts:91-106`
- **Problem:** `TST-007`'s loop emits 101 cases over sizes 0–100, each with a status round-robin `STATUS_ORDER[(index+size) % 4]`. Every fixture is perfectly balanced, no per-status count is ever asserted against the rows that carry it, and the sum-equals-total assertion is arithmetically forced by `total = length`. An uneven distribution (47 pending, 1 applied) is never generated. De-duplicated, the suite is **42 distinct cases**, not 142.
- **Fix:** replace the loop with a real property (arbitrary distributions) that asserts `counts[s] === rows.filter(a => a.status === s).length` per status. Report "5 scenarios + generated cases", not 101 tests.

### RVW-093 (MEDIUM) — The 60% coverage floor cannot fire, and no campaign evidence exists on disk

- **Sources:** RVW-028 (code), RVW-044 (tests), RVW-082, RVW-084 (devil)
- **Files:** `vite.config.ts:18-25` (no `thresholds`), `package.json:17` (`vitest run`, no `--coverage`), absent `docs/sprints/sprint-01/test-reports/`, `test_evidence.campaign_ref: null` everywhere
- **Problem:** `config.yaml → testing.coverage.minimum: 60` is labelled a Hard guardrail but nothing can fail on it — no coverage thresholds in the Vitest config and no coverage flag in the test script. Every `test_evidence.status: pass` rests on a prose summary string; no campaign artefact, timestamped report or per-file table exists. `plan.yaml` says 140/140 while `backlog.yaml` says 142/142.
- **Fix:** add `coverage.thresholds.lines: 60` (and run coverage in the test script); write one campaign artefact under `test-reports/`; reconcile the two counts and bump the evidence timestamps when re-stamped.

### RVW-094 (MEDIUM) — The TASK-002 ATDD claim is narrower than it reads

- **Sources:** RVW-081 (devil), RVW-045 (tests)
- **Files:** `git diff 73d17af 2234855 -- '*test*'` → `ApplicationForm.roleError.test.tsx` (+47, new); `.gse/backlog.yaml:77`
- **Problem:** The evidence says "ATDD verified — 3 acceptance test files unchanged between red and green". True for those three files, but the implementation commit **added** a fourth acceptance-level test (the Role-refusal mirror), and the red commit already carried two unnumbered tests (accepted-submission, `(required)`/hint). Six executed cases map to no TST id; four declared TSTs have no test. `vitest -t TST-010` runs a third of what actually covers the intake path.
- **Fix:** state the exception plainly ("3 red files unchanged; role-branch test written with the code"), give the three real behaviours TST ids (TST-016…018) and mark the two scaffold cases as scaffold cases in Test Data.

### RVW-095 (MEDIUM) — `REQ-003` AC1's "`npm run dev` serves the page" clause has no test and no evidence

- **Sources:** RVW-030 (requirements)
- **Problem:** AC1 has two clauses; `npm ci` is evidenced, the dev-server clause is asserted nowhere. `TST-015` covers install + build + asset paths only. This is the clause the day-5 demo actually depends on and the one a fresh machine breaks most often.
- **Fix:** add a step to TST-015 (start `npm run dev`, request the served URL, expect 200) or a 5-line smoke script run once against the Node 20+/npm 9+ baseline, recorded under `test-reports/`.

### RVW-096 (MEDIUM) — The refusal behaviour the user chose never reached `REQ-001`, and `OQ-005` is still `pending`

- **Sources:** RVW-033 (requirements)
- **Files:** `reqs.md:44-48` (`Changed: —`), `reqs.md:149-159` (OQ-005 pending), `design.md:207-217`, TST-010
- **Problem:** At DESIGN the user chose visible inline messages (`OQ-005 → DES-004`). That is new user-facing behaviour implemented in `ApplicationForm` and asserted by TST-010 — yet REQ-001 ("no application is added and the list is unchanged") never mentions a message, `Changed:` is still `—`, and `reqs.md`'s own copy of OQ-005 still reads `status: pending`. The traceability root for a user-decided behaviour is a design decision, and the origin question was never closed per P6.
- **Fix:** add AC7 to REQ-001 ("a message identifying the offending field is shown next to it, typed values kept"), set `Changed: DESIGN (OQ-005 → DES-004)`, and mark OQ-005 resolved with `answered_by: user`.

### RVW-097 (MEDIUM) — The intake form is the only unstyled component on the page

- **Sources:** RVW-070 (ux), RVW-071 (ux)
- **Files:** `src/components/ApplicationForm.tsx:55-111` (no style at all) vs `ApplicationList.tsx:40-53`, `StatusChips.tsx:62-90`
- **Problem:** The two fields stack as browser defaults, hints and errors are unstyled paragraphs, and `Add` is a default left-aligned button — sitting above a pill-chip row and a ruled list. The primary action visually loses to the read-only summary. The inline-style approach itself was never a recorded decision, and the three components use three different conventions (module constants, a factory, nothing).
- **Fix:** one small token module + a field row (`grid-template-columns: 1fr 1fr` with wrap), right-aligned Add, spacing rhythm. Record the styling choice so it stops being accidental.

### RVW-098 (MEDIUM) — The coach was never invoked after sprint 0; seven closures have no observation

- **Sources:** RVW-087 (devil)
- **Files:** `.gse/status.yaml:82-154` (`workflow_observations` stops at `12:54:42Z`, all `sprint: 0`); `config.yaml:143` (`coach.enabled: true`, all axes on)
- **Problem:** REQS, DESIGN, PREVIEW, TESTS and three PRODUCE closures all closed with zero coach observation. The orchestrator contract requires at least one observation per closure, and a `skip` must itself be traced. The empty ledger implies "coach ran, nothing to say" — the opposite of the truth.
- **Fix:** record the gap honestly as a `process_deviation` observation, then run the coach at REVIEW closure. **This is my omission**, not a tooling failure.

### RVW-099 (MEDIUM) — REQ↔TASK traceability runs backwards and tasks claim no requirements

- **Sources:** RVW-039 (requirements)
- **Files:** `reqs.md:49,67,84,101` (`derives_from (TASK-00N)`); `backlog.yaml` (`traces.implements: []` on all six)
- **Problem:** Each REQ says it derives from the task that implements it — the reverse of P6. No task claims a requirement, so per-task coverage ("does every `must` AC have a task?") cannot be run from `backlog.yaml` and scope reconciliation has nothing to compare on the requirement side.
- **Fix:** set `implements: [REQ-00N]` on TASK-001/002/003 and reword the REQ side as "Implemented by".

### RVW-100 (MEDIUM) — TST-014 arrived after TASK-003 closed, and TASK-003's evidence predates it

- **Sources:** RVW-088, RVW-085 (devil), RVW-043 (tests)
- **Problem:** TASK-003 was marked produced/merged at `14:59:47`; the performance test was committed at `15:02:07`. The evidence timestamp still reads `13:59:47Z` while the summary was retro-edited from 140 to 142 in a later commit — so "the task closed with this evidence" is not what happened. Separately, TST-014's scaling assertion cannot fail for the defect it names: with ~114 ms fixed overhead, quadratic growth yields ratio ≈ 5.8 against a threshold of 8.
- **Fix:** re-stamp TASK-003's evidence with TST-014 and a post-closure note; assert marginal cost per row (`(large − small)/375 < 2 ms/row`) or compare 500 vs 1000 rows.

---

## LOW (grouped — no DELIVER blocker)

**Test strength** — contrast tests measure the exported `CHIP_PALETTE` constants, not the rendered chip (RVW-027, RVW-047); TST-002/003 assert truthiness where TST-008 asserts exact strings, and TST-003 omits the `'list' in result === false` check (RVW-048); REQ-001 AC4/AC5 verified on `validateDraft` only, never through `addApplication` (RVW-035); role half of the whitespace and 80-boundary cases missing (RVW-046); duplicate-id intake untested although rows are keyed by id (RVW-049); `TST-009` called "end-to-end" while it is a props-seeded integration render (RVW-086).

**Contract and doc drift** — `STATUS_LABELS` is a public domain export the interface contract omits (RVW-061); Component Diagram assigns validation/append to `ApplicationForm` while `App` performs both (RVW-062); `STATUS_ORDER` silently doubles as membership whitelist, which a future non-chained status would break (RVW-065); sprint-2 storage seam compatible but the quota-message site and `?reset` reader are unassigned (RVW-064); "80 characters" means UTF-16 code units, undefined in the AC (RVW-036); TASK-004 still described as blocked by the already-resolved OQ-002, and `plan.yaml` repeats it as a live risk (RVW-038).

**Code hygiene** — `crypto.randomUUID()` has no fallback and throws outside a secure context, killing the only action on `npm run preview --host` (RVW-026); `handleAdd` uses a render-closure snapshot rather than a functional update (RVW-023); `MAX_FIELD_LENGTH` exported but unused, the "80" literal duplicated into the hint and messages (RVW-024); `aria-invalid="false"` asserts validity that was never established, `required` not exposed programmatically, `role="separator"` on a decorative divider exists for a test (RVW-025); `App`'s seed prop is an unvalidated public entry point (RVW-022); stale `_`-prefix lint justification, no `eslint-plugin-react-hooks` before sprint 2 adds an effect, coverage counting un-drivable `src/main.tsx` (RVW-028).

**UX polish** — error message indistinguishable from the hint above it, approved `⚠` marker not built (RVW-072); Total divider at 1.55:1, below the 3:1 non-text floor, so for low-contrast users Total reads as a sixth pill (RVW-074); success is silent while refusal is announced (RVW-075); long unbroken values overflow the grid column (RVW-073).

**Design/security disagreement** — `react/no-danger` catches one sink only; `jsx-no-script-url` and `no-danger-with-children` are off, and `.jsx` files fall outside the glob (RVW-051); `ApplicationList` indexes `STATUS_LABELS` with no membership guard (RVW-052); no CSP, and `design.md`'s dismissal of it conflates "no third-party origin" with "no inline-handler risk" (RVW-054 — a recorded rationale is contradicted, so this belongs at a Gate, not an Inform change); supply-chain commitments are prose with no CI to enforce them (RVW-053); `id` uniqueness assumed, not checked at the boundary (RVW-055).

**State** — `status.yaml.activity_history` carried four duplicate `notes:` keys with misattributed timestamps (RVW-086/RVW-084) — **repaired during this review, see below**; `last_activity: /gse:review` claimed an activity that had not run (RVW-089).

---

## Evidence that survived the attack

Stated explicitly, because an adversarial pass that only lists defects is itself untrustworthy:

- **TASK-003 ATDD is clean.** `git diff --stat 780ff40 d30120c -- '*test*'` is empty: the red acceptance tests were untouched by the implementation commit.
- **REQ-101's honesty is real.** Marked unverified in `reqs.md`, disclaimed in the test header, the 341.5 ms over-target number disclosed rather than hidden, and the 200 ms target explicitly not raised. TST-014's instrument split is a labelled proxy, not a renamed skip.
- **DES-001 domain purity is true in code** — `applications.ts` imports nothing at all. It is only the *test* that is missing.
- **DEC-003/DEC-005 lost nothing from INT-001.** All five card behaviours map to TASK-002/003 (sprint 1) and TASK-004/005 (sprint 2); the Express/SQLite cut is a recorded Gate with an excluded alternative and a review trigger.
- **DEC-009's account matches the git graph** — `8ad8e8c` is a linear ancestor, `149c434` a genuine merge commit.
- **PREVIEW ↔ code** — all nine approved UX amendments verified present in the DOM, including the colour-blind-safe muting (lightness, not hue) and full aria wiring.

## Repairs made during this review

- `.gse/status.yaml` `activity_history` — duplicate `notes:` keys removed, one note per entry, all seven sprint-1 closures preserved. A first repair attempt matched `activity_history:` inside an earlier `evidence:` string and overwrote part of the file; validation caught it, the file was restored from git and rewritten with a line-anchored match. Duplicate-key detection was added to the validation step.

## Not verified (devil's advocate exhausted its steps)

1. Whether the red commits genuinely failed — no suite was run at `73d17af`/`780ff40` (no `node_modules`, read-only).
2. Reproduction of 95.12% / 91.93% — no coverage artefact exists to check.
3. `DEC-009`'s pre-amendment text — recovered only from memory of the edit, not from history.
4. `docs/dashboard.html` contents.
5. Commit trailer compliance on every PRODUCE commit.

## Fix pass (FIX closure)

`/gse:fix` applied 18 items on `gse/sprint-01/fix/review-findings` (5 commits, fast-forward merged at `078866d`). Verified by the orchestrator independently of the sub-agent's report:

| Finding | Status | Evidence |
|---|---|---|
| RVW-090 (HIGH) | **Fixed** | `src/policy.test.ts` implements TST-011/012/013. Proven to bite: appending `import { useState } from "react"` to `src/domain/applications.ts` made TST-011 fail (`1 failed | 4 passed`); file restored. |
| RVW-091 (MEDIUM) | **Fixed** | `countByStatus` now computes `total` as the sum of the four counts; the old 3-with-2 assertion is now 2-and-sum-equals-total. |
| RVW-092 (MEDIUM) | **Fixed** | the 101-case loop replaced by an uneven distribution, 20 seeded lists and a 500-entry list asserting per-status counts against filtered rows. Case count fell 142 → 61 by removing duplicates, not coverage. |
| RVW-093 (MEDIUM) | **Fixed** | `coverage.thresholds` 60/60 in force; firing proved with `--coverage.thresholds.lines=99` → exit 1. Campaign `TCP-001` written to `test-reports/campaign-2026-12-10.md`. |
| RVW-094 (MEDIUM) | **Fixed** | TST-016/017/018 specified; the three unlabelled behaviours renamed to carry them; ATDD exception recorded in the strategy. |
| RVW-095 (MEDIUM) | **Fixed** | `scripts/smoke-dev.mjs` + `npm run smoke:dev`; HTTP 200 with `id="root"` observed. |
| RVW-096 (MEDIUM) | **Fixed** | REQ-001 AC7 added, `Changed:` set, OQ-005 resolved with `answered_by: user`. |
| RVW-097 (MEDIUM) | **Fixed** | `src/styles/theme.ts` token layer; form field row, spacing rhythm, right-aligned Add. Deviated from literal `1fr 1fr` to `repeat(auto-fit, minmax(12rem, 1fr))` — same intent, wraps without a media query. |
| RVW-098 (MEDIUM) | **Fixed** | coach invoked at review closure; the seven-closure gap recorded as a `process_deviation` observation rather than left silent. |
| RVW-099 (MEDIUM) | **Fixed** | REQs now say `implemented_by`; TASK-001/002/003 carry `implements: [REQ-…]`. |
| RVW-100 (MEDIUM) | **Fixed** | TASK-003 evidence re-stamped with TST-014, the post-closure note and campaign reference `TCP-001`. |
| RVW-072/073/074/075 (LOW, visible) | **Fixed** | error distinguished by colour + weight + `⚠` glyph; `overflowWrap` on row cells; divider at ≥3:1 computed from the rendered element; `role="status"` announcement on acceptance. |
| RVW-023/024/025/026/027/028/035/046/047/052 (LOW) | **Fixed** | discrete-event comment; `MAX_FIELD_LENGTH` interpolated; `aria-required`, valid-or-absent `aria-invalid`, decorative divider hidden; `randomUUID` fallback; contrast read from rendered elements; config hygiene + `eslint-plugin-react-hooks`; role boundary cases; `labelFor` render guard. |

**Deferred, not accepted** (recorded so they are decisions rather than omissions):

- **RVW-053** — no CI workflow (`npm ci` / audit / lockfile-drift gate). CI is a sprint-2 candidate; the sprint has no pipeline to break yet.
- **RVW-054** — CSP. The security pass contradicted `design.md`'s recorded rationale for dismissing it, so it needs a Gate of its own rather than a quiet code change. Deferred to sprint 2.

**Not closed by this pass:** REQ-101's Chrome measurement (still unverified by design) and TST-015 as an executable test (evidenced by `npm run build`, not encoded).

## Triage (as issued at review closure — superseded by the fix pass above)

`fix` is inserted at the head of `plan.yaml.workflow.pending` (MEDIUM findings present). Two findings were repaired in place during review (state ledger; duplicate-key validation). The remaining work splits into:

- **Fix now (blocking DELIVER on honesty, not functionality):** RVW-090 (policy tests), RVW-091 (total vs sum), RVW-093/094/100 (evidence artefacts, counts, re-stamping), RVW-095 (dev clause), RVW-096/099 (REQ amendments and trace direction).
- **Fix now (visible defect):** RVW-097 (unstyled form), plus the three cheap UX items — RVW-072 (error styling), RVW-074 (divider contrast), RVW-075 (silent success).
- **Defer to sprint 2 (recorded):** RVW-054 (CSP — contradicts a recorded rationale, needs a Gate), RVW-053 (CI workflow), RVW-092 (real property test), and the pure-hygiene LOWs.

None of this is inside the 3/3 sprint budget. That is stated rather than absorbed: review-driven work is legitimate, but it is not free, and it should not be hidden behind a consumed budget.
