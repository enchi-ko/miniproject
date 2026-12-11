---
gse:
  type: test
  sprint: 1
  branch: gse/sprint-01/integration
  traces:
    derives_from: [PLN-001]
    implements: [REQ-001, REQ-002, REQ-003, REQ-101, DES-001, DES-003, DES-004, DES-005]
    decided_by: [DEC-006, DEC-008]
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Test Definitions — Sprint 1

> Test ID convention: TST ids are project-unique and never reused. The `**Level:**` bullet is
> authoritative. Each TST names the REQs it checks in its `**Validates:**` bullet.

## Test Strategy

- **Domain:** web (client-only SPA; all logic in a framework-free domain module — DEC-006)
- **Pyramid target:** Unit 55% / Integration 20% / Policy 20% / Performance 5% / E2E 0% (deferred to sprint 2)
- **Coverage target:** 60% (config `testing.coverage.minimum`) — see the Gate note below
- **Framework:** Vitest (+ `@vitest/coverage-v8`; `jsdom` + Testing Library for the two integration tests)
- **Rationale:**
  1. **Domain:** a web SPA whose every rule sits in `src/domain/applications.ts` (DEC-006), so unit tests reach the real logic without a browser — that is why unit dominates the pyramid.
  2. **Risks:** the two Gate-tier risks are the count invariant (REQ-002 AC4, DES-003) and the storage trust boundary for sprint 2 (DEC-008). The first is unit-tested now; the second is specified now and implemented with TASK-005.
  3. **must-REQ priorities:** REQ-001, REQ-002 and REQ-003 are all `must`, and their acceptance criteria map 1:1 onto TSTs below — 100% of must-REQs carry at least one test, which is the guardrail requirement.
- **Alternative considered:** *E2E-first with Playwright* — driving the real page through the demo path. **Now:** a browser download plus config for a 3-point sprint whose entire state is in memory; most of the same ground is covered by two component tests at a fraction of the setup cost. **3 months:** E2E becomes the right layer once sprint 2 adds clicking and reload. **1 year:** E2E would be the only level that catches integration drift between the three components, so it is deferred, not dropped.
- **Revisit when:** sprint 2 opens (advance + persistence arrive, E2E becomes justified), or if a component test proves unable to reach a behaviour the domain tests do not cover.
- **CI:** no CI is configured (no `.github/workflows/`). Every level runs locally on demand via `/gse:tests --run`; `npm run build` acts as the build gate. Adding CI is a candidate for a later sprint, not this one.

**Confidence note (P15):** the pyramid distribution above is *derived from this project*, not copied from spec §6.1 — that canonical table is not present in this install (`.opencode/references/` holds deploy references only). Treat the percentages as Moderate confidence: verify against the spec if exact conformance matters.

**Test-driven mode:** `config.yaml → testing.strategy: auto` resolves to **ATDD** here, because every sprint-1 code task traces a REQ with acceptance criteria. Each of TASK-002/TASK-003 therefore starts by writing its acceptance test, running it to see it fail, committing it, then writing the code. That is the recommended approach and it is not a separate question — say so if you want `test-after` instead.

**Deferred by design:** `--setup` runs inside TASK-001 (the scaffold), not here — installing Vitest needs the `package.json` that TASK-001 creates. TST specs below are written now and become code at PRODUCE (ATDD).

## Unit Tests

### TST-001 — An accepted draft produces an application with status Pending

- **Validates:** REQ-001 (AC1, AC6)
- **Component:** `domain/applications.ts` — `addApplication`
- **Scenario:** Both fields valid → one application added, at the end, with `status: 'pending'`
- **Given:** an empty list; draft `{ company: "Acme", role: "Trainer" }`
- **When:** `addApplication([], draft, "id-1")`
- **Then:** `ok: true`; `list.length === 1`; `list[0]` matches `{ id: "id-1", company: "Acme", role: "Trainer", status: "pending" }`
- **Edge cases:** input list is not mutated; adding to a non-empty list appends rather than replaces
- **Level:** unit

### TST-002 — An empty company is refused and the list is unchanged

- **Validates:** REQ-001 (AC2)
- **Component:** `addApplication` / `validateDraft`
- **Scenario:** company `""`, role `"Trainer"`
- **Given:** a list holding 2 applications
- **When:** `addApplication(list, { company: "", role: "Trainer" }, "id-x")`
- **Then:** `ok: false`; `errors.company` is a non-empty message; the result carries **no** list (`'list' in result === false`, per the design contract); the caller's input array is unchanged (deep-equal to a snapshot)
- **Edge cases:** `errors.role` absent (only the offending field is reported)
- **Level:** unit

### TST-003 — An empty role is refused and the list is unchanged

- **Validates:** REQ-001 (AC3)
- **Component:** `addApplication` / `validateDraft`
- **Scenario:** company `"Acme"`, role `""`
- **Given:** a list holding 2 applications
- **When:** `addApplication(list, { company: "Acme", role: "" }, "id-x")`
- **Then:** `ok: false`; `errors.role` is a non-empty message; the list is unchanged
- **Edge cases:** both fields empty → both errors reported in one result
- **Level:** unit

### TST-004 — A whitespace-only field is treated as empty after trimming

- **Validates:** REQ-001 (AC4)
- **Component:** `validateDraft`
- **Scenario:** company `"   "`, role `"Trainer"`
- **Given:** — (pure function)
- **When:** `validateDraft({ company: "   ", role: "Trainer" })`
- **Then:** `ok: false`; refused with the same message as the empty case
- **Edge cases:** `" Acme "` is accepted and stored trimmed as `"Acme"`; a tab/newline-only field is likewise refused
- **Level:** unit

### TST-005 — Over-length input is refused at the 80-character boundary

- **Validates:** REQ-001 (AC5)
- **Component:** `validateDraft`
- **Scenario:** boundary at exactly 80 and 81 characters
- **Given:** a company string of length 80, then one of length 81
- **When:** `validateDraft` is called with each
- **Then:** length 80 → accepted; length 81 → refused with the over-length message
- **Edge cases:** length measured after trimming (79 characters plus surrounding spaces → accepted); multi-byte characters count as their string length
- **Level:** unit

### TST-006 — Counts are derived per status including zeros, plus a total

- **Validates:** REQ-002 (AC1, AC2, AC4)
- **Component:** `countByStatus`
- **Scenario:** mixed-status list and empty list
- **Given:** 3 applications — 2 `pending`, 1 `applied`
- **When:** `countByStatus(list)`
- **Then:** `{ pending: 2, applied: 1, interview: 0, offer: 0, total: 3 }` — all four keys present
- **Edge cases:** empty list → all zeros and `total: 0`; a list of 500 entries → `total` equals list length
- **Level:** unit

### TST-007 — Counts can never disagree with the rows

- **Validates:** REQ-002 (AC4)
- **Component:** `countByStatus` + list data
- **Scenario:** property-style check across generated lists
- **Given:** any list of 0–100 applications with arbitrary statuses
- **When:** counts are computed
- **Then:** the sum of the four status counts equals `total`, and `total` equals `list.length`
- **Edge cases:** a status value outside the four (defensive): the entry is excluded from counts rather than inventing a fifth key — protects the storage-read boundary (DEC-008)
- **Level:** unit

### TST-008 — Human-readable field errors are produced per offending field

- **Validates:** REQ-001 (AC2, AC3, AC5)
- **Component:** `validateDraft`
- **Scenario:** error message text is stable enough for the UI to render
- **Given:** each refusal case
- **When:** `validateDraft` returns `ok: false`
- **Then:** messages read exactly "Company is required" / "Role is required" / "Company must be 80 characters or fewer" (same for Role)
- **Edge cases:** a field with both problems (empty can't be over-length) reports one message, not two
- **Level:** unit

## Integration Tests

### TST-009 — The list and chips render from one list

- **Validates:** REQ-002 (AC1, AC2, AC3, AC4)
- **Components:** `App` → `ApplicationList`, `StatusChips`
- **Scenario:** render with 3 applications (2 Pending, 1 Applied) and with none
- **Setup:** Testing Library + jsdom; a seeded array passed as props. **This is component integration over an injected fixture, not end-to-end** — sprint 1 has no UI path to a non-Pending status; the end-to-end form of AC1 is verified in sprint 2 (review RVW-086)
- **Steps:**
  1. Render with 3 applications.
  2. Assert each row shows company, role and status.
  3. Assert the five chips read Pending 2 / Applied 1 / Interview 0 / Offer 0 / Total applications 3.
  4. Re-render with an empty list; assert all five read 0 and the empty-state message is shown.
- **Expected:** rows and chips always agree — the counts are derived at render (DES-003)
- **Teardown:** unmount
- **Level:** integration

### TST-010 — A refused submission shows an inline error and keeps what was typed

- **Validates:** REQ-001 (AC2, AC4, AC5), DES-004, preview RVW-007/008/009/010
- **Components:** `App` → `ApplicationForm`
- **Scenario:** submit with company empty, role filled
- **Setup:** Testing Library + jsdom
- **Steps:**
  1. Type `"Trainer"` into Role, leave Company empty, press Add.
  2. Assert "Company is required" is rendered inside the form, associated with the Company input (`aria-describedby`), and no row was added.
  3. Assert Role still holds `"Trainer"`.
  4. Type one character into Company; assert the message for Company is gone.
- **Expected:** refusal is visible, non-destructive, and not sticky
- **Level:** integration

## Policy Tests

### TST-011 — The domain module imports nothing from React

- **Validates:** DES-001 invariant (a), DEC-006
- **Enforces:** `src/domain/**` has no `react` import; no component re-implements validation or counting
- **Scenario:** static import scan of `src/domain/`
- **Given:** the source tree
- **When:** imports are statically analysed
- **Then:** no `react`/`react-dom` import exists under `src/domain/`, and `validateDraft`/`countByStatus`/`addApplication` are exported from exactly one module
- **Level:** policy

### TST-012 — No user-controlled text reaches a raw-HTML sink

- **Validates:** DES-001 invariant (b), security pass RVW-004
- **Enforces:** `react/no-danger` at error level (ESLint) and no `innerHTML` / `eval` in `src/`
- **Scenario:** lint + static grep
- **Given:** the source tree and `eslint.config.js`
- **When:** lint runs and `dangerouslySetInnerHTML|innerHTML|eval(` is grepped
- **Then:** lint reports zero `react/no-danger` violations; the grep finds no occurrences in `src/`
- **Level:** policy

### TST-013 — The built app has no server tier and no third-party runtime origin

- **Validates:** REQ-003 (AC3), DEC-003
- **Enforces:** no `express` / `sqlite` / `better-sqlite3` in `package.json` dependencies; no runtime `http(s)://` reference to a non-static origin in `dist/`
- **Scenario:** manifest + build-output scan
- **Given:** `package.json` and a completed `npm run build`
- **When:** dependencies and emitted assets are scanned
- **Then:** none of those packages appear; no CDN/analytics URL appears in the bundle
- **Level:** policy

## Performance Tests

### TST-014 — List and counts render under 200 ms with 500 applications

- **Validates:** REQ-101
- **Component:** list + count render path
- **Scenario:** inject a 500-application fixture, render the list and compute the chips
- **Given:** 500 applications spread across the four statuses
- **When:** the render path runs (in-memory — page load is measured from sprint 2, TASK-005)
- **Then:** **two instruments, deliberately separated** (corrected 2026-12-10 after the test failed — see the note below).
  - **jsdom proxy (implemented):** `countByStatus` over 500 entries under 50 ms, and render time scaling roughly linearly from 125 to 500 rows (ratio < 8; quadratic would be ~16). Measured: counts 0.09 ms; render 167.9 ms at 125 rows vs 329.6 ms at 500 rows (1.96×) — jsdom cost is dominated by ~114 ms fixed per-render overhead plus ~0.43 ms/row.
  - **Chrome (owed, not measured):** the actual median-of-5 under 200 ms in Chrome stable on the development machine, recorded as evidence at the day-5 review. **REQ-101 is NOT verified until that number exists** — jsdom has no layout or paint and cannot decide a browser frame budget.
- **Edge cases:** record the measured values as evidence; if the browser number fails, the count derivation (DES-003) is the suspect, not the fixture. Do **not** raise the 200 ms target to make the jsdom number pass.
- **Level:** performance

## Build Smoke (part of TASK-001 acceptance, recorded for completeness)

### TST-015 — The project installs, builds and emits subpath-relative assets

- **Validates:** REQ-003 (AC1, AC2)
- **Components:** scaffold + `vite.config.ts` base `/miniproject/`
- **Scenario:** clean install and production build
- **Setup:** Node 20+ / npm 9+; `npm ci`
- **Steps:**
  1. `npm ci` exits 0 (lockfile committed — DEC-008).
  2. `npm run build` exits 0.
  3. `dist/index.html` references assets under `/miniproject/` and contains no root-absolute `/assets/...`.
- **Expected:** build readiness only — publishing itself is TASK-007 (sprint 2)
- **Level:** integration

## Test Data

- **Unit fixtures:** plain objects built inline (`{ id, company, role, status }`); no fixture files, no shared mutable state.
- **Large fixture:** 500 applications generated deterministically by index (so a failure is reproducible), statuses cycled through `STATUS_ORDER`.
- **Refusal fixtures:** the card's own examples — `"Acme"/"Trainer"` (accept), `""/"Trainer"` (refuse), plus whitespace-only and 80/81-character boundaries.
- **No real personal data** (INT-001): company names are invented (`Acme`, `Globex`, `Initech`, `Umbrella`).
- **Sprint 2 addition:** a `jobtrack.v1.applications` storage fixture, including a deliberately corrupt entry and an unknown status, to exercise the DEC-008 read-validation contract.

## Tests added at FIX (review RVW-094 / RVW-045)

_Three behaviours were implemented and tested during PRODUCE but carried no TST id, so — by the strategy's own rule — they were invisible to `--run TST-NNN` and to any reader drawing "TST-010 passed" from a run. They are specified here retroactively; the implementations already exist (or are renamed at FIX to carry these ids)._

### TST-016 — An accepted submission clears both fields and announces the result

- **Validates:** REQ-001 (AC1, AC7)
- **Components:** `App` → `ApplicationForm`
- **Scenario:** fill both fields, submit, observe the form and the announcement
- **Given:** an empty form
- **When:** "Acme"/"Trainer" is submitted
- **Then:** both inputs are empty, no error is shown, and a polite live region (`role="status"`) announces the acceptance
- **Level:** integration

### TST-017 — The role branch refuses symmetrically to the company branch

- **Validates:** REQ-001 (AC3, AC4, AC5)
- **Components:** `App` → `ApplicationForm`
- **Scenario:** the same three refusal cases, with the offending field being Role
- **Given:** role `""`, then `"   "`, then 81 characters; company always valid
- **When:** each is submitted
- **Then:** each is refused with the Role-specific message under the Role field, values preserved, no row added
- **Level:** integration

### TST-018 — Labels and hint state the contract before the user fails

- **Validates:** REQ-001 (AC5)
- **Components:** `ApplicationForm`
- **Scenario:** the discoverable form contract (preview RVW-010)
- **Given:** the rendered form
- **When:** the user inspects the fields before typing
- **Then:** both labels carry `(required)`, a visible "up to 80 characters" hint is shown, no `maxLength` attribute is present, and `aria-required="true"` is set on both inputs
- **Level:** integration
