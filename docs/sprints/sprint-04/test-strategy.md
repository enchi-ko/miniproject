---
gse:
  type: test
  sprint: 4
  branch: gse/sprint-04/integration
  traces:
    derives_from: [PLN-003]
    implements: [REQ-003, REQ-004, REQ-005, REQ-101, REQ-102]
    decided_by: [DEC-008, DEC-010, DEC-011, DEC-013, DEC-015]
  status: seeded
  carried_from: 3
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Test Definitions — Sprint 4

> **Carried over from sprint 3** by `/gse:compound` Step 4.5 — Sprint Consolidation. Only the
> `## Test Strategy` and `## Test Data` sections are carried: TST definitions stay in the sprint
> where they were written (`TST-001..018` sprint 1, `TST-019..039` sprint 2, `TST-040..052` sprint 3).
> Sprint 4 has not worked on this file yet: `status: seeded`. The first activity that edits it
> (expected: `/gse:tests`) sets `status: draft` and keeps `carried_from: 3`.
>
> **The next free TST id is `TST-053`.**
>
> **Updated in place during this carry-over, from the delivered state** (recorded in
> `docs/sprints/sprint-03/alignment.md`): the CI bullet below says what CI now proves and what it
> does not (the fail-on-skip guard is withdrawn, `TASK-017`); the two register gaps sprint 3
> reconciled (`RVW-145`, `RVW-159`) are closed as wording, not silently dropped; and `TST-051`
> is listed as **declared and never written** — an owed measurement, not a covered one.

## Test Strategy

- **Domain:** web (client-only SPA; rules in `src/domain/applications.ts`, storage in `src/storage.ts`, workflow policy in `src/policy.test.ts`)
- **Pyramid target:** Unit 50% / Integration 35% / Policy 10% / Performance 5% / E2E 0% (deferred three times now, explicitly — see *Alternative considered*)
- **Coverage target:** 60% (unchanged since sprint-1 FIX; the floor is enforced in `vite.config.ts` and, since sprint 3, in CI)
- **Framework:** Vitest 4 + jsdom + Testing Library; `node:fs` for build/policy assertions
- **Rationale:**
  1. **Domain:** every rule that can be wrong is either a pure function or a boundary module. Sprint 3 added no rule — it added a *contract* over the existing boundary (envelope, quarantine, split reset, cross-tab), and all four are exercisable against a real `localStorage` in jsdom without a browser.
  2. **Risks:** the trust boundary is the read path (DEC-008, extended by DES-010's own-property envelope rule), and the second risk is **whether a check actually ran** — RVW-143's vacuous skip, RVW-191's unmeasured premise and RVW-198's text-only guard are the three specimens. Both classes are addressable without a browser: the first against `load()`, the second by mutation.
  3. **must-REQ priorities:** `REQ-004`, `REQ-005` and now `REQ-102` are Must. Sprint 3's four new acceptance criteria (AC11–AC14) each map to at least one TST and are traced both ways; `REQ-102`'s target ("zero silent losses") is satisfied by AC12–AC14 **except** its manual two-tab scenario, which no test can cover in one jsdom realm.
- **Alternative considered:** *add Playwright for CSP enforcement, real reload and two-tab behaviour* — the only facts a browser adds. **Now:** 0.5–1 pt and a ~100 MB browser download against a 3-point sprint with no reserve (**sprint 4 is `TASK-012` at 3 points, the whole envelope**, per `plan-summary.md` §Risks). **3 months:** automated evidence for DEC-010 and for REQ-102's fourth scenario instead of a manual pass per release. **1 year:** the layer pays for itself the first time a UI regression escapes jsdom. **Re-decided at sprint 3, not inherited** (the sprint-2 file asked for that): three reasons held — the risk was in `load()`/`save()` semantics, the budget was 3/3 with `remediation: 0`, and the two browser-only facts were covered by campaign (`TCP-003`, driven over CDP with no new dependency). **Sprint 4 re-decides again**: `REQ-102`'s two-tab scenario is the strongest remaining argument for it, and the honest cheap alternative is a recorded *manual* two-tab pass owned by a test TASK — not a new runtime dependency inside an envelope with no reserve.
- **Revisit when:** the first UI regression jsdom misses, the first CSP violation is suspected, `REQ-102`'s two-tab scenario is scheduled, or a sprint has a reserve to spend. `TASK-008` (pool) is the adjacent performance debt; `TASK-017` (pool) is the CI evidence debt.
- **CI (changed in sprint 3, delivered):** `.github/workflows/ci.yml` runs install → **build → assert `dist/` → test with coverage → lockfile drift → origin scan**, fails on lockfile drift and on any third-party origin in the emitted bundle, scopes permissions per job, gates deploy to `main`, and pins actions by SHA with dependabot rotation. **What it proves:** a build precedes the suite and a missing artefact fails with a diagnosis. **What it does not prove (`TASK-017`, open):** that the built-output specs *ran* — on two consecutive runs the shell saw `dist/index.html` while vitest reported it missing at the same path, and neither exported flag reached the spec. The "fail if any test skipped" guard was **withdrawn** rather than shipped unproven. A green CI badge therefore means "the suite exited 0", not "every test executed".
- **Browser layer — re-decided, not inherited (the carried file asked for this):** **no Playwright this sprint.** (1) `REQ-006` (deadlines) adds a field, a list marker and a Notification-API path, all of which jsdom exercises with a stubbed `Notification` and a real `localStorage`; (2) the budget is `TASK-012` at 3 points with no reserve, so a browser layer would have to displace the only feature in the sprint; (3) the two facts a browser alone can prove — reload persistence and CSP enforcement on the deployed page — are covered by campaign (`TCP-003`). **Revisit when** the first UI regression jsdom misses, the first CSP violation is suspected, `REQ-102`'s two-tab pass is scheduled, or a sprint has a reserve.
- **Honest residual:** *CSP enforcement is verified by campaign, not by an automated pipeline.* `TST-037` asserts the emitted policy and its ordering in `dist/index.html`; it does **not** prove the app runs *under* the policy, and it **skips when `dist/` is absent** (`RVW-143`, mitigated inside CI but not proven — `TASK-017`), and it is satisfied by any `dist/` left on disk (`RVW-184`). Stated here so no reader mistakes `TST-036`/`TST-037`/`TST-050` for proof that the app **works under** the policy or that the pipeline executed them.
- **Owed, not covered (carried explicitly):** `TST-051` — the Chrome page-load measurement `REQ-101` needs (parse, validate, dedupe, cap 500 stored entries, first paint; median of 5 runs, written into `localStorage` rather than injected past `load()`). **Declared in sprint 3, never written**; it resolves to no file under `src/`. Owned by `TASK-008` (pool). Until it runs, `REQ-101` stays **unverified** and the jsdom proxy (`TST-014`, 341.5 ms) is not evidence either way.
- **Register gaps — closed at sprint 3, recorded so they stay closed:** `RVW-145` (the strategy's wording said keyboard activation was integration-verified while `TST-031` declines to fire key events) is reconciled in the wording; `RVW-159` (a hover test with no id, pinning JS `mouseenter` state instead of CSS `:hover`) now carries `TST-052` and states its jsdom limitation in its own docblock. **New, recorded here:** `TST-052` declares **no** `Validates:` REQ, so it is a register entry with no requirement link — harmless as a visual-grammar check, untraceable as coverage (see `alignment.md`).
- **Test-quality debt to schedule (no owner in the pool):** `RVW-197` — `TST-047` proves "the listener never writes" by byte equality with no `save` spy, and has no failed-save → foreign-write → reload case. A spy plus one case is ~0.2 pt. Named here so sprint 4's TESTS does not re-inherit it silently.

## Test Data

- **Storage fixtures:** written directly to jsdom's `localStorage` under `jobtrack.v1.applications` — invalid JSON; a payload newer than `CURRENT_VERSION`; each of the six malformed-envelope shapes (`v: "2"`, `2.5`, `-1`, `1e9`, `null`, absent; `applications` not an array; an own `__proto__` key that must be ignored rather than fatal); one unknown status; all-invalid; empty/duplicate/over-long `id`; field-boundary cases; 500-junk-then-10-valid and the reverse; 501 valid; a 700-entry store; and (sprint 3) a quarantine key already holding a **different** payload.
- **Quota stub:** replace `setItem` with a function throwing `DOMException('quota', 'QuotaExceededError')`; a second stub throws a generic `SecurityError` for the `unavailable` branch; a third throws **only for the quarantine key**, which is the blocked-session case (`reason: 'unreadable'`).
- **Reset fixtures:** the app key plus a sibling key (`otherproject.data`) that must survive, and (sprint 3) a quarantine key that `?reset` must keep and `?reset=all` must clear.
- **Cross-tab fixtures:** two mounted `App` instances over one jsdom `localStorage`, with a manually dispatched `storage` event (including `newValue: null` for a reset in the other tab). **One realm** — this models the event, not the browser.
- **Notification stub (sprint 4, for `REQ-006`):** a `Notification` double that records `requestPermission` and constructor calls and can be denied, absent, or throwing. Never request the real permission in a test.
- **No real personal data** (INT-001): invented companies only.
- **Reused from earlier sprints:** the 500-application performance fixture, the status-distribution generator, and the live-URL campaign harness (`TCP-002`, `TCP-003`): headless Chromium over CDP against the production build, inputs set through the native `value` setter plus a dispatched `input` event so React's own validation runs. No new dependency.
