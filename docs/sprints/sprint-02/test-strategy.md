---
gse:
  type: test
  sprint: 2
  branch: gse/sprint-02/integration
  traces:
    derives_from: [PLN-002]
    implements: [REQ-004, REQ-005, DES-006, DES-007, DES-008, DES-009]
    decided_by: [DEC-005, DEC-008, DEC-010, DEC-011]
  status: draft
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Test Definitions — Sprint 2

## Test Strategy

- **Domain:** web (client-only SPA; logic in `src/domain/applications.ts`, storage in a new `src/storage.ts`)
- **Pyramid target:** Unit 50% / Integration 35% / Policy 10% / Performance 5% / E2E 0% (deferred again, explicitly)
- **Coverage target:** 60% (unchanged; thresholds enforced since sprint-1 FIX)
- **Framework:** Vitest 4 + jsdom + Testing Library; `node:fs` for the build/policy assertions
- **Rationale:**
  1. **Domain:** the sprint adds one pure rule set (the transition table, `advanceApplication`) and one boundary module (`storage.ts`). Both are unit-testable; the UI wiring is integration-testable. Nothing here needs a browser to be *correct*.
  2. **Risks:** the two Gate-tier risks are the untrusted read path (DEC-008: a tampered blob must not blank the list or double-advance a row) and the CSP's **placement** (DEC-010: a policy injected after the governed content enforces nothing). Both are testable without a browser — the first against `load()`, the second against `dist/index.html` ordering.
  3. **must-REQ priorities:** REQ-004 and REQ-005 are both `must`; every one of their 17 acceptance criteria maps to at least one TST below, and the two carry `implemented_by` links both ways.
- **Alternative considered:** *add Playwright for the CSP and reload path* — the only things a browser adds are real CSP enforcement (jsdom does not apply a policy) and true navigation-reload. **Now:** 0.5–1 pt and a ~100 MB browser download against a 3-point sprint. **3 months:** automated evidence for DEC-010 rather than a manual check per release. **1 year:** the layer would pay for itself the first time a UI regression escapes jsdom. Not taken — the manual browser check at the published URL (TASK-007's acceptance) covers the same two facts, recorded as campaign evidence.
- **Revisit when:** the first UI regression jsdom misses, or the first time a CSP violation is suspected. `TASK-008` (pool) is the adjacent performance-measurement debt.
- **CI:** still none (TASK-009 in the pool). All levels run locally via `/gse:tests --run`.
- **Honest residual:** *CSP enforcement is verified manually at the published URL, not automatically.* Stated here so no reader mistakes `TST-036` for proof that the app **works under** the policy.

**Test-driven mode:** `testing.strategy: auto` → **ATDD** for TASK-004 and TASK-005 (both code tasks tracing a REQ with Given/When/Then). TASK-007 is config/infra and has no ATDD cycle; its acceptance is the live-URL check recorded as a campaign.

## Unit Tests

### TST-019 — `nextStatus` implements exactly the four transitions

- **Validates:** REQ-004 (AC2)
- **Component:** `domain/applications.ts` — `nextStatus`
- **Given:** each of the four statuses
- **When:** `nextStatus` is called
- **Then:** `pending→applied`, `applied→interview`, `interview→offer`, `offer→null`, and no other mapping exists
- **Edge cases:** the function is total — no input throws, no input returns an untested value
- **Level:** unit

### TST-020 — `advanceApplication` changes at most one entry, the first match

- **Validates:** REQ-004 (AC4), DEC-011, RVW-116
- **Component:** `advanceApplication`
- **Given:** a list with 3 applications, one targeted by id
- **When:** `advanceApplication(list, id)` is called
- **Then:** exactly one entry changes; the others are deep-equal to before, in the same order
- **Edge cases:** unknown id → unchanged copy; entry at `offer` → unchanged (idempotent); a list containing **two entries with the same id** → only the **first** advances (a `map` implementation that advances both must fail this)
- **Level:** unit

### TST-021 — An unreadable payload degrades to the empty state

- **Validates:** REQ-005 (AC2)
- **Component:** `storage.load()`
- **Given:** `localStorage` holding `"not json{"`, and separately `"null"`, `"{}"` and `"\u0000"`
- **When:** `load()` runs
- **Then:** it returns `[]` and throws nothing
- **Level:** unit

### TST-022 — One entry with an unknown status is dropped; the valid ones survive

- **Validates:** REQ-005 (AC3), DEC-008
- **Component:** `storage.load()`
- **Given:** a payload of N valid entries plus one with `status: "hired"` (and separately `"__proto__"`)
- **When:** `load()` runs
- **Then:** the invalid entry is absent, the N valid are present in order, and `countByStatus` over the result accounts for exactly N
- **Edge cases (RVW-134):** a payload with an **own `__proto__` key** — `{"__proto__":{"polluted":true},"id":"a","company":"Acme","role":"Trainer","status":"pending"}` — must leave `Object.prototype` unpolluted and surface the entry with exactly the four contract fields. The static scan in TST-038 cannot catch spread-into-defaults, so the behaviour must be asserted here
- **Level:** unit

### TST-023 — A payload where every entry is invalid yields an empty state

- **Validates:** REQ-005 (AC4)
- **Component:** `storage.load()`
- **Given:** 5 entries each violating a different rule
- **When:** `load()` runs
- **Then:** `[]`, no exception
- **Level:** unit

### TST-024 — The field rules are re-applied on read

- **Validates:** REQ-005 (AC5), REQ-001 (AC5)
- **Component:** `storage.load()` over `validateDraft`'s predicate
- **Given:** entries with `company: ""`, `"   "`, and one of 81 UTF-16 code units; plus the **`role` branch** of the same three cases, plus `company: "  Acme  "` (must return trimmed as `"Acme"` — no untrimmed value escapes)
- **When:** `load()` runs
- **Then:** each is dropped; an entry at exactly 80 code units is kept
- **Level:** unit

### TST-025 — `id` must be a non-empty unique string of ≤ 64 characters

- **Validates:** REQ-005 (AC6), DEC-011
- **Component:** `storage.load()`
- **Given:** payloads with an empty id, a duplicate id, a 65-character id, and an id containing a control character
- **When:** `load()` runs
- **Then:** each offending entry is dropped; on a duplicate the **first** is kept and later ones dropped
- **Level:** unit

### TST-026 — The cap keeps the first 500 *valid* entries, in both orderings

- **Validates:** REQ-005 (AC7), RVW-110
- **Component:** `storage.load()`
- **Given:** (a) 500 junk entries followed by 10 valid; (b) 10 valid followed by 500 junk; (c) 501 valid
- **When:** `load()` runs
- **Then:** (a) 10 survive, (b) 10 survive, (c) exactly 500 survive **and they are the first 500** — assert the first valid `id` is present and the 501st is absent, so a keep-the-last-500 implementation fails. Capping before validation fails (a) outright, which is the defect RVW-110 caught
- **Edge cases (deterministic, no wall-clock):** 999 junk + 1 valid → 1 rendered; `RAW_SCAN_LIMIT` (1000) junk + 1 valid → **0 rendered**, which pins both the bound's value and its position relative to validation
- **Level:** unit

### TST-027 — A failed save is returned, never thrown

- **Validates:** REQ-005 (AC9)
- **Component:** `storage.save()`
- **Given:** a `setItem` stub throwing `DOMException('…', 'QuotaExceededError')`, then one throwing a generic `SecurityError`
- **When:** `save(list)` runs
- **Then:** `{ok:false, reason:'quota'}` and `{ok:false, reason:'unavailable'}` respectively; nothing throws
- **Edge cases:** the `window.localStorage` **getter** itself throws. Mechanism must be named: install the throwing getter, `vi.resetModules()`, then `await import('../storage')`, and assert `load()` → `[]` / `save()` → `unavailable`. A static ESM import would prove nothing about import time (RVW-139)
- **Level:** unit

### TST-028 — `?reset` removes only this app's key, once

- **Validates:** REQ-005 (AC10), RVW-118
- **Component:** `storage.applyReset()` — the **single** home for the reset reader, called by `App` before the first `load()` (DES-007)
- **Given:** the key present plus a sibling key `otherproject.data`, and the URL with `?reset`
- **When:** the app loads
- **Then:** `jobtrack.v1.applications` is removed, `otherproject.data` is untouched, the parameter is stripped from the URL, and a second load does not re-clear
- **Edge cases:** URL without the parameter → nothing removed
- **Level:** unit

## Integration Tests

### TST-029 — Activating the control advances the row and the chips

- **Validates:** REQ-004 (AC1, AC5)
- **Given:** `App` rendered with **no seed prop**; 3 applications created **through the form** and one advanced via its control (this also discharges REQ-002 AC1's end-to-end debt, RVW-133)
- **When:** Acme's advance control is activated
- **Then:** Acme shows Applied; the chips read Pending 1 / Applied 2 / Interview 0 / Offer 0 / Total applications 3; **the two untouched rows keep their text, status and rendered position** (position is a render property, so only the integration level can assert it — RVW-132)
- **Level:** integration

### TST-030 — The full chain reaches Offer, and Offer exposes no control

- **Validates:** REQ-004 (AC3)
- **Given:** an application at Pending
- **When:** its control is activated three times
- **Then:** it reaches Offer; after that the row renders **no button** (assert the absence of an advance control and that the status text remains — REQ-002 AC3)
- **Level:** integration

### TST-031 — The control is keyboard-operable with an informative name

- **Validates:** REQ-004 (AC6)
- **Given:** the rendered list
- **When:** tabbing to a control and activating with Enter (and separately Space)
- **Then:** `document.activeElement` is the control, its accessible name contains the company and the target status, and a focus indicator is **observable in jsdom** — the component sets an inline `outline` on focus, asserted via `style.outline` (jsdom applies no `:focus-visible` cascade, so a stylesheet-only indicator would overclaim — RVW-135). Visual confirmation stays in the browser campaign
- **Level:** integration

### TST-032 — Focus lands on the row after Interview → Offer

- **Validates:** REQ-004 (AC7), RVW-126
- **Given:** an application at Interview, with its control focused
- **When:** the control is activated
- **Then:** the row (`li[tabindex="-1"]`) **is** `document.activeElement` — not `document.body` — and the row's inline focus `outline` is set (same jsdom mechanism as TST-031, RVW-135); visual confirmation in the browser campaign
- **Level:** integration

### TST-033 — Reload restores applications and statuses

- **Validates:** REQ-005 (AC1)
- **Given:** `App` rendered with **no seed prop**; 2 applications added, 1 advanced
- **When:** the component unmounts and a fresh `App` renders over the same `localStorage`
- **Then:** both applications are present with their exact statuses
- **Note:** this is a **labelled proxy** for a browser reload; the authoritative check is TASK-007's live-URL acceptance
- **Level:** integration

### TST-034 — An empty store renders the empty state

- **Validates:** REQ-005 (AC8)
- **Given:** `localStorage` empty
- **When:** `App` renders
- **Then:** five zero chips and the **full** neutral empty-state string "No applications to show — add one above." (exact match: a substring assertion would silently tolerate copy drift), no banner, no error
- **Level:** integration

### TST-035 — A failed save shows the banner and keeps the row

- **Validates:** REQ-005 (AC9), DES-008, RVW-119
- **Given:** a `setItem` stub that throws quota
- **When:** an application is added
- **Then:** the row is present, a `role="alert"` banner sits **between the chips and the list**, and its text names the cause, the consequence and that earlier data is intact
- **Edge cases (RVW-136):** a second failure re-announces; the banner clears after the next successful save; and a case where the `localStorage` getter throws → the **second** fixed string (the "blocking storage" copy) renders, with the row still present — the two strings pinned by preview RVW-122 must both be reachable
- **Level:** integration

### TST-036 — An advanced row is announced

- **Validates:** REQ-004 (AC1) — announcement behaviour is pinned by TASK-004 and preview RVW-124, not by AC1 itself
- **Given:** the live region from sprint 1
- **When:** an advance succeeds
- **Then:** the region contains "Acme advanced to Applied" and the new pending count
- **Level:** integration

### TST-039 — A dropped entry is absent from the rendered list and the counts

- **Validates:** REQ-005 (AC3) — the integration half
- **Given:** a payload of 3 valid entries plus one with `status: "hired"`
- **When:** `App` renders (no seed prop)
- **Then:** 3 rows render, the invalid entry is nowhere in the DOM, and the four chip counts plus Total account for exactly 3 (RVW-136: the unit half alone left the render path unasserted)
- **Level:** integration

## Policy Tests

### TST-037 — The built app carries a CSP placed before any script

- **Validates:** REQ-003 (AC3) · enforces DES-009 / DEC-010 (RVW-112)
- **Enforces:** a production-only meta CSP injected at build, **ordered before** Vite's module script
- **Given:** a completed `npm run build`
- **When:** `dist/index.html` is read
- **Then:** it contains `http-equiv="Content-Security-Policy"` whose directive set is **exactly** `default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; img-src 'self' data:` plus `style-src 'self'` **with no `'unsafe-inline'`** (whitespace-normalised comparison; if the implementation is forced to add the concession, that assertion fails and the amendment must be recorded — RVW-130), **and** `indexOf(csp) < indexOf('<script')` — presence alone is insufficient, because a policy after the governed content enforces nothing
- **Edge cases:** `dist/` absent → skip with a printed reason (as TST-013 does)
- **Level:** policy

### TST-038 — `storage.ts` obeys the DEC-008 mechanism rules

- **Validates:** REQ-003 (AC3) · enforces DEC-008, DEC-011
- **Enforces:** no `Object.assign`/spread-into-defaults of parsed data; no module-level `localStorage` reference
- **Given:** `src/storage.ts`
- **When:** statically scanned
- **Then:** neither pattern appears — the first prevents prototype pollution, the second prevents an import-time `SecurityError` blanking the page (RVW-117)
- **Level:** policy

## Test Data

- **Storage fixtures:** written directly to jsdom's `localStorage` under `jobtrack.v1.applications` — invalid JSON, one unknown status, all-invalid, empty/duplicate/over-long `id`, field-boundary cases, 500-junk-then-10-valid and the reverse, 501 valid.
- **Quota stub:** replace `setItem` with a function throwing `DOMException('quota', 'QuotaExceededError')`; a second stub throws a generic `SecurityError` for the `unavailable` branch.
- **Reset fixture:** the app key plus a sibling key (`otherproject.data`) that must survive.
- **No real personal data** (INT-001): invented companies only.
- **Reused from sprint 1:** the 500-application performance fixture and the status-distribution generator.
