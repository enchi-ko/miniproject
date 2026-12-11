---
gse:
  type: requirement
  sprint: 3
  branch: gse/sprint-03/integration
  elicitation_summary: "Sprint 3 elicits no new feature: the scope is the storage contract TASK-014 must satisfy. Elicitation was therefore a confirmation of three behaviours the findings already named, not an open conversation: a stored payload is versioned; an unreadable payload is announced rather than discarded; a store larger than the cap is never silently truncated and then overwritten. OQ-006 (deadlines channel) was resolved at this activity as DEC-014: Notification API while the app is open, with the in-app indicator as fallback."
  traces:
    derives_from: [PLN-002]
    decided_by: [DEC-003, DEC-004, DEC-005, DEC-006, DEC-008, DEC-010, DEC-011, DEC-012]
  status: draft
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
> **Sprint 3 scope note (carried forward):** `OQ-006` (deadlines and their notification channel) is
> pending and resolves at REQS; `TASK-012` (3 pts, DRAFT acceptance criteria) is the item it governs.
> `RVW-153` (no payload schema version) must be settled before any required field is added, or
> `TASK-012` wipes every stored list on first load. `REQ-101`'s browser measurement is still owned by
> `TASK-008`.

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
- **Changed:** —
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
- **Changed:** —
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
- **Traces:** implemented_by (TASK-001, TASK-007) | tested_by (TST-013, TST-015, TST-037, TST-038) | supersedes (—) | superseded_by (—)
- **Carried gap (RVW-148, not closed here):** the **CSP shipped in sprint 2 as a security control with no acceptance criterion of its own**; `TST-037` and `TST-038` are traced to AC3, which they do not describe. Sprint 3 REQS should add an AC ("the published build carries a meta CSP whose directive set is exactly DEC-010's, placed before the first script") rather than leave the control unowned.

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
- **Changed:** —
- **Type:** functional
- **Actor:** job seeker
- **Capability:** close or reload the page and find the same applications with the same statuses, stored in this browser
- **Rationale:** the card's whole premise is that she stops losing track; data that dies on reload defeats it
- **Priority:** Must
- **Acceptance Criteria:** *(verification level in italics)*
  1. Given 2 applications added and 1 advanced, when the page is reloaded, then both are present with their exact statuses. *(integration — jsdom unmount then fresh render over the real `localStorage`, **rendering `App` with no seed prop**; a labelled proxy for a browser reload. The authoritative check is the real-browser reload at the Pages URL — now owned by `TASK-013` and recorded in `TCP-003`, which exercised add → advance → reload against the deployed page.)*
  2. Given a stored payload that is **not valid JSON**, when the page loads, then the empty state and five zero chips are shown, no error appears and no exception escapes. *(unit on `load()` — whole payload discarded, per contract)*
  3. Given N valid entries **plus one whose `status` is outside the four allowed values**, when the page loads, then the invalid entry is not rendered, the other N are, and the four counts plus Total account for exactly N rows. *(unit on `load()` + integration)*
  4. Given a payload in which **every** entry is invalid, when the page loads, then the empty state is shown and nothing crashes. *(unit)*
  5. Given a payload whose `company` or `role` is empty, whitespace-only, or longer than the bound in REQ-001 AC5, when the page loads, then that entry is dropped rather than rendered. *(unit — same unit as REQ-001 AC5)*
  6. Given a payload containing an **empty `id` or a duplicate `id`**, when the page loads, then the offending entry is dropped and no two rendered rows share an `id`. *(unit — rows are keyed by `id`, and REQ-004 selects its target by identifier)*
  7. Given a payload holding **more than 500 entries**, when the page loads, then the first 500 **valid** entries are kept and the rest dropped, and the counts account for exactly what is rendered. Two cases are mandatory because the guard order decides the outcome (RVW-110): 500 junk entries followed by 10 valid → **10 rendered**; 10 valid followed by 500 junk → **10 rendered**. *(unit — reconciled with REQ-101's 500-entry fixture)*
  8. Given no stored payload at all, when the page loads, then the empty state and five zero chips are shown and no error appears. *(integration)*
  9. Given a save that cannot complete — quota exceeded, or the store unavailable/throwing — then the app **reports the failure on screen** (visible message, not a console log), the row stays visible for this session, and the message states the change will not survive a reload. A failed save is never silent. *(unit on `save()` → `{ok:false, reason:'quota'|'unavailable'}`; integration on the rendered message. `DEC-013` added a third reason, `'cap'`, when a write above the 500-entry limit became a refusal rather than a silent trim — RVW-140.)*
  10. Given the URL **without** a reset parameter, then nothing is cleared; given the explicit `?reset` parameter, then **only** the app's own key is removed (`removeItem`, never `clear()` — which would wipe every sibling project's data on the shared Pages origin), the parameter is stripped from the URL after load, and a subsequent reload does **not** re-clear. *(unit on the reader — the only destructive path, narrow by construction because it routes around DEC-005; RVW-118)*
  11. Given a stored payload written by this version, when a later version adds an optional field, then the older payload still loads with all its entries — the payload carries a schema version and the reader branches on it instead of treating an unknown shape as invalid. *(unit on `load()`; the version field itself is the subject of TASK-014)*
  12. Given a stored payload that **cannot** be read (unparseable, wrong version, or rejected wholesale), when the app loads, then the empty state is shown **and** a fixed message states that saved applications could not be read — the absence of data is never presented as "you have no applications". The unreadable payload is not destroyed by the next write. *(integration — this is the distinction TASK-014 exists to make)*
  13. Given a store holding **more** entries than `ENTRY_LIMIT`, when the app loads and then writes once, then the entries beyond the limit are **not** silently erased by that write — either they are retained, or their loss is announced. *(unit + integration; closes RVW-183)*
  14. Given two open tabs, when one writes, then the other does not silently overwrite it with a stale array — either a `storage` listener re-reads and re-renders, or the single-tab limitation is stated in the UI copy. *(unit on the seam + a DEC recording the chosen behaviour; RVW-154)*
- **Traces:** implemented_by (TASK-005, TASK-007) | tested_by (TST-021, TST-022, TST-023, TST-024, TST-025, TST-026, TST-027, TST-028, TST-033, TST-034, TST-035, TST-038, TST-039) | supersedes (—) | superseded_by (—)
- **Carried gaps (open, not closed here):** `RVW-153` — the payload carries no schema version, so a required field added by `TASK-012` would fail `normalizeEntry` for every stored entry and degrade the whole list to the empty state; this **blocks `TASK-012`**. `RVW-156` — `?reset` accepts any value and strips the URL after deleting, so a refused `replaceState` leaves the parameter to re-wipe on reload. `RVW-154` — cross-tab writes destroy each other silently. `RVW-180` — on the first save failure the polite region still announces success.

## Non-Functional Requirements

### REQ-101 — The list stays fast as applications accumulate

- **Feature:** application-list
- **Status:** approved
- **Since:** sprint 1
- **Changed:** —
- **Type:** non-functional
- **Category:** performance
- **Metric:** time to display the list and its counts after a change — sprint 1 measures the in-memory path only (add, render, recompute); the page-load path needs persistence and is measured from sprint 2, traced to TASK-005
- **Target:** under 200 ms with 500 applications already in the list
- **Measurement:** Chrome (stable) on the development machine, median of 5 runs. The 500-application fixture is passed directly to the list/count rendering path (no UI path exists to pre-load 500 entries); the measured value is recorded as test evidence, never estimated.
- **Priority:** Should
- **Verification status:** **still unverified as of sprint 2 close (2026-12-11).** The jsdom proxy measured 500 rows at 341.5 ms median — over the 200 ms target — but jsdom is 5–10× slower than a browser at DOM construction and has no layout/paint, so that is not evidence either way. The Chrome measurement is owned by `TASK-008` (pool). Do not treat REQ-101 as satisfied until that number exists.
- **Traces:** implemented_by (TASK-003, TASK-005) | tested_by (TST-014) | supersedes (—) | superseded_by (—)

## Retired Requirements

_None — no requirement has been retired in sprints 1–2. A REQ that no longer applies is retired in
place (keeping all its bullets, `**Status:** retired`, and `superseded_by` on the replacement's
`supersedes`), never deleted._

## Traceability Matrix

| Req ID  | Feature            | Since    | Design                     | Tests                                  | Status   | Superseded by |
|---------|--------------------|----------|----------------------------|----------------------------------------|----------|---------------|
| REQ-001 | application-intake | sprint 1 | DES-004 (sprint 1)         | TST-001..005, 008, 010, 016..018       | approved | —             |
| REQ-002 | application-list   | sprint 1 | DES-003 (sprint 1)         | TST-006, 007, 009, 029                 | approved | —             |
| REQ-003 | delivery           | sprint 1 | DES-005 (sprint 1), DES-009 (sprint 2) | TST-013, 015, 037, 038     | approved | —             |
| REQ-004 | status-lifecycle   | sprint 2 | DES-006                    | TST-019/020/029/030/031/032/036        | approved | —             |
| REQ-005 | persistence        | sprint 2 | DES-007, DES-008           | TST-021..028, 033..035, 038, 039        | approved | —             |
| REQ-101 | application-list   | sprint 1 | DES-003 (sprint 1)         | TST-014                                | approved | —             |

_Design column cites the `DES-` decisions that shaped each REQ. `DES-` ids are per sprint and are not
carried forward; the carried overview they produced is in this sprint's `design.md`._

## Quality Coverage Matrix

_Not carried. The ISO 25010-inspired checklist and the Requirements Quality Pass are per-run outputs
of `/gse:reqs` and stay in `docs/sprints/sprint-02/reqs.md`; sprint 3 regenerates them for its own
requirements (expected: the `OQ-006` / `TASK-012` deadlines requirement)._

## Open Questions

_Only `status: pending` questions are carried. **One pending:** `OQ-006`. The five earlier questions
are resolved — OQ-001/OQ-002 at REQS (`DEC-005`), OQ-003/OQ-004 at PLAN (`DEC-003`/`DEC-004`),
OQ-005 at DESIGN (`DES-004`, folded into REQ-001 AC7). Their full resolution records stay in
`docs/intent.md` and `docs/sprints/sprint-01/reqs.md`._

- **OQ-006** — Deadlines with a due-date reminder: which notification depth? In-app reminder only (no permission, works today, deterministic), browser notification while the tab is open (permission prompt, fires only while open), or a reminder that fires while the app is closed (needs a service worker plus a push service, which the static GitHub Pages host cannot provide alone).
  - resolves_in: REQS
  - impact: scope-shaping
  - status: pending
  - raised_at: "2026-12-11 (user request; TASK-012, DEC-012)"
  - resolved_at: ""
  - resolved_in: ""
  - answer: ""
  - answered_by: ""
  - confidence: ""
  - traces: [DEC-012, TASK-012]
  - constraint: "Deadlines were an explicit out-of-scope boundary in INT-001; the 6-point envelope is fully allocated (sprint 1 = 3, sprint 2 = 3), so this is the first candidate for sprint 3. The answer changes the data model (a `deadline` field on `Application`), the validated read path (DEC-011 payload contract and the 500-entry cap), and whether 'no backend' survives as a boundary."
  - blocking_note: "`RVW-153` must be settled before a required `deadline` field lands, or every stored entry fails validation on first load (sprint-2 review, MEDIUM)."
