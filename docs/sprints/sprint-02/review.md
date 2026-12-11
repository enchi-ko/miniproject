---
gse:
  type: review
  sprint: 2
  branch: gse/sprint-02/integration
  status: reviewed
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [PLN-002, REQ-003, REQ-004, REQ-005]
    implements: []
    tested_by: [TST-019, TST-022, TST-026, TST-031, TST-033, TST-035, TST-037, TST-038, TST-039]
    decided_by: [DEC-008, DEC-010, DEC-011]
---

# Review — Sprint 2

Six perspectives ran in separate contexts against `65e90f8..gse/sprint-02/chore/pages-publish`
(TASK-004 advance, TASK-005 persistence, TASK-007 CSP + publish): code-reviewer, security-auditor,
requirements-analyst, architect, test-strategist, ux-advocate. `Review execution: isolated`.
The devil's advocate pass follows in its own section (`DA execution: isolated`).

Findings are **consolidated by theme**: six reports produced ~41 raw entries and several were the
same defect seen from different angles (three perspectives independently found the cross-tab loss;
three found the false re-announcement claim). Source perspectives are kept on each finding.

Two of the six reviewers exhausted their step budget before their final verification sweep
(test-strategist, requirements-analyst); their unverified items are listed at the end rather than
silently dropped.

## Summary

| Severity | Count | Substance |
|---|---|---|
| HIGH | 2 | The 500-entry cap is enforced on read only, so the 501st application is silently lost; a repeated save failure is never re-announced to assistive tech and the test that claims it proves nothing |
| MEDIUM | 21 | A phantom test edge leaves the Pages asset-path criterion asserted by nothing; CSP assertions have no pipeline; `?reset` destroys on any GET; deployment tokens granted to the build job; no payload schema version (sprint-3 blocker); a 700-entry store is truncated then overwritten; cross-tab silent loss; the success announcement contradicts the failure banner; scope reconciliation missed a deck it was built to catch; anti-framing missing from eight Gate decisions; CSP has no acceptance criterion; test evidence says "pass" where the campaign says "owed" |
| LOW | 22 | Trace-edge staleness, comment/implementation drift, test-assertion noise, uncovered defensive branches, UX polish, action pins, an unscoped deck |

48 raw entries across six perspective reports → **45 findings** after de-duplication (three
perspectives independently found the cross-tab loss, three the false re-announcement, two the
skip-without-`dist` gap). The devil's advocate added 8 `[AI-INTEGRITY]` findings and **argued two
severities down**, both adopted: RVW-144 and RVW-145 moved from MEDIUM to LOW because the defects
are self-documented instrumentation limits with no consumer, not behavioural risks.

**Both HIGH findings were re-verified by the orchestrator at source** before inclusion (see each
entry). One reviewer severity was **downgraded** (`newId` fallback: HIGH → MEDIUM) because the
affected context is LAN preview over plain HTTP, not the HTTPS Pages deploy — recorded rather than
silently adjusted.

---

## HIGH

### RVW-140 (HIGH) — The 500-entry cap is enforced on read only: the 501st application saves as `{ok:true}` and is silently lost on reload

- **Perspective:** architect (orchestrator-verified at source)
- **Location:** `src/storage.ts:180-186` (`save`), `src/domain/applications.ts:145-160` (`addApplication`), `src/storage.ts:124-141` (`load` cap), `src/App.tsx:83-88`
- **Finding:** `save()` writes the array it is given, with no `ENTRY_LIMIT` clamp and no cap check in `addApplication`; `load()` keeps the **first** 500 valid entries (`if (retained.length === ENTRY_LIMIT) break`). The app appends to the **end**, so at 501 entries the screen shows 501 rows, the save reports success, and the reload keeps entries 1–500 — the entry just typed is the one that disappears. No banner fires, because the write genuinely succeeded.
- **Why it matters:** this contradicts `design.md`'s stated write-back semantics (`save() writes the retained array`) and routes around REQ-005 AC9 ("a failed save is never silent") precisely where that rule should do the most work. It is silent data loss, not a boundary nit.
- **Verified by orchestrator:** read `save()`, `addApplication()` and the `ENTRY_LIMIT` break in `load()`; confirmed append-at-end and write-without-clamp.
- **Suggestion:** enforce the cap on the write path — refuse with a visible message (`addApplication` returning a cap error, mirroring the field-error pattern) is preferable to silently trimming, because trimming leaves the user believing a row exists. Add a round-trip test `save(501) → load() → 500` and an integration test that the refusal is visible.
- **Task:** TASK-005 · **Status:** fixed · `fixed_by_commit: 4bd54fa`

### RVW-141 (HIGH) — A repeated save failure is never re-announced, and TST-035 asserts conditions that hold either way

- **Perspective:** test-strategist, code-reviewer, ux-advocate (three independent reports)
- **Location:** `src/App.tsx:133-140`, `src/components/Persistence.test.tsx:166-188`
- **Finding:** `saveFailure` goes `'quota' → 'quota'`; the banner text is a fixed string per reason and React bails out on an equal value, so the mounted `role="alert"` node receives no DOM mutation and does not re-announce. A screen-reader user therefore gets one warning per session, not one per failure. TST-035 asserts "one alert node" and "text equals QUOTA_MESSAGE" — both true whether or not re-announcement happens — while its title and comment assert the mechanism ("re-renders its text, so the live region announces again"). The test documents a behaviour the app does not have.
- **Why it matters:** quota failures are sticky, so every save after the first is silent for AT users. The preview decision this rests on (RVW-124) explicitly promised "never silent **per event**".
- **Verified by orchestrator:** read the `finally` block of TST-035 and the banner rendering; the assertion cannot fail for a non-re-announcing implementation.
- **Suggestion:** make the claim true — key the banner on a monotonic failure counter (or clear-then-set) so a repeat genuinely remounts — and assert the new node. If the behaviour is deliberately "one warning per session", then correct the test title, the comment and RVW-124 instead; do not leave a wrong comment standing in a codebase where comments are the specification.
- **Task:** TASK-005 · **Status:** fixed · `fixed_by_commit: 4bd54fa`

---

## MEDIUM

### RVW-142 (MEDIUM) — The `newId()` non-secure-context fallback (RVW-026) is untested

- **Perspective:** test-strategist · **Downgraded from HIGH by the orchestrator** (LAN `preview --host` is the only affected context; the Pages deploy is HTTPS)
- **Location:** `src/App.tsx:41-47`
- **Finding:** jsdom implements `crypto.randomUUID`, so the `?? local-…` branch never executes. Deleting the fallback leaves all 108 tests green while `npm run preview --host` over plain HTTP throws. Nothing asserts generated ids are non-empty or distinct, which AC6's id rule depends on.
- **Suggestion:** stub `globalThis.crypto.randomUUID` to `undefined`, assert an add still works and produces two distinct non-empty ids.
- **Task:** TASK-004 · **Status:** open

### RVW-143 (MEDIUM) — The CSP assertions never run in any existing pipeline

- **Perspective:** test-strategist, security-auditor
- **Location:** `src/policy.test.ts:96-110` (TST-013), `:179-229` (TST-037), `package.json` `test`, `.github/workflows/pages.yml:42-70`
- **Finding:** both built-output specs `context.skip()` when `dist/` is absent. `npm test` does not build; the Pages workflow builds but runs no tests. So in every pipeline that exists today those two specs skip — including on the artefact actually published. DEC-010's claim ("a test on the built output means a future build change cannot silently drop it") is not yet true of any pipeline. The campaign's 108-test count does not distinguish "ran" from "skipped".
- **Suggestion:** build before testing in the CI workflow (TASK-009), and/or add `npx vitest run src/policy.test.ts` to `pages.yml` between Install and Upload so the published build is the one asserted. When a recorded campaign is intended, a missing `dist/` should fail rather than skip.
- **Task:** TASK-007 · **Status:** open

### RVW-146 (MEDIUM) — `test_evidence` says `pass` / 100% where the campaign says the criterion is not satisfied

- **Perspective:** requirements-analyst
- **Location:** `.gse/backlog.yaml` TASK-007 `test_evidence`, `docs/sprints/sprint-02/test-reports/campaign-2026-12-11.md`
- **Finding:** TCP-002 states plainly that TASK-007's acceptance criterion is not satisfied until the deployed URL answers, while the machine-readable sibling field reports `status: pass, pass_rate: 100`. Anything reading state (the DELIVER gate, health, `/gse:status`, a future session) sees a clean pass.
- **Orchestrator note:** the reviewer's suggested fix (`status: partial`) is **rejected** — that value is outside the schema (`absent|pass|fail|skipped`) and inventing state is forbidden (P15). The prose is right; the field must be made right by adding an owner for the owed check, not by inventing an enum.
- **Suggestion:** see RVW-147 (successor TASK). Keep the summary as it is.
- **Task:** TASK-007 · **Status:** open

### RVW-147 (MEDIUM) — The post-deploy verification has no owner

- **Perspective:** requirements-analyst
- **Location:** `.gse/plan.yaml` (DELIVER pending), `.gse/backlog.yaml`
- **Finding:** "verify the URL after the deploy" is assigned to an activity, not an artefact. After the merge the deploy runs asynchronously; nothing forces a re-check, no TASK owns it, and the plan's `pending: [deliver]` carries no verification step. Closing TASK-007 at `review` is honest; the hole is downstream.
- **Suggestion:** create a pool TASK (traced to REQ-003, REQ-005, DEC-010) that owns "the Pages URL answers, reload survives, console has zero CSP violations", or add an explicit DELIVER checklist entry in `plan.yaml`.
- **Task:** TASK-007 · **Status:** open

### RVW-148 (MEDIUM) — The CSP ships with no acceptance criterion; two tests borrow REQ-003 AC3's trace

- **Perspective:** requirements-analyst
- **Location:** `reqs.md` REQ-003 (`Traces:` line 92, AC3), `test-strategy.md` TST-037/038
- **Finding:** REQ-003 AC3 is "no express/sqlite/better-sqlite3, no request to another origin". The CSP (DEC-010) and the mechanism scan (TST-038/DEC-008) are neither, yet both are traced there. REQ-003 is marked `**Changed:** —` and `tested_by` still reads `TST-013, TST-015`. A security control shipped this sprint with no requirement behind it.
- **Suggestion:** add REQ-003 AC4 ("the published build carries a meta CSP whose directive set is exactly DEC-010's, placed before the first script"), traced to TST-037.
- **Task:** TASK-007 · **Status:** open

### RVW-149 (MEDIUM) — Trace edges are stale in both directions, and a proven AC still reads "not asserted"

- **Perspective:** requirements-analyst
- **Location:** `reqs.md` lines 71, 75, 92, 113, 137, and the Traceability Matrix
- **Finding:** REQ-002 AC1's note still says its end-to-end scenario "is owed in sprint 2 and is not yet asserted anywhere" while TST-029 exercises exactly it. REQ-003 omits TST-037/038; REQ-005 omits TST-038/039. Trace edges exist in code but not in the requirement — the reverse of the usual failure, and worse for a reader, because it makes proven criteria look unproven.
- **Suggestion:** amend the three `Traces:` lines and the matrix; rewrite AC1's note as discharged by TST-029.
- **Task:** TASK-004, TASK-005, TASK-007 · **Status:** open

### RVW-150 (MEDIUM) — The test-only seed guards the read path but not the write path

- **Perspective:** architect
- **Location:** `src/App.tsx:70-74` (read guard) vs `:83-88` (`commit`), `design.md:164`
- **Finding:** the initializer skips `applyReset()`/`load()` when the seed prop is present, but `commit()` has no matching guard, so any mutation of a seeded `App` writes the fixtures into the real store. `AdvanceStatus.test.tsx` and `ApplicationList.test.tsx` render exactly that way and advance. The comment "a test cannot accidentally touch the store" is false, and the seed remains an unvalidated entry point into React state (one test deliberately injects out-of-contract statuses through it).
- **Suggestion:** derive `persisted = initialApplications === undefined` and skip `save()` when false; add one sentence to DES-007 stating the seed bypasses validation by design.
- **Task:** TASK-005 · **Status:** open

### RVW-151 (MEDIUM) — `design.md` still describes an unbuilt system and omits exports the code now needs

- **Perspective:** architect
- **Location:** `design.md:122-124, 150, 152, 154`
- **Finding:** after delivery the document still says `src/storage.ts` "does not exist yet and arrives with TASK-005", heads the storage contract "**Interface: storage (sprint 2, not built)**", and marks `advanceApplication` "**Not built yet.**". The domain contract also omits `labelFor` (imported by `App.tsx` and `ApplicationList.tsx`) and does not record that `nextStatus` returns `null` out of contract — behaviour `ApplicationList` relies on for tampered rows. Line 152 assigned that documentation debt to sprint 2; sprint 2 increased its usage instead.
- **Suggestion:** flip the markers, document `labelFor` and the out-of-contract row, list `applyReset`/`SaveFailureReason`/`SaveResult`.
- **Task:** TASK-005, TASK-007 · **Status:** open

### RVW-152 (MEDIUM) — The "one module owns each rule" policy guard was not extended to the sprint-2 rules

- **Perspective:** architect, code-reviewer
- **Location:** `src/policy.test.ts:52`
- **Finding:** `DOMAIN_FUNCTIONS = ['validateDraft', 'addApplication', 'countByStatus']`. `nextStatus` and `advanceApplication` — the two functions the design says no component may re-implement, and the exact shape RVW-116 warned about — are absent, so a component could declare its own and the policy suite stays green.
- **Suggestion:** add both names; the check goes green immediately because both are declared once in `src/domain/applications.ts`.
- **Task:** TASK-004 · **Status:** open

### RVW-153 (MEDIUM) — No payload schema version: the first required field addition wipes every stored list

- **Perspective:** architect
- **Location:** `src/storage.ts:70-116` (`normalizeEntry`), `design.md:159`
- **Finding:** the key name carries `v1`, the **payload** carries no version and there is no migration branch. `normalizeEntry` drops any entry missing a contract field, by design — so the moment a required field appears, every pre-existing entry fails validation and the user's whole list degrades to the empty state. Sprint 3's TASK-012 (deadlines, OQ-006) is precisely that change.
- **Suggestion:** decide before the field lands — either persist an envelope (`{v: 1, applications: […]}`) with an explicit migration step, or record a DEC that fields must be additive/optional and that a required field is a deliberate store-wiping change mitigated by `?reset`.
- **Task:** TASK-005 · **Status:** open

### RVW-154 (MEDIUM) — Cross-tab writes silently destroy each other

- **Perspective:** architect, code-reviewer, security-auditor (three independent reports)
- **Location:** `src/App.tsx:83-88`, `src/storage.ts:180-186`
- **Finding:** each tab writes the whole array from its own in-memory copy and nothing subscribes to `window` `storage` events. Tab A adds a row, stale Tab B adds one → B's `setItem` succeeds and overwrites A's row. The write succeeds, so `saveFailure` stays null and the "never silent" banner does not fire: exactly the silent loss AC9 exists to prevent, on the path it does not cover. Neither DES-007 nor DEC-011 states a single-tab assumption.
- **Suggestion:** add a `storage` listener that re-`load()`s the owned array (and re-renders), or record the single-tab assumption as an explicit decision plus a backlog TASK.
- **Task:** TASK-005 · **Status:** open

### RVW-155 (MEDIUM) — `pages: write` and `id-token: write` are granted to the build job that runs `npm ci`

- **Perspective:** security-auditor
- **Location:** `.github/workflows/pages.yml:27-31` (workflow-level), `:42-57` (build)
- **Finding:** `permissions` is declared at workflow level, so the `build` job — which executes dependency install scripts — holds the Pages deployment credential and can mint an OIDC token. `actions/checkout` also persists the token into `.git/config` by default. The comment above it says "Least privilege for the Pages deployment flow": true at workflow scope, false per job.
- **Suggestion:** move both scopes onto the `deploy` job; add `persist-credentials: false` to checkout (the job never pushes).
- **Task:** TASK-007 · **Status:** open

### RVW-156 (MEDIUM) — `?reset` destroys data on any GET navigation, accepts any value, and strips the parameter only after deleting

- **Perspective:** security-auditor
- **Location:** `src/storage.ts:204-219`, `src/App.tsx:72`
- **Finding:** `has('reset')` accepts any value, so `?reset=false` wipes. Destruction needs no confirmation: any external link, redirect, or sibling project on the shared `enchi-ko.github.io` origin (`<a href="/miniproject/?reset">`) erases the list. Secondary: the order is `removeItem` → `replaceState`, and the `catch` swallows a refused `replaceState`, so where the history call throws the parameter survives and a reload re-wipes — the one-shot property AC10 promises rests on a swallowed exception.
- **Suggestion:** require a deliberate value (`?reset=1`) and/or an in-page confirmation; strip the URL before deleting, or re-strip on the next load if `replaceState` failed.
- **Task:** TASK-005 · **Status:** open

### RVW-157 (MEDIUM) — The failure banner is only visible near the top of the list

- **Perspective:** ux-advocate
- **Location:** `src/App.tsx:133-140`
- **Finding:** with enough applications that the failing row is below the fold, a sighted user sees the row's status change in place — which reads as success — and discovers the loss on the next reload. The `role="alert"` region only serves AT users.
- **Suggestion:** keep the approved DOM position but make the banner sticky/pinned while a failure exists, or add a compact failure marker on the affected row.
- **Task:** TASK-005 · **Status:** open

---

## LOW

- **RVW-158 (LOW)** — `nextStatus`'s `index === -1` guard is never taken; `nextStatus('hired' as Status)` is untested, so changing the guard to `index === STATUS_ORDER.length - 1` breaks out-of-contract handling silently. *test-strategist* · `src/domain/applications.nextStatus.test.ts:40-50`
- **RVW-159 (LOW)** — The "two visual grammars" test pins JS `mouseenter` state (a correct CSS `:hover` implementation would fail it) and carries no `TST-` id. *test-strategist* · `src/components/AdvanceStatus.test.tsx:296-325`
- **RVW-160 (LOW)** — `expect(document.activeElement).toBe(control)` after `control.focus()` cannot fail for any rendered button; the load-bearing assertion is the inline outline. *test-strategist* · `src/components/AdvanceStatus.test.tsx:178-181, 232-235`
- **RVW-161 (LOW)** — Uncovered: the `window === undefined` / `store === null` / non-object-throw guards, and the `0x7f–0x9f` half of the id control-character rule (only `\u0007` is tested). The second is contract-relevant; the SSR guards can stay uncovered if the report says so. *test-strategist* · `src/storage.ts:70,155,171,183,206`, `src/domain/applications.ts:113`
- **RVW-162 (LOW)** — `setup.ts` deletes keys but never restores the `localStorage` property descriptor, so a future throwing-store fixture that throws before its `finally` leaks into the next file. *test-strategist* · `src/test/setup.ts:6-19`
- **RVW-163 (LOW)** — AC2/AC3 rest on proxies narrower than their wording (asset paths checked only by manual smoke; the origin scan reads `dist/index.html`, never the 232 kB bundle), and the sprint-2 campaign did not re-run them after `vite.config.ts` changed. *requirements-analyst* · `reqs.md` REQ-003 AC2/AC3
- **RVW-164 (LOW)** — AC7's "counts account for exactly what is rendered" is unasserted at the 500-entry boundary. *requirements-analyst* · `storage.load.test.ts` TST-026
- **RVW-165 (LOW)** — Presentation artefacts (`standup-deck.html`, `.pdf`) entered the sprint diff with no TASK and no REQ, and a 290 kB binary is now in the sprint directory. *requirements-analyst* · commit `d7fd93b`
- **RVW-166 (LOW)** — TASK-010 and TASK-011 remain `open` although DEC-010 and DES-007/DES-008 satisfied them; a future PLAN can re-execute settled work. *requirements-analyst* · `.gse/backlog.yaml`
- **RVW-167 (LOW)** — `reqs.md`'s carried-over preamble still says "`status: seeded`… nothing here has been worked on yet" above seven REQ-004 ACs and ten REQ-005 ACs. *requirements-analyst* · `reqs.md:18-21, 28-34`
- **RVW-168 (LOW)** — DES-006/DES-008 were not reconciled with the PREVIEW amendments (visible label, banner placement, row focus) and DES-009's `img-src` widening comment is absent from `vite.config.ts`. *architect* · `design.md:56,86`, `vite.config.ts`
- **RVW-169 (LOW)** — An unreadable payload is indistinguishable from an empty store, and the next save overwrites the original blob: a payload a sibling project could only spoil becomes one the app itself deletes. *security-auditor* · `src/storage.ts:152-166`
- **RVW-170 (LOW)** — Bidi `Cf` characters (`U+202A–202E`, `U+2066–2069`) pass validation on both the form and the read path, so a rendered company can differ from its accessible name: the user can be made to advance a row other than the one announced. This is the residual DESIGN forwarded to REVIEW as RVW-115 — **carried item now closed as a finding**. *security-auditor* · `src/domain/applications.ts:113-131`
- **RVW-144 (LOW, downgraded from MEDIUM by the devil's advocate)** — The perf test divides two jsdom wall-clocks over 3 runs; it is flake-prone, but the file itself documents that the ratio is relative and only the timeout changed, and no pipeline consumes it. The docstring's refusal to treat jsdom as REQ-101 evidence is correct and should stay. *test-strategist* · `src/components/App.perf.test.tsx:94-107`
- **RVW-145 (LOW, downgraded from MEDIUM by the devil's advocate)** — REQ-004 AC6 says keyboard activation is "integration"-verified and TST-031's docblock already declines to fire key events: the defect is **documentation drift in the strategy**, not an application bug, because a native `<button>` activates on Enter/Space by platform behaviour. *test-strategist, requirements-analyst* · `test-strategy.md` TST-031, `reqs.md` REQ-004 AC6`
- *(RVW-171, the unguarded `workflow_dispatch`, was upgraded to MEDIUM by the devil's advocate and is filed as **RVW-179** below — its comment asserts a capability this sprint disproved.)*
- **RVW-172 (LOW)** — All five actions are pinned to majors the producer verified to be stale (checkout v4 vs v7, deploy-pages v4 vs v5), with no dependabot path; the one job holding deployment credentials runs known-stale majors. *security-auditor* · `.github/workflows/pages.yml:46-49`
- **RVW-173 (LOW)** — The accessible name omits the role, so two applications at the same company and status expose identical button names. *ux-advocate* · `src/components/ApplicationList.tsx:101`
- **RVW-174 (LOW)** — An advance may be announced twice to AT (the focused button's name changes *and* the polite region speaks), and the terminal step is voiced a third time by row focus. P15 Moderate — not observable in jsdom. *ux-advocate* · `src/components/ApplicationList.tsx:99-121`
- **RVW-175 (LOW)** — The primary action is ~26 px tall, below the 44×44 touch guideline (meets WCAG 2.2's 24×24); compatibility is declared desktop-only. *ux-advocate* · `src/components/ApplicationList.tsx:162`
- **RVW-176 (LOW)** — `applyReset()` performs `removeItem` + `history.replaceState` inside a `useState` initializer, i.e. during render; under `StrictMode` the initializer runs twice and React may invoke it for a discarded render. *code-reviewer* · `src/App.tsx:70-74`
- **RVW-177 (LOW)** — The `advanceButtonStyle` comment says "a bordered button in `theme.text`" but the border is `theme.controlBorder`; the same imprecision is repeated in the test docblock. In this codebase a comment is the specification. *code-reviewer* · `src/components/ApplicationList.tsx:155-159`

---

## AI Integrity Findings (`DA execution: isolated`)

### RVW-178 (MEDIUM) [AI-INTEGRITY] — REQ-003 traces a test that has never existed, leaving the Pages asset-path criterion unasserted

- **Location:** `reqs.md:92` (`tested_by (TST-013, TST-015)`), `src/policy.test.ts:99-111`
- **Finding:** `TST-015` is not executable and never has been — sprint 1's own `review.md:189` recorded it ("evidenced by `npm run build`, not encoded") and `compound.md` costed the fix at ~0.2 pt. Sprint 2 re-inherited the edge without acting. So REQ-003 AC2 — "`dist/index.html` references its assets under `/miniproject/` and contains no root-absolute `/assets/…`" — **the single precondition for the artefact TASK-007 publishes**, is asserted by nothing: a build with `base: '/'` emits `/assets/…`, which passes TST-013's sole dist assertion (`not.toMatch(/https?:\/\//)`) and passes TST-037 (CSP present and first). 108/108 green, 96.8% lines, and a broken Pages subpath would be invisible.
- **Why the six reviewers missed it:** they audited the trace edges for *missing* entries (TST-037/038) and never checked whether an *existing* entry pointed at a real test. This is the failure class the project's own learning preamble names "the most expensive defect class".
- **Verified by orchestrator:** `grep` for TST-015 across the branch's `src/` returns nothing; sprint-1 review confirms it was never encoded.
- **Suggestion:** encode the three build assertions as a test (0.2 pt, already costed), or reclassify TST-015 as a campaign step and remove it from `tested_by`. Do not leave a trace edge pointing at a procedure.
- **Task:** TASK-007 · **Status:** fixed · `fixed_by_commit: 4bd54fa`

### RVW-179 (MEDIUM) [AI-INTEGRITY] — The workflow comment advertises a verification path the sprint disproved, and the trigger it defends is unguarded

- **Location:** `.github/workflows/pages.yml:19-26, 74-80`
- **Finding:** the comment says `workflow_dispatch` is "needed to prove the pipeline on a feature branch before the merge into main lands". TCP-002's process note establishes the opposite (workflow files are registered from the default branch; `gh workflow run … --ref <branch>` → 404), and commit `f652565` — the pass that corrected the adjacent pin rationale — checked the file and left this claim standing. A claim falsified in the same sprint was retained as if verified (P15). Worse, if it *were* dispatchable it would be unsafe rather than merely useless: the `github-pages` environment has no branch restriction, so a branch dispatch would publish a feature branch to the production URL.
- **Suggestion:** delete the claim; replace it with "dispatch exists for redeploying main and is unavailable until this file is on the default branch"; add `if: github.ref == 'refs/heads/main'` to the deploy job.
- **Task:** TASK-007 · **Status:** open

### RVW-180 (MEDIUM) [AI-INTEGRITY] — On the first save failure, the polite region announces the write as successful

- **Location:** `src/App.tsx:101-105, 122-125`
- **Finding:** RVW-141 covers a *repeat* failure never re-announcing and RVW-157 covers a sighted user with the row below the fold. Neither covers the first failure: `commit()` records the failure and then the polite status region announces "Added Umbrella — Recruiter. Pending 1." — an assertive "this change will be lost" and a polite "it happened", emitted from the same event, queued in unspecified order for an AT user. AC9's letter ("never silent") is met; its intent is actively contradicted by the sibling region.
- **Suggestion:** when a save fails, replace the success sentence with one message ("Added Umbrella, but it could not be saved"), and add a TST-035 case asserting the status region's text.
- **Task:** TASK-005 · **Status:** open

### RVW-181 (MEDIUM) [AI-INTEGRITY] — Scope Reconciliation reported "aligned" on a drift it was built to catch

- **Location:** `.gse/plan.yaml` `coherence.scope_changes`, `.gse/status.yaml` (`activity_start_sha` cleared at TASK-007 closure), `docs/sprints/sprint-02/standup-deck.{html,pdf}`
- **Finding:** two presentation artefacts (commit `d7fd93b`, 380 lines + a 290 kB binary) entered the reviewed diff with no TASK, no REQ, no DEC and no `Traces:` trailer beyond `INT-001, PLN-002`, during a sprint already at 3/3. The closure recorded "scope reconciled" and the coherence ledger holds exactly one entry (TASK-012, `trigger: user`) — so the mechanism built to detect exactly this reported clean. RVW-165 (LOW) files the artefact; this finding is about the **mechanism**.
- **Suggestion:** record a retrospective `scope_changes` entry with trigger and disposition, and move decks to `docs/presentations/` under their own artefact id so they stop polluting sprint archives.
- **Task:** (process) · **Status:** open

### RVW-182 (MEDIUM) [AI-INTEGRITY] — Anti-framing is missing from eight Gate-tier decisions

- **Location:** `.gse/decisions.md` DEC-004 … DEC-011
- **Finding:** every Gate-tier choice between DEC-004 and DEC-011 records "Options considered: (1)(2)(3) / Chosen: Option X" with **no excluded alternative and no exclusion reason**. Only DEC-003 and DEC-012 carry one — the two written after the rule took effect. DEC-010 is the damaging case: it chose a narrow CSP over "an explicit no-CSP DEC", which was sprint 1's actual position, and that option appears only inside the menu, dismissed in a clause of the rationale that no future reader can audit when the policy is relaxed.
- **Suggestion:** add `Excluded alternative:` to DEC-010 and DEC-011 now (the reasoning exists and is recoverable), and treat the missing field as a Gate-tier artefact defect at `/gse:audit`.
- **Task:** (process) · **Status:** open

### RVW-183 (MEDIUM) [AI-INTEGRITY] — A 700-entry store is truncated on load and then overwritten on the next add

- **Location:** `src/storage.ts:127-143, 180-190`, `src/App.tsx:83-88`
- **Finding:** distinct from RVW-140 (entry 501 lost on reload) and RVW-153 (schema versioning). Today a store holding 700 valid entries loads as 500; the next add writes that 500-item array back whole, so entries 501–700 — valid, never shown, never deleted by the user — are erased permanently. It also constrains the fix: `load()` keeps the **first** 500, so a write-side cap written as `slice(-500)` would keep the newest and silently diverge from the read contract, producing an even harder-to-attribute loss.
- **Suggestion:** after deciding the cap semantics, make `save()` persist `retainValidEntries(list)` (or its head-500 slice) and return the retained array so state, storage and `load()` agree by construction; add a test for 700 stored → add → reload.
- **Task:** TASK-005 · **Status:** open

### RVW-184 (MEDIUM) [AI-INTEGRITY] — "PROVEN" absorbs two things no test establishes

- **Location:** `src/policy.test.ts:99-111, 182-190`
- **Finding:** (i) TST-013 is named "the built app has no third-party origin" but reads `dist/index.html` only — the 232.91 kB bundle and CSS are never scanned, so a vendored `https://` literal in a dependency would pass while REQ-003 AC3 ("no request at runtime to an origin other than the one serving the static files") is violated. (ii) Both dist-based specs compute `hasBuild = existsSync(DIST_INDEX)` at **module load**, so any `dist/` left by an earlier build satisfies them: `npx vitest run src/policy.test.ts` proves the CSP of whatever artefact is on disk, not of HEAD. The campaign avoided this by rebuilding first, but nothing in the suite enforces that order.
- **Suggestion:** fail unless `dist/` is newer than the newest `src/` file (or carries a commit marker); extend the origin scan to every emitted file.
- **Task:** TASK-007 · **Status:** open

### RVW-185 (LOW) [AI-INTEGRITY] — The action-pin rationale is inverted, and the workflow builds on a different Node major than the campaign verified

- **Location:** `.github/workflows/pages.yml:12-18, 46-56`
- **Finding:** the comment presents major-tag pinning as "keeps automatic patch/minor updates while never floating across a breaking major" — on the two jobs holding `pages: write` and `id-token: write`. A re-pointable major tag *is* the supply-chain exposure; patch/minor automation is the risk, not the reward. Also: the campaign verified on Node 20.19.4 while the workflow builds on Node 22, so "the same dependency tree as every local run" is true of the lockfile, not of the runtime that built the published artefact.
- **Suggestion:** pin by SHA, add Dependabot, reword the comment; align the workflow's Node major with the verified one or record why 22 is preferred.
- **Task:** TASK-007 · **Status:** open

### The assumption the whole review shared

That "108/108 green, 96.8% lines" is evidence about *this commit*. Three separate mechanisms break that link — RVW-178 (a phantom trace edge for the build criterion), RVW-184 (stale `dist/` satisfies both built-output specs), and RVW-143 (no pipeline builds before testing). The campaign's PROVEN/OWED split is honest; what converts a partially-evidenced task into a passing one is the `test_evidence: {status: pass, pass_rate: 100}` record (RVW-146) and six reviewers sharing the same framing.

## Verified clean (so silence is not mistaken for "not examined")

- **Prototype pollution:** own-property reads only, fresh objects built field by field, no spread-into-defaults; an own `__proto__` in the payload is inert (TST-022, TST-038).
- **Duplicate ids / type confusion:** `typeof === 'string'` gates every field; `seenIds` keeps the first deterministically; `advanceApplication` advances only `findIndex`'s first match.
- **Parse failure / non-array / throwing store getter:** all degrade to `[]` without throwing; the store getter sits inside the `try`.
- **Cap ordering:** validate → dedupe → cap on retained entries, scan bounded at 1000; the RVW-110 defect is genuinely fixed and pinned in both orderings (the remaining consequence is RVW-140).
- **XSS:** no raw-HTML sink or dynamic eval under `src/` (grep-verified), `react/no-danger: error` configured, stored values only reach text children and attribute values.
- **Destructive path mechanics:** `removeItem(KEY)` only, never `clear()`; sibling key verified untouched.
- **Secrets / untrusted input in the workflow:** no `secrets.*`, no `${{ }}` in `run:` blocks, no `pull_request_target`.
- **Domain ownership:** `nextStatus` derives from `STATUS_ORDER` rather than a second table; no component imports `src/storage.ts`.
- **DES-008 as decided:** banner owned by `App`, both strings fixed per reason with no interpolation, cleared by the next successful save, not a timer.
- **Preview copy fidelity:** visible label is a contiguous substring of the accessible name; empty-state copy is neutral; both banner strings match the pinned text.
- **UX handled well:** Offer renders no control (absence, not disabled) and stays readable; focus after Interview → Offer lands on the row; label-in-name holds by construction.

## Not verified — reviewer step budgets

- **test-strategist:** could not execute the suite (no `node_modules` in the main checkout) — all verdicts are static reads; did not fully enumerate TST ids (the orchestrator has since closed this: every declared TST-019..039 is implemented, and the only test without a TST id is RVW-159).
- **requirements-analyst:** did not reproduce 108/108 or confirm TST-037 executed rather than skipped on the branch (the orchestrator's canonical run and the verbose reporter did confirm it); did not inspect `ApplicationList.test.tsx` / `App.perf.test.tsx` diffs.
- **code-reviewer:** did not read `AdvanceStatus.test.tsx:1-99` or `ApplicationList.test.tsx:200-330` in full; no test run.
