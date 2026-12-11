---
gse:
  type: test
  sprint: 3
  branch: gse/sprint-03/integration
  traces:
    derives_from: [PLN-002]
    implements: [REQ-003, REQ-004, REQ-005, REQ-101]
    decided_by: [DEC-008, DEC-010, DEC-011]
  status: approved
  carried_from: 2
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Test Definitions — Sprint 3

> **Carried over from sprint 2** by `/gse:compound` Step 4.5 — Sprint Consolidation. Only the
> `## Test Strategy` and `## Test Data` sections are carried: TST definitions stay in the sprint
> where they were written (`TST-001..018` in sprint 1, `TST-019..039` in sprint 2). Sprint 3 has not
> worked on this file yet: `status: seeded`. The first activity that edits it (expected:
> `/gse:tests`) sets `status: draft` and keeps `carried_from: 2`.
>
> The next free TST id is **`TST-040`**.

## Test Strategy

- **Domain:** web (client-only SPA; logic in `src/domain/applications.ts`, storage in `src/storage.ts`)
- **Pyramid target:** Unit 50% / Integration 35% / Policy 10% / Performance 5% / E2E 0% (deferred twice, explicitly)
- **Coverage target:** 60% (unchanged; thresholds enforced since sprint-1 FIX)
- **Framework:** Vitest 4 + jsdom + Testing Library; `node:fs` for the build/policy assertions
- **Rationale:**
  1. **Domain:** the sprint adds one pure rule set (the transition table, `advanceApplication`) and one boundary module (`storage.ts`) — as of sprint 2 both are delivered and unit-testable, and the UI wiring is integration-testable. Nothing here needs a browser to be *correct*.
  2. **Risks:** the two Gate-tier risks are the untrusted read path (DEC-008: a tampered blob must not blank the list or double-advance a row) and the CSP's **placement** (DEC-010: a policy injected after the governed content enforces nothing). Both are testable without a browser — the first against `load()`, the second against `dist/index.html` ordering.
  3. **must-REQ priorities:** REQ-004 and REQ-005 are both `must`; every one of their 17 acceptance criteria maps to at least one TST, and the two carry `implemented_by` links both ways.
- **Alternative considered:** *add Playwright for the CSP and reload path* — the only things a browser adds are real CSP enforcement (jsdom does not apply a policy) and true navigation-reload. **Now:** 0.5–1 pt and a ~100 MB browser download against a 3-point sprint. **3 months:** automated evidence for DEC-010 rather than a manual check per release. **1 year:** the layer would pay for itself the first time a UI regression escapes jsdom. Not taken in sprint 2 — the manual browser check at the published URL covered the same two facts as campaign evidence (`TCP-002`, then `TCP-003`, which drove the deployed page over CDP with no new dependency). **The Playwright cost/benefit therefore stands unresolved, and sprint 3 TESTS should re-decide it rather than inherit it silently.**
- **Revisit when:** the first UI regression jsdom misses, or the first time a CSP violation is suspected. `TASK-008` (pool) is the adjacent performance-measurement debt; `TASK-009` (pool) is the CI gap that makes every level below conditional on a human.
- **CI (changed in sprint 3):** `TASK-009` is **in this sprint**. The workflow runs install → **build → test** (so the built-output specs execute instead of calling `context.skip()`), fails on lockfile drift, scans every emitted file for third-party origins, and deploys only from `main`. This closes the "every level is conditional on a human" gap: after this sprint, the unit/integration/policy levels run on every push.
- **Browser layer — re-decided, not inherited (the carried file asked for this):** **no Playwright this sprint.** Three reasons from this project: (1) the sprint's risk is in `load()`/`save()` semantics, which jsdom exercises with *real* `localStorage` — a browser adds navigation realism, not contract coverage; (2) the budget is 3/3 with `remediation: 0`, so a 0.5–1 pt browser layer would have to displace the storage contract or the CI that makes every other level automatic; (3) the two facts a browser alone can prove — reload persistence and CSP enforcement on the deployed page — are already covered by campaign (`TCP-003`, driven over CDP with no new dependency), so the marginal gain is automation convenience, not new evidence. **Revisit when:** the first UI regression jsdom misses, the first CSP violation is suspected, or a sprint has a reserve to spend.
- **Honest residual:** *CSP enforcement is verified by campaign, not by an automated pipeline.* `TST-037` asserts the emitted policy and its ordering in `dist/index.html`; it does **not** prove the app runs *under* the policy, and it **skips when `dist/` is absent** (`RVW-143`), and it is satisfied by any `dist/` left on disk (`RVW-184`). Stated here so no reader mistakes `TST-036` or `TST-037` for proof that the app **works under** the policy, and so the two skipped-vs-ran defects are carried rather than laundered.
- **Known register gaps carried from sprint 2** (`RVW-145`, `RVW-159`): the strategy-level wording of REQ-004 AC6 says keyboard activation is integration-verified while `TST-031` declines to fire key events (native `<button>` behaviour), and one test pins JS `mouseenter` state instead of CSS `:hover` and carries no TST id. Sprint 3 TESTS should reconcile both when it next touches the register.

## Test Data

- **Storage fixtures:** written directly to jsdom's `localStorage` under `jobtrack.v1.applications` — invalid JSON, one unknown status, all-invalid, empty/duplicate/over-long `id`, field-boundary cases, 500-junk-then-10-valid and the reverse, 501 valid, and (new in sprint 3, for `RVW-183`) a 700-entry store.
- **Quota stub:** replace `setItem` with a function throwing `DOMException('quota', 'QuotaExceededError')`; a second stub throws a generic `SecurityError` for the `unavailable` branch. Sprint 2 added a third path: a write above the 500-entry cap returns `reason: 'cap'` without touching the store (`DEC-013`).
- **Reset fixture:** the app key plus a sibling key (`otherproject.data`) that must survive.
- **No real personal data** (INT-001): invented companies only.
- **Reused from sprint 1:** the 500-application performance fixture and the status-distribution generator.
- **Live-URL campaign fixtures (`TCP-002`, `TCP-003`):** headless Chromium driven over CDP against the production build and against `https://enchi-ko.github.io/miniproject/`; inputs set through the native `value` setter plus a dispatched `input` event so React's own validation runs. No new dependency.

## Validation Tests (sprint 3)

Derived from the **changed** REQs only. Each TST validates one acceptance criterion of
`REQ-005` AC11–AC14 or `REQ-003` AC5, and `REQ-102` in aggregate.

### TST-040 — A v1 payload migrates and still loads
- **Validates:** REQ-005 (AC11) · **Enforces:** DES-010 · **Level:** unit
- **Given:** the stored value is a bare array (sprint 2's shape, `v` absent)
- **When:** `load()` runs
- **Then:** every entry is returned, classified as `v: 1`, and a following `save()` writes the `v: 2` envelope

### TST-041 — A payload newer than the code is unreadable and is not overwritten
- **Validates:** REQ-005 (AC11) · **Enforces:** DES-010 · **Level:** unit
- **Given:** a payload with `v` greater than `CURRENT_VERSION`
- **When:** `load()` runs and then a write is attempted
- **Then:** the result is `notice: 'unreadable'`, the stored value is byte-identical to what it was, and the write does not happen

### TST-042 — A malformed envelope is unreadable, not empty
- **Validates:** REQ-005 (AC11) · **Enforces:** DES-010 (trust input) · **Level:** unit
- **Given:** each of `v: "2"`, `v: 2.5`, `v: -1`, `v: 1e9`, `v: null`, `v` absent, `applications` not an array, and an envelope carrying an own `__proto__` key
- **When:** `load()` runs
- **Then:** each case is classified `unreadable` (never "empty", never coerced) and no entry is rendered from a payload whose contract is unknown — **except** an unknown extra key inside a valid envelope (an own `__proto__`), which is **ignored** and must leave `Object.prototype` clean while the valid entries still load (DES-010's forward-compatibility rule wins over the stricter reading; this sentence was corrected at TASK-014 closure)

### TST-043 — The quarantine is written once and never overwritten
- **Validates:** REQ-005 (AC12) · **Enforces:** DES-011 · **Level:** unit
- **Given:** an unreadable payload, a successful quarantine copy, and then a **second** unreadable payload
- **When:** `load()` runs again
- **Then:** the quarantine key still holds the **first** bytes; the second payload does not replace it

### TST-044 — A failed quarantine blocks writes instead of destroying the payload
- **Validates:** REQ-005 (AC12) · **Enforces:** DES-011/DES-012 · **Level:** unit
- **Given:** `setItem` throws only for the quarantine key (quota)
- **When:** an application is added
- **Then:** `save()` returns `{ ok: false, reason: 'unreadable' }`, the original payload is untouched, and no row is persisted

### TST-045 — The unreadable notice survives an unrelated save and clears only on acknowledgement
- **Validates:** REQ-005 (AC12) · **Enforces:** DES-012 · **Level:** integration
- **Given:** the app loaded an unreadable payload and showed the notice
- **When:** an application is added successfully (the write succeeds because the quarantine exists)
- **Then:** the notice is **still rendered**; it disappears only when she dismisses it, and the dismissal names the quarantine key

### TST-046 — Loading more entries than the cap announces the loss
- **Validates:** REQ-005 (AC13), REQ-102 · **Enforces:** DES-012 · **Level:** integration
- **Given:** a store holding 700 valid entries
- **When:** the app loads
- **Then:** 500 rows render, the notice states the retained and discarded counts, and a write is refused with `reason: 'cap'` leaving the payload unchanged

### TST-047 — A foreign write surfaces a reload prompt and never causes a write
- **Validates:** REQ-005 (AC14), REQ-102 · **Enforces:** DES-013 · **Level:** integration
- **Given:** two mounted instances over one store, the second holding a stale array
- **When:** the first writes
- **Then:** the second renders "changed in another tab — reload", it does **not** call `save()`, and no loop of writes occurs

### TST-048 — A reset in another tab is an event, not "no change"
- **Validates:** REQ-005 (AC14) · **Enforces:** DES-013 · **Level:** unit
- **Given:** a `storage` event whose `newValue` is `null`
- **When:** the listener handles it
- **Then:** the tab re-reads, shows the empty state, and names the reset — it does not ignore the event

### TST-049 — `?reset` keeps the quarantine; `?reset=all` clears both
- **Validates:** REQ-005 (AC12) · **Enforces:** DES-011 · **Level:** unit
- **Given:** a store holding a primary payload plus a quarantine value
- **When:** `?reset` runs, then `?reset=all` runs
- **Then:** after `?reset` the quarantine is intact; after `?reset=all` both keys are gone; a sibling project's key survives both

## Policy Tests (sprint 3)

> **Attribution note (TASK-014 closure):** TST-050 belongs to **TASK-009** (the CI workflow) and TST-051 to **TASK-008/TASK-013** (Chrome measurement). They are declared here because they are this sprint's register entries, but writing them inside TASK-014 would leave permanent red or unrunnable tests for undelivered work. TASK-014 implemented TST-040–049 and TST-052; the two below stay owed by their own tasks.

### TST-050 — The CI workflow enforces the delivery contract
- **Validates:** REQ-003 (AC5) · **Enforces:** DES-014 · **Level:** policy
- **Given:** `.github/workflows/`
- **When:** the workflow files are read
- **Then:** the build job runs `npm ci`, then `npm run build`, **then** the suite (build precedes test); `pages: write` and `id-token: write` appear only on the deploy job; deploy is gated to `refs/heads/main`; every action reference is a 40-character SHA with a version comment; and the origin scan covers every file under `dist/`, not only `index.html`

## Performance Tests (sprint 3)

> **Implementation status (recorded at sprint-3 COMPOUND):** TST-051 is **declared and not
> implemented**. It belongs to TASK-008/TASK-013, and no test resolves the id today. It is kept here
> because deleting a declared check would hide the gap; the register says "owed", not "covered". The
> deterministic declared-vs-implemented check did not flag it because it only greps `src/` for
> `TST-NNN` and this one never appears there.

### TST-051 — Page load stays fast with 500 stored entries
- **Validates:** REQ-101 (measurement case 2: the page-load path) · **Level:** performance
- **Given:** `localStorage` seeded with 500 valid entries
- **When:** the app mounts in Chrome and the first paint of rows plus chips completes
- **Then:** the median of 5 runs is recorded as evidence — **not estimated**, and **not** measured by injecting an array past `load()`, because parse/validate/dedupe/cap is the cost under test. This test can only run in a browser; the jsdom proxy (`TST-014`) stays as the relative guard.

## Register reconciliation carried into this sprint (RVW-145, RVW-159)

- **REQ-004 AC6:** the strategy now says what the test does — "reachable by Tab, native `<button>` so platform Enter/Space apply, visible focus ring, accessible name" — instead of implying a fired key event. The Enter/Space fact belongs to the browser campaign (TST-050 covers CI, not this); it is **not** claimed at integration level after this revision.
- **The hover-state test** (`AdvanceStatus.test.tsx` "two visual grammars") gains the id **TST-052** at PRODUCE and its docblock will state the jsdom limitation (it pins state, not CSS `:hover`), so the register stops carrying an untagged test.

## CI trigger map (sprint 3)

| Level | Local | On push (after TASK-009) |
|---|---|---|
| unit / integration | `npm test` | yes, after a build |
| policy (TST-037/050) | yes, **only with `dist/` built** | yes — build precedes test |
| performance (TST-051) | manual, Chrome | no (needs a browser) |
| live-URL (TCP) | manual campaign | no |
