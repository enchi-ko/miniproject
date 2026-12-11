---
gse:
  type: test
  sprint: 3
  branch: gse/sprint-03/integration
  traces:
    derives_from: [PLN-002]
    implements: [REQ-003, REQ-004, REQ-005, REQ-101]
    decided_by: [DEC-008, DEC-010, DEC-011]
  status: seeded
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
- **CI:** still none (`TASK-009` in the pool). All levels run locally via `/gse:tests --run`.
- **Honest residual:** *CSP enforcement is verified by campaign, not by an automated pipeline.* `TST-037` asserts the emitted policy and its ordering in `dist/index.html`; it does **not** prove the app runs *under* the policy, and it **skips when `dist/` is absent** (`RVW-143`), and it is satisfied by any `dist/` left on disk (`RVW-184`). Stated here so no reader mistakes `TST-036` or `TST-037` for proof that the app **works under** the policy, and so the two skipped-vs-ran defects are carried rather than laundered.
- **Known register gaps carried from sprint 2** (`RVW-145`, `RVW-159`): the strategy-level wording of REQ-004 AC6 says keyboard activation is integration-verified while `TST-031` declines to fire key events (native `<button>` behaviour), and one test pins JS `mouseenter` state instead of CSS `:hover` and carries no TST id. Sprint 3 TESTS should reconcile both when it next touches the register.

## Test Data

- **Storage fixtures:** written directly to jsdom's `localStorage` under `jobtrack.v1.applications` — invalid JSON, one unknown status, all-invalid, empty/duplicate/over-long `id`, field-boundary cases, 500-junk-then-10-valid and the reverse, 501 valid, and (new in sprint 3, for `RVW-183`) a 700-entry store.
- **Quota stub:** replace `setItem` with a function throwing `DOMException('quota', 'QuotaExceededError')`; a second stub throws a generic `SecurityError` for the `unavailable` branch. Sprint 2 added a third path: a write above the 500-entry cap returns `reason: 'cap'` without touching the store (`DEC-013`).
- **Reset fixture:** the app key plus a sibling key (`otherproject.data`) that must survive.
- **No real personal data** (INT-001): invented companies only.
- **Reused from sprint 1:** the 500-application performance fixture and the status-distribution generator.
- **Live-URL campaign fixtures (`TCP-002`, `TCP-003`):** headless Chromium driven over CDP against the production build and against `https://enchi-ko.github.io/miniproject/`; inputs set through the native `value` setter plus a dispatched `input` event so React's own validation runs. No new dependency.
