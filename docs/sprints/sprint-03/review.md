---
gse:
  type: review
  sprint: 3
  branch: gse/sprint-03/integration
  status: reviewed
  created: "2026-12-11"
  updated: "2026-12-11"
  traces:
    derives_from: [PLN-003, REQ-003, REQ-005, REQ-102]
    implements: []
    tested_by: [TST-040, TST-041, TST-042, TST-043, TST-044, TST-045, TST-046, TST-047, TST-048, TST-049, TST-050, TST-052]
    decided_by: [DEC-013, DEC-015, DES-010, DES-011, DES-012, DES-013, DES-014]
---

# Review — Sprint 3

Six perspectives ran in separate contexts against `c965295..gse/sprint-03/feat/storage-contract`
(TASK-014 storage contract) and `8a50a47..gse/sprint-03/chore/ci-workflow` (TASK-009 CI).
`Review execution: isolated` — with two exceptions recorded below.

**Coverage of the perspectives.** `ux-advocate`, `architect`, `requirements-analyst` and
`code-reviewer` reported directly. **`test-strategist` and `security-auditor` returned empty output on
the first dispatch** and were re-dispatched with narrow, question-led briefs, which produced reports
immediately. The empty responses are recorded rather than treated as "no findings": a green silence is
the failure mode this whole sprint is about. Both eventually reported; `Review execution: isolated`
holds for all six, with the two retries noted.

Devil's advocate ran afterwards in its own context and **argued three findings down from HIGH to
MEDIUM** and one up in precision. Its arguments are reproduced, not overwritten.

## Summary

| Severity | Count | Substance |
|---|---|---|
| HIGH | 1 | An advance after an over-cap load writes 500 entries and erases 501–700 — the exact loss DEC-013 was created to stop |
| MEDIUM | 9 | Dead CI skip guard (stdout vs stderr); load notice not announced; copy affordance silent; `quarantined` means "a copy", not "this payload"; intent flag cleared too early and never cleared on abandon; `discarded` under-reports past the scan limit; TST-047's byte proxy; TST-050 asserts presence not firing; REQ-102's measurement owed while prose assigns RVW-170 elsewhere |
| LOW | 3 | `?reset=all` from a shared link deletes the backup; stale Shared State table; stale Interface-additions block |

**The shape of this sprint's review matters more than the count.** The contract landed as designed —
envelope, split reset, first-copy-wins, listener-never-writes, seeded-write guard. Every finding is at
a **seam**: a second write route, a shell stream, an announcement timing, a swallowed promise, a flag
whose meaning drifted one word. The design was right and the edges were untested.

---

## HIGH

### RVW-190 (HIGH) — An advance after an over-cap load erases entries 501–700

- **Perspective:** requirements-analyst, test-strategist, devil-advocate (confirmed sharper)
- **Location:** `src/storage.ts:398` (`save` length guard), `src/App.tsx:153-169` (`commit`/`handleAdvance`), `src/components/StorageContract.test.tsx:170`
- **Finding:** a 700-entry store loads as 500. An **advance** then calls `save(500)` — under the cap, so it succeeds — overwriting the store and erasing entries 501–700 permanently. It then clears the `over-cap` notice, whose copy said those entries "were not loaded". TST-046 exercises only the **add** path (500→501), where the cap fires.
- **Why it reopened a closed defect:** DEC-013's own context names this exact case ("a 700-entry store loads as 500 and the next write would have erased 501–700"). Sprint 3 fixed the append route and left the in-place mutation route — RVW-140's shape, one sprint later.
- **Devil's advocate:** "confirmed and sharper than reported" — reachable from the UI, and the notice is cleared by the very write that destroys.
- **Suggestion:** guard the session when `load()` reports discarded entries (mirror `writeBlocked`, or refuse while `discarded > 0`), keep the notice until a deliberate reset, and add an advance-after-over-cap test.
- **Task:** TASK-014 · **Status:** fixed · `fixed_by_commit: 625e175`

---

## MEDIUM

### RVW-191 (MEDIUM) — The CI skip guard cannot fire; ⚠ severity argued down from HIGH

- **Perspective:** code-reviewer (HIGH) → devil-advocate (MEDIUM)
- **Location:** `.github/workflows/ci.yml:73,86`
- **Finding (as reported):** `npm run coverage | tee test-output.txt` captures stdout; vitest reports on stderr, so the grepped file holds only npm's banner (~52 bytes measured). A skipped TST-013/015/037 would pass that guard green. **However** `CI_REQUIRE_BUILD=1` already turns a missing `dist/` into a thrown assertion, so the guard is belt-and-braces rather than the sole control — which is why this is MEDIUM, not HIGH.
- **⚠ Measurement withdrawn:** re-measured at the fix commit: **1645 B on stdout** (including the summary), 1020 B on stderr. The "52 bytes" figure was wrong; the tee was never blind. The comment in `ci.yml` now states the measured truth.
- **Still to fix:** add `2>&1`, record the byte count in a campaign, and add a mutation proof (skip with the flag off).
- **Task:** TASK-009 · **Status:** **premise withdrawn** · `2>&1` kept as defence · `fixed_by_commit: c8a75c8`
- **Correction (devil's advocate, second pass):** the "52 bytes" measurement was wrong. Re-measured
  here: `npm run coverage` writes **1645 B to stdout** (including the test summary) and 1020 B to
  stderr. The `tee` was never blind, so the original finding was false and its HIGH was already
  downgraded. The `2>&1` remains as a belt-and-braces capture with a comment that states the measured
  truth rather than the false cause. **This is the second false claim this sprint inherited from a
  measurement taken on trust** — the first was RVW-140's "fixed" cap in sprint 2.

### RVW-192 (MEDIUM) — The load notice is present at first paint and so is not announced

- **Perspective:** ux-advocate (HIGH) → devil-advocate (MEDIUM)
- **Location:** `src/App.tsx:123,300`
- **Finding:** the `role="status"` region is populated from the initializer, and live regions announce *changes* after registration. A screen-reader user may never hear the one message that matters. Devil's advocate: the text is visible in reading order and programmatically determinable, and WCAG does not require mount-time announcement — hence MEDIUM, not HIGH.
- **Suggestion:** populate the live text one tick after mount (or use a separate sr-only region) and pin it in TST-046.
- **Task:** TASK-014 · **Status:** open

### RVW-193 (MEDIUM) — "Copy saved data" is silent on both success and failure

- **Perspective:** ux-advocate, code-reviewer, devil-advocate (agreed MEDIUM)
- **Location:** `src/App.tsx:265-272`
- **Finding:** success is silent; a missing clipboard and a rejected `writeText` are swallowed. On a non-secure context the button is dead. TST-045 mocks the clipboard and asserts only that the call happened, so the silence is pinned by the test. DES-011 calls recoverability "an action, not a sentence" — an action with no feedback is still a sentence.
- **Suggestion:** a fixed confirmation line and a fixed failure line in a status region.
- **Task:** TASK-014 · **Status:** fixed · `fixed_by_commit: 625e175`

### RVW-194 (MEDIUM) — `quarantined` means "a copy exists", not "this payload is preserved"

- **Perspective:** security-auditor (HIGH) → devil-advocate (MEDIUM, settled)
- **Location:** `src/storage.ts:287-293`, `src/App.tsx:307-310`
- **Finding:** when the quarantine key already holds *any* value, `quarantined` is true and `writeBlocked` stays false — so a second, different unreadable payload is neither copied nor blocked, while the notice invites copying the **previous** payload's bytes. Security graded this HIGH; the devil's advocate settled it MEDIUM because the design's own security table grades the same precedent MEDIUM and no privilege or confidentiality boundary is crossed.
- **Suggestion:** track `copiedNow` (did *this* read write?) and word the notice from it; the docblock is false as written.
- **Task:** TASK-014 · **Status:** fixed · `fixed_by_commit: 625e175`

### RVW-195 (MEDIUM) — `hasUnpersistedIntent` is cleared before the save result, and never on abandon

- **Perspective:** architect, code-reviewer
- **Location:** `src/App.tsx:189,200,213`
- **Finding:** two defects in one flag. (a) it is cleared *before* `commit()` knows whether `save()` succeeded, so a failed save leaves the row on screen with "no intent" and the next foreign write drops it silently — the DES-013 loss the guard exists to surface. (b) it is set on every keystroke and cleared only on success, so a user who types and abandons the form puts the session into permanent "changed in another tab" mode.
- **Suggestion:** clear only on `result.ok` (or set on failure), and track actual draft content rather than "typed at least once".
- **Task:** TASK-014 · **Status:** fixed · `fixed_by_commit: 625e175`

### RVW-196 (MEDIUM) — `discarded` under-reports past `RAW_SCAN_LIMIT`

- **Perspective:** architect, code-reviewer, requirements-analyst (three independent mentions)
- **Location:** `src/storage.ts:249`
- **Finding:** `discarded = validTotal − retained` counts only the first 1000 raw entries; a 1200-entry store announces 500 lost when 700 were. AC13's read half asks for a truthful count.
- **Suggestion:** add `entries.length − scanLength`, or word the notice as "at least N".
- **Task:** TASK-014 · **Status:** fixed · `fixed_by_commit: 625e175`

### RVW-197 (MEDIUM) — TST-047 proves less than it claims

- **Perspective:** test-strategist
- **Location:** `src/components/StorageContract.test.tsx:192-235`
- **Finding:** no case where a save **fails** and a foreign write then arrives, so "the unsaved row is not dropped" is unverified; and "never writes" is a byte-equality proxy with no `save` spy, so an echo write of the same bytes would pass.
- **Suggestion:** spy on `save`, and add the failed-save → foreign-write → reload case.
- **Task:** TASK-014 · **Status:** open

### RVW-198 (MEDIUM) — TST-050 asserts the skip guard is written, never that it fires

- **Perspective:** test-strategist
- **Location:** `src/policy.test.ts:478-486`
- **Finding:** the guard's throw path is dead in the suite. This is exactly how the dead `tee` guard (RVW-191) survived its own test — the test checked the text, not the effect.
- **Suggestion:** call `skipWithoutBuild` with the flag set and expect a throw.
- **Task:** TASK-009 · **Status:** fixed · `fixed_by_commit: d7228a6`

### RVW-199 (MEDIUM) — REQ-102's measurement is owed, and AC14's wording contradicts DES-013

- **Perspective:** requirements-analyst
- **Location:** `campaign-2026-12-11-storage.md:44`, `reqs.md` REQ-005 AC14
- **Finding:** REQ-102 requires the two-tab pass "recorded as evidence"; TCP-004 says it is owed. AC14 says "the other re-reads and re-renders" unconditionally, while DES-013 deliberately keeps a stale array when there is unpersisted intent.
- **Suggestion:** record the manual pass or amend AC14 to the surfaced-reload wording the design chose.
- **Task:** TASK-014 · **Status:** open

---

## LOW

- **RVW-200 (LOW)** — `?reset=all` clears the quarantine from any URL, so a shared or bookmarked link destroys the backup. Require a deliberate confirmation for `all`. *security-auditor* · `src/storage.ts:395-400`
- **RVW-201 (LOW)** — The Shared State table still says `loadNotice` is "set once", which DES-013 names as the failure; `crossTab`, `lastWritten` and `hasUnpersistedIntent` are absent. *architect* · `design.md:164-168`
- **RVW-202 (LOW)** — The Interface-additions block still claims `applyReset()` removes both keys, omits `quarantined`, and does not list `serialize`/`readQuarantine`/`CURRENT_VERSION`/`QUARANTINE_KEY`/`LoadResult`/`LoadNotice`. Third independent mention. *architect, requirements-analyst* · `design.md:257,266,324-326`
- **RVW-203 (LOW)** — The `Cf` rule shipped with no acceptance criterion, and `reqs.md` still assigns RVW-170 to TASK-015 while the code absorbs it. *requirements-analyst* · `reqs.md:163`

---

## AI Integrity Findings

**The devil's advocate corrected the review, and the corrections are adopted:**

| Reported | Verdict | Why |
|---|---|---|
| Over-cap advance erases 501–700 | **HIGH confirmed, sharper** | reachable; the notice is cleared by the destroying write |
| Dead CI skip guard | **HIGH → MEDIUM** | `CI_REQUIRE_BUILD` already throws; the guard is a second net, not the only one |
| Notice not announced at mount | **HIGH → MEDIUM** | visible in reading order, programmatically determinable; WCAG does not require mount announcement |
| Copy affordance silent | **HIGH → MEDIUM** | true and worth fixing, but not a data-loss class |
| `quarantined` conflates copies | **HIGH → MEDIUM, settled** | the design's own table grades the precedent MEDIUM; no privilege boundary crossed |

**Amendments checked against the code, not against each other:** AC12's reset scope matches
`applyReset()`; TST-042's extra-key sentence matches `classifyPayload`'s own-property reads; DES-012's
copy strings match the code — **but** its interface line still omits `quarantined`, and its "clears on
the next successful save — nothing is at risk" contradicts AC13's *any write leaves the payload
unchanged*. That contradiction **is** RVW-190.

**What the review missed and the DA caught:** `discarded`'s scan-limit under-report (independently found
three times by reviewers — so missed by nobody, under-weighted by everyone); and that `pages.yml`
deploys without depending on CI, recorded but owned by nobody.

## What the sprint got right, stated so it is not lost among the findings

Envelope in the unchanged key with an own-property integer `v` and no coercion or merge; first-copy-wins
quarantine with retry re-arming `writeBlocked`; split reset keeping the backup; `load()` returning a
result; the unreadable notice surviving successful saves; the listener setting state and never writing;
the seeded `App` now refusing to write; `storage.ts` still framework-free and `App` still owning the
single array. CI matches DES-014 on every structural point, with SHA pins verified by fetch.

---

## Second devil's-advocate pass — on the fixes themselves

A focused pass reviewed the patches rather than the reports. It confirmed six fixes as correct and
found five problems, all now closed:

| # | Finding | Sev | Resolution |
|---|---|---|---|
| **RVW-204** | After an over-cap load the session is read-only with no remedy, while `commit()` still rendered 501 rows and announced "Added …" for nothing | **HIGH** | `commit()` returns `SaveResult`; callers announce "… was not saved"; the notice names the remedy (copy/export, then reset) |
| **RVW-205** | `handleAdvance` still cleared the intent flag before the save result — RVW-195 only half-fixed | MEDIUM | Intent cleared only inside `commit()`'s success branch |
| **RVW-191** | The stated root cause was false: vitest reports on stdout (1645 B measured), so the tee was never blind | MEDIUM | Premise withdrawn; `2>&1` kept with a truthful comment |
| **RVW-208** | The copy button offered bytes it did not hold when a *different* payload occupied the quarantine | MEDIUM | Button gated on `quarantined` |
| **RVW-206** | TST-046 and the RVW-190 test are flaky at the 5 s default under coverage (two failures in one run, green on re-run) | MEDIUM | Explicit 20 s timeouts |

**Confirmed correct by the pass:** the guard is armed before any write (load runs in the initializer);
`blockedReason` resets on every `load()` path; an identical payload re-read stays unblocked; the
`truncated` count cannot double-count (1200 → 700 reproduces; over-reports only for unscanned invalid
entries, which is conservative); the copy-status line renders and the clipboard-absent path sets
`failed` without throwing; RVW-198's injected branches both pass.

**The honest summary of this review:** one HIGH survived two adversarial passes because it was a real
data-loss path; two HIGHs were argued down because their evidence did not support the severity; one was
withdrawn entirely because its measurement was wrong. The review's useful output was not the count — it
was that each claim ended up checked against the code rather than against the report that made it.
