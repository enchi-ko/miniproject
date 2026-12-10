---
gse:
  type: requirement
  sprint: 1
  branch: gse/sprint-01/integration
  elicitation_summary: "Card-fed elicitation (INT-001 already validated). Functional themes: record an application; see all applications with per-status counts and a total; (sprint 2) advance status and survive reload. Quality expectation selected by the user: fast with many applications. Not selected (recorded as deferred gaps): clear feedback on bad input, phone usability, accessibility. Lifecycle scope settled: no deletion (OQ-001), no Pass/Rejected status (OQ-002)."
  traces:
    derives_from: [PLN-001, INT-001]
    decided_by: [DEC-003, DEC-004, DEC-005]
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Requirements — Sprint 1

> ID convention: REQ-001..REQ-099 for functional requirements, REQ-101..REQ-199
> for non-functional requirements. The `type` field per REQ remains authoritative.
> IDs are project-unique and never reused.
>
> **Sprint scope note:** this file covers sprint 1's tasks only (TASK-001 scaffold,
> TASK-002 intake, TASK-003 list+counts). Sprint 2's tasks — TASK-004 (status advance),
> TASK-005 (persistence) and TASK-007 (publish to GitHub Pages) — get their REQs when
> sprint 2 opens, carrying OQ-002's resolution (linear order, no Rejected status) as
> pre-validated input. **The live public URL that DEC-003's rationale rests on is owned by
> TASK-007**; REQ-003 below stops at build readiness (a build that *can* be served from a
> subpath), so nothing in sprint 1 asserts that the deployed URL works.

## Functional Requirements

### REQ-001 — Record a job application

- **Feature:** application-intake
- **Status:** approved
- **Since:** sprint 1
- **Changed:** DESIGN (OQ-005 → DES-004) — AC7 added: a refusal displays an inline message under the offending field and preserves both typed values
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
  5. Given a company or role longer than 80 characters, when she submits, then the submission is refused (no application is added).
  6. Given an accepted submission, then the status shown for it is Pending and not any later status.
  7. Given any refusal, then a message identifying the offending field is displayed directly under that field, and both typed values remain in the form (DES-004, from OQ-005).
- **Traces:** implemented_by (TASK-002) | tested_by (TST-001, TST-002, TST-003, TST-004, TST-005, TST-008, TST-010) | supersedes (—) | superseded_by (—)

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
  1. Given a list of 3 applications of which 2 are Pending and 1 is Applied, when the list and counts are rendered, then they read Pending 2, Applied 1, Interview 0, Offer 0 and Total 3. *(Verification level: unit. Sprint 1 offers no UI path to any status other than Pending — status advance is TASK-004 in sprint 2 — so this Given is established by passing the list directly to the count/list function. The end-to-end version of this scenario is verified in sprint 2.)*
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
- **Verification status:** **unverified as of 2026-12-10.** The jsdom proxy measured 500 rows at 341.5 ms median — over the 200 ms target — but jsdom is 5–10× slower than a browser at DOM construction and has no layout/paint, so that is not evidence either way. The Chrome measurement is owed at the day-5 review. Do not treat REQ-101 as satisfied until that number exists.
- **Traces:** implemented_by (TASK-003) | tested_by (TST-014) | supersedes (—) | superseded_by (—)

## Retired Requirements

_None yet._

## Traceability Matrix

| Req ID  | Feature           | Since    | Design | Tests | Status | Superseded by |
|---------|-------------------|----------|--------|-------|--------|---------------|
| REQ-001 | application-intake| sprint 1 | DES-004 | TST-001..005, 008, 010 | approved | —             |
| REQ-002 | application-list  | sprint 1 | DES-003 | TST-006, 007, 009 | approved | —             |
| REQ-003 | delivery          | sprint 1 | DES-005 | TST-013, 015 | approved | —             |
| REQ-101 | application-list  | sprint 1 | DES-003 | TST-014 | approved | —             |

## Quality Coverage Matrix

_Results of the ISO 25010-inspired quality assurance checklist (Step 7 of `/gse:reqs`)._

| Quality Dimension | Covered? | Requirements | Gaps / Deferred |
|-------------------|----------|--------------|-----------------|
| Performance       | Partial  | REQ-101      | Target and measurement defined (500 apps, <200 ms). No load/stress condition beyond the fixture size — accepted for a single-user local app. |
| Security          | N/A      | —            | No accounts, no server, no real personal data (INT-001 boundary). Nothing to protect beyond invented demo entries. |
| Reliability       | Deferred | —            | Persistence (survive reload) is REQ for sprint 2 (TASK-005). No backup/recovery requirement — browser storage is the only store, accepted. |
| Usability         | Gap      | REQ-001      | Invalid input is *refused* but how it is surfaced is undecided → OQ-005 (resolves in DESIGN). User did not select "clear feedback on bad input" during elicitation; raised here so the choice is recorded rather than assumed. |
| Maintainability   | Deferred | —            | No coverage target for this sprint; set by the test strategy at TESTS (configured minimum 60% is likely unrealistic at 1-point task size — flagged as a risk in PLN-001). |
| Accessibility     | Gap      | —            | Not selected by the user during elicitation. Acknowledged as acceptable for a two-day demo; recorded so it is a decision, not an omission. |
| Compatibility     | Partial  | REQ-003      | Target is modern desktop browsers at a GitHub Pages URL; no minimum versions or mobile breakpoints specified. Not selected by the user. |

## Requirements Quality Pass (requirements-analyst, Step 7.5)

_Six findings returned by the `requirements-analyst` sub-agent, all resolved before approval. Three MEDIUM would otherwise have left acceptance criteria that could not be executed against sprint-1 code._

| Finding | Severity | REQ | Problem | Disposition |
|---------|----------|-----|---------|-------------|
| RVW-001 | MEDIUM | REQ-002 | AC1's Given (1 Applied) was unreachable in sprint 1 — no UI path to any status but Pending. | **Fixed** — AC1 now states verification level: unit, by passing the list directly to the count function; end-to-end deferred to sprint 2 with TASK-004. |
| RVW-002 | MEDIUM | REQ-101 | Metric covered page load with 500 applications, impossible before persistence; browser/run conditions unstated. | **Fixed** — metric split by sprint (in-memory in sprint 1, reload from sprint 2); Chrome stable, median of 5 runs, fixture injected directly. |
| RVW-003 | MEDIUM | REQ-003 | Build criteria could pass while Pages-subpath hosting broke — base path unnamed, "no server runtime" unchecked. | **Fixed** — base path named `/miniproject/`; AC2 made observable against `dist/index.html`; AC3 names the dependency and origin checks; Node/npm baseline stated. |
| RVW-004 | LOW | REQ-001 | Whitespace-only input and length bounds undefined. | **Fixed** — AC4 trims before the emptiness check; AC5 refuses input over 80 characters. Bounds matter more here because DEC-005 removed deletion. |
| RVW-005 | LOW | REQ-002 | Status set and zero-count chip rendering were never stated in this file. | **Fixed** — Capability names the four DEC-005 statuses plus Total, including zero-count chips; AC2 enumerates all five chips. |
| RVW-006 | LOW | REQ-003 (scope note) | Scope note omitted TASK-007, leaving the live-URL outcome unowned. | **Fixed** — note names TASK-004, TASK-005 *and* TASK-007, and states that sprint 1 asserts build readiness only. |

**Design constraint carried forward:** REQ-002 AC1 and REQ-101 both need a list/count path callable without UI reachability. DESIGN should expose a pure list/count function (or equivalent injectable state entry) so those criteria stay testable in sprint 1 — noted here so DESIGN inherits it rather than rediscovering it.

## Open Questions

_Questions pending resolution. Structured entries are auto-consumed by the activity-entry scan (spec P6)._

- **OQ-005** — How should a refused submission be surfaced to the user — a visible message near the fields, a disabled submit action, or silent refusal (nothing added, no message)?
  - resolves_in: DESIGN
  - impact: cosmetic
  - status: resolved
  - raised_at: REQ-001
  - resolved_at: "2026-12-10"
  - resolved_in: DESIGN
  - answer: "Inline message under the offending field (DES-004), with both typed values preserved. Folded into REQ-001 as AC7 at FIX (review RVW-096)."
  - answered_by: user
  - confidence: Verified (user decision at the DESIGN Gate)
  - traces: [DES-004, REQ-001]
