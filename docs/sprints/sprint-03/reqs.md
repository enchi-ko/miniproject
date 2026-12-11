---
gse:
  type: requirement
  sprint: 3
  branch: gse/sprint-03/integration
  elicitation_summary: "Sprint 3 elicits no new feature: the scope is the storage contract TASK-014 must satisfy. Elicitation was therefore a confirmation of three behaviours the findings already named, not an open conversation: a stored payload is versioned; an unreadable payload is announced rather than discarded; a store larger than the cap is never silently truncated and then overwritten. OQ-006 (deadlines channel) was resolved at this activity as DEC-014: Notification API while the app is open, with the in-app indicator as fallback."
  traces:
    derives_from: [PLN-002]
    decided_by: [DEC-003, DEC-004, DEC-005, DEC-006, DEC-008, DEC-010, DEC-011, DEC-012]
  status: approved
  carried_from: 2
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Requirements — Sprint 3

> **Carried over from sprint 2** by `/gse:compound` Step 4.5 — Sprint Consolidation. This file holds
> the COMPLETE current state of the project's requirements (every REQ, active and retired), not only
> sprint 3's additions. Five of the six requirements below are **delivered and approved** (sprints 1
> and 2, `v0.1.0` / `v0.2.0`); `REQ-101` is approved but **unverified**. Sprint 3 has not worked on
> this file yet: `status: seeded`. The first activity that edits it (expected: `/gse:reqs`) sets
> `status: draft` and keeps `carried_from: 2`.
>
> ID convention: REQ-001..REQ-099 for functional requirements, REQ-101..REQ-199 for non-functional
> requirements. The `type` field per REQ remains authoritative. IDs are project-unique and never
> reused: the next id is the highest REQ number found in any reqs.md (`docs/sprints/` and
> `docs/archive/`, retired REQs included) + 1, within its range.
>
> **Trace-edge corrections applied during this carry-over** (recorded rather than silent — the
> sprint-2 file remains the historical record; see `docs/sprints/sprint-02/alignment.md`):
> `RVW-149` found trace edges stale in both directions and `RVW-148` found that the CSP shipped with
> no acceptance criterion. Three `tested_by` edges were added where a test demonstrably exists
> (`REQ-002` + `TST-029`, `REQ-003` + `TST-037`/`TST-038`, `REQ-005` + `TST-038`/`TST-039`) and
> `REQ-002` AC1's note was discharged. **No acceptance criterion, Status, Priority or Since was
> changed**, and no `**Changed:**` was rewritten: adding a shared CSP criterion (`RVW-148`) is a REQS
> act, not a carry-over, and is left to sprint 3.
>
> **Sprint 3 scope note (written at REQS, replacing the carried forward-looking one):** this sprint
> adds **no new requirement of its own** — `REQ-006` (deadlines) belongs to the sprint that contains
> `TASK-012`, which is **sprint 4**. `OQ-006` was resolved at this activity as `DEC-014` (Notification
> API while the app is open, in-app indicator as fallback), so the question is closed and `TASK-012` is
> now sized at 3 points against a known channel.
>
> The sprint's requirement delta is: `REQ-003` AC4 (the CSP criterion it shipped without, `RVW-148`)
> and AC5 (the CI contract `TASK-009` implements); `REQ-005` AC11–AC14, `TASK-014`'s acceptance
> surface; `REQ-102`, the data-integrity NFR those criteria serve; and the trace-edge repairs
> (`RVW-149`). `REQ-101`'s browser measurement remains owned by `TASK-008` in the pool.
>
> The paragraph above about "no **Changed:** was rewritten" is superseded: three were rewritten at
> this activity (`REQ-002`, `REQ-003`, `REQ-005`), each naming what changed.

## Functional Requirements

### REQ-001 — Record a job application

- **Feature:** application-intake
- **Status:** approved
- **Since:** sprint 1
- **Changed:** sprint 2 — AC5 now names the unit (80 UTF-16 code units, measured after trimming), closing RVW-036 · sprint 1 — DESIGN (OQ-005 → DES-004) added AC7 at FIX (RVW-096)
- **Type:** functional
- **Actor:** job seeker
- **Capability:** record an application by giving a company and a role; every new application starts at status Pending
- **Rationale:** her applications are scattered across emails and notes, so there is no single place to record a new one
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given the form fields company "Acme" and role "Trainer", when she submits, then an application appears in the list with company Acme, role Trainer and status Pending.
  2. Given company "" and role "Trainer", when she submits, then no application is added and the list is unchanged.
  3. Given company "Acme" and role "", when she submits, then no application is added and the list is unchanged.
  4. Given company "   " (whitespace only) and role "Trainer", when she submits, then the submission is refused — both fields are trimmed before the emptiness check, so whitespace alone counts as empty.
  5. Given a company or role longer than 80 **UTF-16 code units, measured after trimming**, when she submits, then the submission is refused (no application is added).
  6. Given an accepted submission, then the status shown for it is Pending and not any later status.
  7. Given any refusal, then a message identifying the offending field is displayed directly under that field, and both typed values remain in the form (DES-004, from OQ-005).
- **Traces:** implemented_by (TASK-002) | tested_by (TST-001, TST-002, TST-003, TST-004, TST-005, TST-008, TST-010, TST-016, TST-017, TST-018) | supersedes (—) | superseded_by (—)

### REQ-002 — See every application with per-status counts and a total

- **Feature:** application-list
- **Status:** approved
- **Since:** sprint 1
- **Changed:** sprint 3 — AC1's verification note discharged by TST-029 (was: "not yet asserted anywhere", RVW-149)
- **Type:** functional
- **Actor:** job seeker
- **Capability:** see all recorded applications, each with its company, role and current status, plus a count per status and a grand total — counts are shown for all four statuses defined by DEC-005 (Pending, Applied, Interview, Offer), including chips whose count is zero, plus a Total chip
- **Rationale:** she forgets which applications she has and how many are still pending
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given a list of 3 applications of which 2 are Pending and 1 is Applied, when the list and counts are rendered, then they read Pending 2, Applied 1, Interview 0, Offer 0 and Total 3. *(Verification level: unit in sprint 1, where no UI path existed to any status other than Pending. The end-to-end form is now asserted by `TST-029`, which renders the App with a mixed-status list and recounts the chips after an advance — RVW-149 discharged.)*
  2. Given zero applications, when she looks at the counts, then the chip row reads Pending 0, Applied 0, Interview 0, Offer 0 and Total 0.
  3. Given any set of applications, when the list is displayed, then each row shows its company, its role and its status.
  4. Given the counts, then they are derived from the current list — no count can disagree with the rows shown.
- **Traces:** implemented_by (TASK-003) | tested_by (TST-006, TST-007, TST-009, TST-029) | supersedes (—) | superseded_by (—)

### REQ-003 — The app runs locally and builds for publishing

- **Feature:** delivery
- **Status:** approved
- **Since:** sprint 1
- **Changed:** sprint 3 — AC4 added: the built output must carry DEC-010's directive set **before** the first script (closes RVW-148)
- **Type:** functional
- **Actor:** developer (the project owner)
- **Capability:** run the app locally in development and produce a production build that can be served from a GitHub Pages subpath
- **Rationale:** the card requires a demo, a public link, and a delivered-and-pushed sprint; without a working build there is no app to record anything in
- **Priority:** Must
- **Acceptance Criteria:**
  1. Given a clean checkout on Node 20+ / npm 9+, when `npm install` and `npm run dev` are run, then the page is served locally without a build error.
  2. Given the same checkout, when `npm run build` is run, then it completes successfully and the emitted `dist/index.html` references its assets under the configured base path `/miniproject/` (the GitHub Pages subpath for repo `enchi-ko/miniproject`) — it contains no root-absolute `/assets/...` reference.
  3. Given the built output, then it contains no server runtime requirement: no `express`, `sqlite` or `better-sqlite3` in the dependency tree, and no request at runtime to an origin other than the one serving the static files.
  4. Given a completed `npm run build`, then `dist/index.html` carries a `Content-Security-Policy` meta whose directive set is exactly DEC-010's, placed **before** the first `<script>` — presence alone is not compliance, because a policy after the governed content enforces nothing. *(policy — TST-037)*
  5. Given a push to any branch, when CI runs, then it installs from the lockfile, **builds before testing** (so the built-output assertions execute instead of skipping), runs the suite with its thresholds, and fails on lockfile drift **and** on any third-party origin found in the emitted bundle — not only in `dist/index.html`. *(workflow run — TASK-009. The non-behavioural clauses — SHA pinning, per-job permission scoping, main-only deploy — are normative in **DES-014**, not restated here; TASK-009 enforces both, and TST-050 asserts them against the workflow files. Split confirmed at TASK-009 closure.)*
- **Traces:** implemented_by (TASK-001, TASK-007, TASK-009) | tested_by (TST-013, TST-015, TST-037) | supersedes (—) | superseded_by (—)
- **Closed at sprint-3 REQS (RVW-148):** the CSP shipped in sprint 2 as a security control with no acceptance criterion. AC4 now states it, and `TST-037` is its check. `TST-038` was wrongly traced here — it is a static scan of `storage.ts` for prototype-pollution and module-scope patterns and belongs to REQ-005 where `DEC-008` is implemented; the edge is moved, not deleted.

### REQ-004 — Advance an application's status

- **Feature:** status-lifecycle
- **Status:** approved
- **Since:** sprint 2
- **Changed:** —
- **Type:** functional
- **Actor:** job seeker
- **Capability:** advance an application exactly one step along Pending → Applied → Interview → Offer by activating that row's **advance control** — a button whose accessible name identifies both the application and the target status (e.g. "Advance Acme to Applied"). An Offer row exposes no advance control.
- **Rationale:** she needs to record progress as it happens, without editing the text she already entered
- **Priority:** Must
- **Acceptance Criteria:** *(verification level in italics)*
  1. Given "Acme" at Pending in a 3-application list (2 Pending, 1 Applied), when she activates Acme's advance control, then Acme becomes Applied and the chips read Pending 1, Applied 2, Interview 0, Offer 0, Total 3. *(integration — rendered App)*
  2. Given any single status, `nextStatus` maps exactly and only: pending→applied, applied→interview, interview→offer, offer→**null** (Offer is terminal). *(unit, table-driven)*
  3. Given an application at Pending, when she activates its control three times, then it reaches Offer; thereafter the row renders **no advance control** (absence, not a no-op click). *(integration + unit on `nextStatus('offer') === null`)*
  4. Given any advance, then only the targeted row changes — every other row keeps its company, role, status and position. *(integration)*
  5. Given any advance, then the five chips equal a recount of the rendered rows, so no chip can disagree with the rows (REQ-002 AC4 restated for the advance path). *(integration)*
  6. Given keyboard-only use, then each advance control is reachable by Tab, activatable with Enter or Space, shows a visible focus indicator, and its accessible name contains the company and the target status. *(integration — accessibility was deferred in sprint 1; this is the first interactive list control, so that deferral is not inherited silently)*
  7. Given an advance **out of Interview into Offer**, then focus is not lost to `<body>`: it moves to a defined element (the row, or the list container) so a keyboard user keeps their place at the end of the chain — a direct consequence of DES-006's "absence, not a disabled control" choice. *(integration)*
- **Traces:** implemented_by (TASK-004) | tested_by (TST-019, TST-020, TST-029, TST-030, TST-031, TST-032, TST-036) | supersedes (—) | superseded_by (—)
- **Carried drift (RVW-145, not closed here):** AC6 says keyboard activation is verified at integration level while `TST-031`'s docblock declines to fire key events (a native `<button>` activates by platform behaviour). The defect is in the strategy's wording, not in the app; sprint 3 TESTS should reconcile the two.

### REQ-005 — Applications and their statuses survive a page reload

- **Feature:** persistence
- **Status:** approved
- **Since:** sprint 2
- **Changed:** sprint 3 — AC11–14 added: payload version, unreadable payload is announced not discarded, no silent truncation-then-overwrite, cross-tab behaviour (TASK-014's acceptance surface); AC12's reset scope corrected to the split reset (DES-011/DEC-015) at TASK-014 closure
- **Type:** functional
- **Actor:** job seeker
- **Capability:** close or reload the page and find the same applications with the same statuses, stored in this browser
- **Rationale:** the card's whole premise is that she stops losing track; data that dies on reload defeats it
- **Priority:** Must
- **Acceptance Criteria:** *(verification level in italics)*
  1. Given 2 applications added and 1 advanced, when the page is reloaded, then both are present with their exact statuses. *(integration — jsdom unmount then fresh render over the real `localStorage`, **rendering `App` with no seed prop**; a labelled proxy for a browser reload. The authoritative check is the real-browser reload at the Pages URL — now owned by `TASK-013` and recorded in `TCP-003`, which exercised add → advance → reload against the deployed page.)*
  2. Given a stored payload that is **not valid JSON**, when the page loads, then **no exception escapes `load()`** and the payload is treated as unreadable — the user-visible behaviour of that case is AC12's, not this criterion's (the two were contradictory in the first draft of this file: this AC said "no message" while AC12 required one). *(unit on `load()`)*
  3. Given N valid entries **plus one whose `status` is outside the four allowed values**, when the page loads, then the invalid entry is not rendered, the other N are, and the four counts plus Total account for exactly N rows. *(unit on `load()` + integration)*
  4. Given a payload in which **every** entry is invalid, when the page loads, then the empty state is shown, nothing crashes and **no "could not be read" message is emitted** — a payload full of invalid entries is the partial-invalid class (AC3, AC5–AC7), not the unreadable class (AC12). *(unit)*
  5. Given a payload whose `company` or `role` is empty, whitespace-only, or longer than the bound in REQ-001 AC5, when the page loads, then that entry is dropped rather than rendered. *(unit — same unit as REQ-001 AC5)*
  6. Given a payload containing an **empty `id` or a duplicate `id`**, when the page loads, then the offending entry is dropped and no two rendered rows share an `id`. *(unit — rows are keyed by `id`, and REQ-004 selects its target by identifier)*
  7. Given a payload holding **more than 500 entries**, when the page loads, then the first 500 **valid** entries are kept and the rest dropped, and the counts account for exactly what is rendered. Two cases are mandatory because the guard order decides the outcome (RVW-110): 500 junk entries followed by 10 valid → **10 rendered**; 10 valid followed by 500 junk → **10 rendered**. *(unit — reconciled with REQ-101's 500-entry fixture)*
  8. Given no stored payload at all, when the page loads, then the empty state and five zero chips are shown and no error appears. *(integration)*
  9. Given a save that cannot complete — quota exceeded, or the store unavailable/throwing — then the app **reports the failure on screen** (visible message, not a console log), the row stays visible for this session, and the message states the change will not survive a reload. A failed save is never silent. *(unit on `save()` → `{ok:false, reason:'quota'|'unavailable'}`; integration on the rendered message. `DEC-013` added a third reason, `'cap'`, when a write above the 500-entry limit became a refusal rather than a silent trim — RVW-140.)*
  10. Given the URL **without** a reset parameter, then nothing is cleared; given the explicit `?reset` parameter, then **only** the app's own key is removed (`removeItem`, never `clear()` — which would wipe every sibling project's data on the shared Pages origin), the parameter is stripped from the URL after load, and a subsequent reload does **not** re-clear. *(unit on the reader — the only destructive path, narrow by construction because it routes around DEC-005; RVW-118)*
  11. Given a stored payload tagged with the **current** schema version, when it loads, then all its entries are rendered. Given a payload tagged with an **older** version, then it is migrated and still renders all its entries. Given a payload tagged with a **newer** version than the running code — the downgrade case — then it is treated as unreadable: AC12 applies, and the stored value is **not** overwritten. A payload carrying an unknown extra key inside a known version is a separate case and must still render. The version lives **in the payload** (one home); the key name `jobtrack.v1.applications` is not bumped alongside it, and any test asserting otherwise is wrong. *(unit on `load()`, four cases; TASK-014 implements it — the first draft of this AC was satisfiable with no version field at all, because "a later version adds an optional field" changes nothing that `normalizeEntry` rejects.)*
  12. Given a stored payload that **cannot** be read (unparseable, a newer version, or rejected wholesale), when the app loads, then the empty state is shown **and** a fixed message states that saved applications could not be read — the absence of data is never presented as "you have no applications". Before the first write of that session, the unreadable raw value is copied to a quarantine key (`<key>.unreadable`) so that the following `save()` cannot erase what a human might still recover. `?reset` clears the **primary key only**; the quarantine survives until `?reset=all`, which is the only path that destroys the backup. *(Corrected at TASK-014 closure: this sentence previously said `?reset` clears both, which contradicted DES-011/DEC-015 — the design deliberately keeps the backup.)* *(integration; this is the distinction TASK-014 exists to make — the current code returns `[]` and then overwrites on the next add, which is the behaviour this AC forbids)*
  13. Given a store holding **more** entries than `ENTRY_LIMIT`, when the app loads, then the counts of retained and discarded entries are announced (the read-side loss is never silent, closing RVW-183's remaining half); and when any write is attempted in that state, then the stored payload is **unchanged** and the failure is reported with reason `'cap'` (DEC-013). The "or the loss is announced instead of refused" branch, which the first draft allowed, is removed: DEC-013 chose refusal over trimming. *(unit on `load()` + integration on the banner)*
  14. Given two open tabs, when one writes, then the other re-reads and re-renders rather than continuing to show a stale array — the seam listens for the `storage` event. The alternative ("state the single-tab limitation in the UI copy") is **not** an acceptable substitute: it leaves the loss in place. A multi-tab manual check records the result. *(integration + a manual two-tab pass; RVW-154)*
- **Traces:** implemented_by (TASK-005, TASK-007) | tested_by (TST-021, TST-022, TST-023, TST-024, TST-025, TST-026, TST-027, TST-028, TST-033, TST-034, TST-035, TST-038, TST-039) | supersedes (—) | superseded_by (—)
- **Owned by TASK-014 through AC11–AC14:** `RVW-153` (no schema version — **blocks TASK-012**), `RVW-183` (truncate-then-overwrite), `RVW-154` (cross-tab), `RVW-169` (unreadable payload indistinguishable from empty). Still unowned by any AC here: `RVW-156` (`?reset` accepts any value; a refused `replaceState` re-wipes on reload), `RVW-180` (the polite region announces success after a failed save), `RVW-170` (bidi `Cf` characters) — **absorbed by TASK-014** (the `Cf` predicate shipped in `validateDraft` during this sprint); the earlier note assigning it to TASK-015 is superseded here, and review RVW-203 records the ambiguity that resulted.

## Non-Functional Requirements

### REQ-101 — The list stays fast as applications accumulate

- **Feature:** application-list
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** non-functional
- **Category:** performance
- **Metric:** two distinct numbers, because they stopped being the same when persistence shipped — (1) **in-memory path**: add, render and recompute the counts; (2) **page-load path**: parse, validate, dedupe and cap 500 stored entries, then first paint of rows plus chips. Measuring only (1) after TASK-005 would exclude the cost that reload now pays.
- **Target:** under 200 ms for (1) and under 200 ms for (2), both with 500 applications
- **Measurement:** Chrome (stable) on the development machine, median of 5 runs each. Case (2) **cannot** be measured by injecting an array past `load()` — the fixture is written into `localStorage` and the page is loaded, because that is the path being measured. The measured values are recorded as test evidence, never estimated.
- **Priority:** Should
- **Verification status:** **still unverified as of sprint 2 close (2026-12-11).** The jsdom proxy measured 500 rows at 341.5 ms median — over the 200 ms target — but jsdom is 5–10× slower than a browser at DOM construction and has no layout/paint, so that is not evidence either way. The Chrome measurement is owned by `TASK-008` (pool). Do not treat REQ-101 as satisfied until that number exists.
- **Traces:** implemented_by (TASK-003, TASK-005) | tested_by (TST-014) | supersedes (—) | superseded_by (—)

### REQ-102 — No stored application is ever lost silently
- **Feature:** persistence
- **Status:** approved
- **Since:** sprint 3
- **Changed:** —
- **Type:** non-functional
- **Category:** reliability
- **Metric:** stored applications lost without an on-screen announcement — across a schema-version change, a store above the entry limit, an unreadable payload, and two open tabs
- **Target:** zero silent losses in every one of those four scenarios
- **Measurement:** the acceptance tests of REQ-005 AC11–AC14, plus one manual two-tab pass recorded as evidence. A loss counts as silent when the user cannot see that it happened.
- **Priority:** Must
- **Traces:** implemented_by (TASK-014) | tested_by (— filled at TESTS) | supersedes (—) | superseded_by (—)

## Retired Requirements

_None — no requirement has been retired in sprints 1–2. A REQ that no longer applies is retired in
place (keeping all its bullets, `**Status:** retired`, and `superseded_by` on the replacement's
`supersedes`), never deleted._

## Traceability Matrix

| Req ID  | Feature            | Since    | Design                     | Tests                                  | Status   | Superseded by |
|---------|--------------------|----------|----------------------------|----------------------------------------|----------|---------------|
| REQ-001 | application-intake | sprint 1 | DES-004 (sprint 1)         | TST-001..005, 008, 010, 016..018       | approved | —             |
| REQ-002 | application-list   | sprint 1 | DES-003 (sprint 1)         | TST-006, 007, 009, 029                 | approved | —             |
| REQ-003 | delivery           | sprint 1 | DES-005 (sprint 1), DES-009 (sprint 2) | TST-013, 015, 037          | approved | —             |
| REQ-004 | status-lifecycle   | sprint 2 | DES-006                    | TST-019/020/029/030/031/032/036        | approved | —             |
| REQ-005 | persistence        | sprint 2 | DES-007, DES-008           | TST-021..028, 033..035, 038, 039        | approved | —             |
| REQ-101 | application-list   | sprint 1 | DES-003 (sprint 1)         | TST-014                                | approved | —             |
| REQ-102 | persistence        | sprint 3 | DES-007 (sprint 2), DEC-013 | REQ-005 AC11–AC14                     | approved | —             |

_Design column cites the `DES-` decisions that shaped each REQ. `DES-` ids are per sprint and are not
carried forward; the carried overview they produced is in this sprint's `design.md`._

## Quality Coverage Matrix

_Regenerated for sprint 3's delta. Sprint 3 adds no user-facing feature; the delta is the storage
contract (REQ-005 AC11–14) and the CI contract (REQ-003 AC5)._

| Quality Dimension | Covered? | Requirements | Gaps / Deferred |
|-------------------|----------|--------------|-----------------|
| Reliability / data integrity | **Covered** | REQ-102, REQ-005 AC11–14 | The four loss scenarios each have a criterion; the two-tab case is manual |
| Maintainability | Covered | REQ-003 AC5 | Build-before-test is the mechanism; coverage floor unchanged |
| Security | **Covered** | REQ-003 AC4 | CSP directive set + placement now has an AC (was unowned, RVW-148) |
| Performance | Partial | REQ-101 | Two measurement paths now distinguished; still unverified in a browser (TASK-008, pool) |
| Compatibility | Covered | REQ-005 AC10, REQ-003 AC2 | Desktop browsers; `?reset` still accepts any value (RVW-156, carried) |
| Usability / Accessibility | **Not touched this sprint** | — | REQ-004 AC6 stays as sprint 2 left it; A11y polish is TASK-015 (pool) |
| Functionality | Covered | REQ-001..REQ-004, REQ-101 | No new feature this sprint — TASK-012/REQ-006 wait for sprint 4 |

## Open Questions

_**None pending.** Six questions raised so far, six resolved. OQ-001/OQ-002 at REQS (`DEC-005`),
OQ-003/OQ-004 at PLAN (`DEC-003`/`DEC-004`), OQ-005 at DESIGN (`DES-004`), and **OQ-006 resolved at
sprint-3 REQS (`DEC-014`)**. The full records stay in `docs/intent.md`; the resolution is repeated
below because this file was carrying it as pending after it had been decided.

- **OQ-006** — Deadlines with a due-date reminder: which notification depth? In-app reminder only (no permission, works today, deterministic), browser notification while the tab is open (permission prompt, fires only while open), or a reminder that fires while the app is closed (needs a service worker plus a push service, which the static GitHub Pages host cannot provide alone).
  - resolves_in: REQS
  - impact: scope-shaping
  - status: resolved
  - raised_at: "2026-12-11 (user request; TASK-012, DEC-012)"
  - resolved_at: "2026-12-11"
  - resolved_in: REQS
  - answer: "Option B — the Notification API fires while the app is open, with the in-app indicator kept as fallback. Permission is requested at a user gesture; a denial degrades silently. No service worker, no push service, so DEC-003/DEC-004 survive. Revised same day from option A at the user's call."
  - answered_by: user
  - confidence: Verified (user decision; DEC-014 rewritten rather than duplicated)
  - traces: [DEC-012, DEC-014, TASK-012, REQ-006]
  - constraint: "Deadlines were an explicit out-of-scope boundary in INT-001; the 6-point envelope is fully allocated (sprint 1 = 3, sprint 2 = 3), so this is the first candidate for sprint 3. The answer changes the data model (a `deadline` field on `Application`), the validated read path (DEC-011 payload contract and the 500-entry cap), and whether 'no backend' survives as a boundary."
  - blocking_note: "`RVW-153` must be settled before a required `deadline` field lands, or every stored entry fails validation on first load (sprint-2 review, MEDIUM)."
