---
gse:
  type: requirement
  sprint: 2
  branch: gse/sprint-02/integration
  elicitation_summary: "Sprint 2 elicitation is minimal by design: both behaviours were already specified in the card and bounded by prior decisions (DEC-005 linear chain with Offer terminal; DEC-008 browser storage as an untrusted read boundary). No new elicitation round was needed - the agent confirmed the two behaviours and derived acceptance criteria from INT-001 plus DEC-005/DEC-008. Quality expectation unchanged from sprint 1: fast with many applications (REQ-101, still unverified in a browser)."
  traces:
    derives_from: [PLN-001]
    decided_by: [DEC-003, DEC-004, DEC-005]
  status: approved
  carried_from: 1
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Requirements — Sprint 2

> **Carried over from sprint 1** by `/gse:compound` Step 4.5 — Sprint Consolidation. This file holds
> the COMPLETE current state of the project's requirements (every REQ, active and retired), not only
> sprint 2's additions. Nothing here has been worked on yet: `status: seeded`. The first activity that
> edits this file (expected: `/gse:reqs`) sets `status: draft` and keeps `carried_from: 1`.
>
> ID convention: REQ-001..REQ-099 for functional requirements, REQ-101..REQ-199 for non-functional
> requirements. The `type` field per REQ remains authoritative. IDs are project-unique and never
> reused: the next id is the highest REQ number found in any reqs.md (`docs/sprints/` and
> `docs/archive/`, retired REQs included) + 1, within its range.
>
> **Sprint 2 scope note (carried forward):** TASK-004 (advance status), TASK-005 (persistence) and
> TASK-007 (publish to GitHub Pages) still have no REQ of their own. They get their REQs when sprint 2
> opens, carrying `OQ-002`'s resolution (linear order, no Rejected status — `DEC-005`) as pre-validated
> input. `REQ-003` below stops at build readiness (a build that *can* be served from a subpath); the
> live public URL that `DEC-003`'s rationale rests on is owned by TASK-007 and still asserts nothing.
> `REQ-101`'s browser measurement and `REQ-002` AC1's end-to-end scenario are both owed in sprint 2
> (TASK-004/TASK-005), not here.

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
  1. Given a list of 3 applications of which 2 are Pending and 1 is Applied, when the list and counts are rendered, then they read Pending 2, Applied 1, Interview 0, Offer 0 and Total 3. *(Verification level: unit in sprint 1. Sprint 1 offers no UI path to any status other than Pending — status advance is TASK-004 in sprint 2 — so this Given is established by passing the list directly to the count/list function. The end-to-end version of this scenario is owed in sprint 2 and is not yet asserted anywhere.)*
  2. Given zero applications, when she looks at the counts, then the chip row reads Pending 0, Applied 0, Interview 0, Offer 0 and Total 0.
  3. Given any set of applications, when the list is displayed, then each row shows its company, its role and its status.
  4. Given the counts, then they are derived from the current list — no count can disagree with the rows shown.
- **Traces:** implemented_by (TASK-003) | tested_by (TST-006, TST-007, TST-009) | supersedes (—) | superseded_by (—)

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
- **Traces:** implemented_by (TASK-001) | tested_by (TST-013, TST-015) | supersedes (—) | superseded_by (—)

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
  1. Given 2 applications added and 1 advanced, when the page is reloaded, then both are present with their exact statuses. *(integration — jsdom unmount then fresh render over the real `localStorage`, **rendering `App` with no seed prop**; a labelled proxy for a browser reload. The authoritative check is the real-browser reload at the Pages URL, owned by TASK-007.)*
  2. Given a stored payload that is **not valid JSON**, when the page loads, then the empty state and five zero chips are shown, no error appears and no exception escapes. *(unit on `load()` — whole payload discarded, per contract)*
  3. Given N valid entries **plus one whose `status` is outside the four allowed values**, when the page loads, then the invalid entry is not rendered, the other N are, and the four counts plus Total account for exactly N rows. *(unit on `load()` + integration)*
  4. Given a payload in which **every** entry is invalid, when the page loads, then the empty state is shown and nothing crashes. *(unit)*
  5. Given a payload whose `company` or `role` is empty, whitespace-only, or longer than the bound in REQ-001 AC5, when the page loads, then that entry is dropped rather than rendered. *(unit — same unit as REQ-001 AC5)*
  6. Given a payload containing an **empty `id` or a duplicate `id`**, when the page loads, then the offending entry is dropped and no two rendered rows share an `id`. *(unit — rows are keyed by `id`, and REQ-004 selects its target by identifier)*
  7. Given a payload holding **more than 500 entries**, when the page loads, then the first 500 **valid** entries are kept and the rest dropped, and the counts account for exactly what is rendered. Two cases are mandatory because the guard order decides the outcome (RVW-110): 500 junk entries followed by 10 valid → **10 rendered**; 10 valid followed by 500 junk → **10 rendered**. *(unit — reconciled with REQ-101's 500-entry fixture)*
  8. Given no stored payload at all, when the page loads, then the empty state and five zero chips are shown and no error appears. *(integration)*
  9. Given a save that cannot complete — quota exceeded, or the store unavailable/throwing — then the app **reports the failure on screen** (visible message, not a console log), the row stays visible for this session, and the message states the change will not survive a reload. A failed save is never silent. *(unit on `save()` → `{ok:false, reason:'quota'|'unavailable'}`; integration on the rendered message)*
  10. Given the URL **without** a reset parameter, then nothing is cleared; given the explicit `?reset` parameter, then **only** the app's own key is removed (`removeItem`, never `clear()` — which would wipe every sibling project's data on the shared Pages origin), the parameter is stripped from the URL after load, and a subsequent reload does **not** re-clear. *(unit on the reader — the only destructive path, narrow by construction because it routes around DEC-005; RVW-118)*
- **Traces:** implemented_by (TASK-005, TASK-007) | tested_by (TST-021, TST-022, TST-023, TST-024, TST-025, TST-026, TST-027, TST-028, TST-033, TST-034, TST-035) | supersedes (—) | superseded_by (—)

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
- **Measurement:** Chrome (stable) on the development machine, median of 5 runs. The 500-application fixture is passed directly to the list/count rendering path (no UI path exists in sprint 1 to pre-load 500 entries); the measured value is recorded as test evidence, never estimated.
- **Priority:** Should
- **Verification status:** **unverified as of 2026-12-10.** The jsdom proxy measured 500 rows at 341.5 ms median — over the 200 ms target — but jsdom is 5–10× slower than a browser at DOM construction and has no layout/paint, so that is not evidence either way. The Chrome measurement is owed at the day-5 review, and the end-to-end reload path is owed with TASK-005. Do not treat REQ-101 as satisfied until both numbers exist.
- **Traces:** implemented_by (TASK-003, TASK-005) | tested_by (TST-014) | supersedes (—) | superseded_by (—)

## Retired Requirements

_None — no requirement has been retired. A REQ that no longer applies is retired in place (keeping all
its bullets, `**Status:** retired`, and `superseded_by` on the replacement's `supersedes`), never deleted._

## Traceability Matrix

| Req ID  | Feature            | Since    | Design                | Tests                     | Status   | Superseded by |
|---------|--------------------|----------|-----------------------|---------------------------|----------|---------------|
| REQ-001 | application-intake | sprint 1 | DES-004 (sprint 1)    | TST-001..005, 008, 010, 016..018 | approved | —             |
| REQ-002 | application-list   | sprint 1 | DES-003 (sprint 1)    | TST-006, 007, 009         | approved | —             |
| REQ-003 | delivery           | sprint 1 | DES-005 (sprint 1)    | TST-013, 015              | approved | —             |
| REQ-101 | application-list   | sprint 1 | DES-003 (sprint 1)    | TST-014                   | approved | —             |
| REQ-004 | status-lifecycle | sprint 2 | DES-006 | TST-019/020/029/030/031/032/036 | approved | —             |
| REQ-005 | persistence      | sprint 2 | DES-007, DES-008 | TST-021..028, 033..035 | approved | —             |

_Design column cites the sprint-1 `DES-` decisions that shaped each REQ. `DES-` ids are per sprint and
are not carried forward; the carried overview they produced is in this sprint's `design.md`._

## Open Questions

_Only `status: pending` questions are carried. **None pending** — all five questions raised so far are
resolved: OQ-001 (deletion) and OQ-002 (Pass/Rejected status) at REQS → `DEC-005`; OQ-003 (milestone
re-slice) and OQ-004 (persistence) at PLAN → `DEC-003`/`DEC-004`; OQ-005 (how a refusal is surfaced) at
DESIGN → `DES-004`, folded into REQ-001 AC7. Their full resolution records stay in `docs/intent.md`
and `docs/sprints/sprint-01/reqs.md`._

_Not carried, by design: the sprint-1 Quality Coverage Matrix and the Requirements Quality Pass table
(`RVW-001..006`) are per-run outputs of `/gse:reqs` and stay in `docs/sprints/sprint-01/reqs.md`. Sprint
2 regenerates them when its own REQs (TASK-004/005/007) are elicited._

## Quality Coverage Matrix

_Results of the ISO 25010-inspired checklist (Step 7) for sprint 2's requirements._

| Quality Dimension | Covered? | Requirements | Gaps / Deferred |
|-------------------|----------|--------------|-----------------|
| Performance | Partial | REQ-101 | Unchanged and **still unverified in a browser**; TASK-008 owns the measurement. REQ-005 AC7's 500-entry cap is reconciled with REQ-101's fixture |
| Security | Covered | REQ-005 AC2–AC7, AC10 | The read path is the trust boundary (DEC-008). CSP stays contested (RVW-054) and is on this sprint's DESIGN agenda (TASK-010) |
| Reliability | **Closed** | REQ-005 AC9 | Sprint 1 deferred this pending persistence. Now specified: failed writes are reported, never silent; unreadable or unavailable stores degrade to the empty state |
| Usability | Covered | REQ-004 AC1/AC3/AC6 | First interactive list control; failure surfaces named |
| Maintainability | Partial | — | Coverage floor enforced since FIX; no new target set for sprint 2 |
| Accessibility | **Closed (scoped)** | REQ-004 AC6 | Sprint 1 deferred it as "acceptable for a two-day demo". Not inherited silently: keyboard reach, activation, focus indicator and accessible name are required for the new control. Full WCAG conformance remains out of scope |
| Compatibility | Partial | REQ-005 AC1 | Desktop browsers; private-mode storage falls under AC9's "unavailable" branch |

## Requirements Quality Pass (requirements-analyst, Step 7.5)

_1 HIGH, 6 MEDIUM, 1 LOW. All HIGH/MEDIUM resolved before approval; the LOW closed by the unit definition._

| Finding | Severity | Disposition |
|---------|----------|-------------|
| RVW-101 | HIGH | **Fixed** — AC2 split into payload-level (invalid JSON → empty state), entry-level (one bad status dropped, N rendered, counts account for N) and all-invalid. The old wording asked for an outcome the contract could not produce |
| RVW-102 | MEDIUM | **Fixed** — AC9 names the observable and the level, extends the contract to `reason: 'quota' \| 'unavailable'`, and states the row stays visible while the message says it will not survive reload |
| RVW-103 | MEDIUM | **Fixed** — affordance named in the Capability and reused in AC1/AC3/AC6 (button + accessible name), plus a keyboard criterion |
| RVW-104 | MEDIUM | **Fixed** — AC2 asserts the transition table at unit level; AC3 asserts the *absence* of a control at Offer instead of a click that does nothing |
| RVW-105 | MEDIUM | **Fixed** — AC2 is the full transition table; AC3 covers all three steps (the demo's "move one to Interview") and the terminal case; AC5 restated as an observable recount |
| RVW-106 | MEDIUM | **Fixed** — AC6 (id validity/uniqueness), AC7 (500-entry cap), AC10 (`?reset`) added; the contract now states all three |
| RVW-107 | MEDIUM | **Fixed** — every criterion carries its level and mechanism; the jsdom remount is labelled a proxy; the seed prop is excluded from the persistence test; TASK-007 joins `implemented_by` so the browser evidence is on the trace chain |
| RVW-108 | LOW | **Fixed** — REQ-001 AC5 names the unit; REQ-005 AC5 references it |
| RVW-109 | MEDIUM | **Fixed** — this matrix and this table exist; the two sprint-1 deferred dimensions (Reliability, Accessibility) are closed in scope, not silently inherited |
