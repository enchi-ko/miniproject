---
gse:
  type: design
  sprint: 2
  branch: gse/sprint-02/integration
  traces:
    derives_from: [PLN-002]
    implements: [REQ-004, REQ-005]
    tested_by: [TST-011, TST-012, TST-013]
    decided_by: [DEC-004, DEC-005, DEC-008, DEC-010, DEC-011]
  status: approved
  carried_from: 1
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Design — Sprint 2

> **Carried over from sprint 1** by `/gse:compound` Step 4.5 — Sprint Consolidation. Only the six
> **system overview** sections are here, marked "carried over": they describe the whole current system
> and are updated in place, so the latest `design.md` is always complete. The **`DES-` decisions**,
> the Inform-tier decisions and the Security Notes of sprint 1 stay in
> `docs/sprints/sprint-01/design.md` — they are per sprint and are not carried. Nothing here has been
> worked on yet: `status: seeded`. The first activity that edits this file (expected: `/gse:design`)
> sets `status: draft` and keeps `carried_from: 1`.

## Architecture Overview

_Carried over sprint to sprint._

JobTrack is a **client-only single-page application**. One Vite/React/TypeScript bundle owns
the whole application: a plain, framework-free domain module holds every rule (validation,
adding, counting, and — from sprint 2 — advancing), and React components only render and
dispatch. There is no server tier (DEC-003) and, from sprint 2, no persistence layer beyond
`localStorage` (DEC-004).

The domain module is the design's load-bearing choice: it is what makes `REQ-002` AC1
(mixed-status counts) and `REQ-101` (500-application timing) verifiable in sprint 1, where no
UI path exists yet to any status other than Pending.

**Carried invariants (sprint 1, `DES-001` / `DEC-006`; machine-checked, not documented here again):**
the domain module imports nothing from `react`; no user-controlled text ever reaches a raw-HTML sink
(every `company`, `role`, field error and storage-read value is rendered as a React text child — no
`dangerouslySetInnerHTML`, no `innerHTML`, no `eval`). Both are enforced by `src/policy.test.ts`
(`TST-011`, `TST-012`) and, for the sink list, by `react/no-danger` at error level. Sprint 2 adds a
third input to that boundary: every value read back from `localStorage`.

## Design Decisions

_Per sprint — the DES- decisions taken in sprint 2 (not carried to the next sprint)._

### DES-006 — The status itself becomes the advance control; Offer renders plain text

- **Context:** INT-001 says "clicking the status advances it"; sprint 1 rendered the status as an inert plain-text span precisely so it did not look clickable (RVW-013). Now it *is* clickable, so it must look clickable — the inverse of the same rule. REQ-004 AC6 requires keyboard reach, activation by Enter/Space, a visible focus ring and an accessible name.
- **Options Considered:** 1. The status becomes a real `<button>` with an explicit affordance (border/background, pointer cursor, focus ring); 2. a separate "Advance" button in a new column; 3. a chevron icon button at the row end.
- **Decision:** Option 1 — the status renders as a `<button>` whose accessible name is "Advance <company> from <status> to <next status>", built **as a React attribute/text value, never by composing markup** (RVW-115). At `offer` the row renders plain text instead (no button, no disabled control): absence is honest, a control that does nothing is not.
- **Rationale:** matches the card's wording exactly, keeps one control per row, and satisfies the accessibility criteria without adding a column to a three-column row.
- **Trade-offs:** the status now carries a visual affordance that must not be mistaken for a badge; the plain-text-at-Offer case adds one conditional to `ApplicationList`.
- **Implements:** REQ-004
- **Status:** accepted

### DES-007 — Storage contract extended: cap, id rules, unavailable-store reason, list-level advance

- **Context:** the sprint-1 contract (`DES-005`) promised a cap with no number, validated `id` only as "a string", and had one failure reason (`quota`). REQ-005 AC6/AC7/AC9 require an id rule, a stated cap and an "unavailable" branch; REQ-004 requires the advance rule to live in the domain module (DES-001 forbids components re-implementing it).
- **Options Considered:** 1. extend the existing contract in place (cap 500, `id` non-empty and unique, `reason: 'quota' | 'unavailable'`, `load()` catches a throwing store, add `advanceApplication(list, id)`); 2. leave the contract and let PRODUCE invent the missing clauses.
- **Decision:** Option 1 — recorded as **DEC-011**.
- **Rationale:** an unspecified invariant becomes an arbitrary constant invented under time pressure; the cap's value must agree with REQ-101's 500-entry fixture, or the read path silently discards data the performance requirement assumes exists.
- **Trade-offs:** the contract grows; `advanceApplication` duplicates nothing but must be idempotent at `offer`.
- **Implements:** REQ-004, REQ-005
- **Status:** accepted — DEC-011

### DES-008 — Save failure surfaces as an inline banner owned by `App`

- **Context:** DES-005 promised that `save()` returns a failure "so `App` can surface it", but no component or element existed to render it (RVW-064). REQ-005 AC9 requires a visible message, the row staying visible, and the message saying the change will not survive a reload.
- **Options Considered:** 1. persistent inline banner above the list, cleared by the next successful save; 2. transient toast; 3. revert the row so memory matches storage.
- **Decision:** Option 1 — `App` owns `saveFailure` state and renders `<div role="alert">` above the application list **only when `saveFailure !== null`** (insertion is the announcement; an always-mounted banner would announce at page load). The copy is a **fixed string per `reason`** and no user text is ever interpolated (RVW-119).
- **Rationale:** persistent and unmissable without blocking further work; a toast can auto-dismiss before it is read, and reverting the row contradicts AC9.
- **Trade-offs:** a second shared-state entry in `App`; the banner must clear on the next successful save, not on a timer.
- **Implements:** REQ-005
- **Status:** accepted

### DES-009 — Narrow CSP injected at build, with a test on the built output

- **Context:** the sprint-1 security pass contradicted `design.md`'s dismissal of CSP, and the question has been deferred twice. GitHub Pages cannot set response headers, so any policy must live in `<meta http-equiv>` — which supports neither `frame-ancestors` nor `report-uri`, and must be injected at build only (a dev-time meta breaks Vite's HMR, which needs inline script and a websocket).
- **Options Considered:** 1. narrow build-time CSP plus a test asserting it in `dist/index.html`; 2. an explicit no-CSP DEC; 3. defer again.
- **Decision:** Option 1 — a **Vite `transformIndexHtml` tag descriptor with `injectTo: 'head-prepend'`** (never a string replace: Vite emits its module script into `<head>` itself, so a naive injection lands the policy *after* the governed content and silently enforces nothing — RVW-112). Directives: `default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; img-src 'self' data:` and `style-src 'self'` **without** `'unsafe-inline'` as the starting point (React applies `style` props through the CSSOM, which `style-src` does not govern — RVW-114); `'unsafe-inline'` is added only if a real violation appears, and then recorded. A comment beside `img-src` notes that widening it re-opens the CSS-exfil channel. Recorded as **DEC-010**.
- **Rationale:** the sink guard (policy test TST-012) plus React escaping are the primary control; the CSP is defence in depth against a regression or a compromised build artefact, and a test on the built output means a future build change cannot silently drop it.
- **Trade-offs:** `style-src` needs `'unsafe-inline'` because the components use inline style objects — a real weakening, stated rather than hidden. Meta CSP cannot set `frame-ancestors`. It does **not** mitigate the shared origin's `localStorage` exposure (DEC-004's amendment); that remains covered by the namespaced key and DEC-008's read validation.
- **Implements:** REQ-003 (delivery), DEC-008
- **Status:** accepted — DEC-010

## Component Diagram

_Carried over sprint to sprint._

```
[index.html] --> [src/main.tsx] --> [src/App.tsx]
                                      |
                    +-----------------+------------------+
                    v                 v                  v
          [ApplicationForm]   [ApplicationList]   [StatusChips]
                    |                 |                  |
                    +-----------------+------------------+
                                      v
                        [src/domain/applications.ts]      <- pure, no React import
                                      |
                                      v   (sprint 2 only)
                              [src/storage.ts] --> localStorage
```

Responsibilities:

| Component | Responsibility | Imports |
|-----------|----------------|---------|
| `src/domain/applications.ts` | Types, `STATUS_ORDER`, validation, `addApplication`, `countByStatus`, `nextStatus` (sprint 2) | nothing (framework-free — enforced by a policy test) |
| `src/App.tsx` | Owns the single `applications` array and `saveFailure`; renders the failure banner (DES-008); dispatches advance to the domain | domain, storage |
| `src/components/ApplicationForm.tsx` | Two fields + submit; renders inline field errors | domain (validation) |
| `src/components/ApplicationList.tsx` | Rows: company, role, status. The status is an **advance button** when a next status exists and plain text at `offer` (DES-006); newest-first render | domain (types, `nextStatus`) |
| `src/components/StatusChips.tsx` | Five chips: four statuses + Total, zero counts included | domain (counts) |
| `src/storage.ts` | Validated read (`load`) and write-with-result (`save`) over `localStorage`, key `jobtrack.v1.applications` (DES-005/DES-007, DEC-011) | domain |

_Status as of the carry-over: the five rows above exist and are delivered; `src/storage.ts` does not
exist yet and arrives with TASK-005. `src/styles/theme.ts` (the token layer added at FIX, `RVW-097`)
is not in the table — styling is not an architectural component._

## Interface Contracts

_Carried over sprint to sprint._

### Interface: domain/applications

- **Provider:** `src/domain/applications.ts`
- **Consumer:** `App`, `ApplicationForm`, `ApplicationList`, `StatusChips`, (sprint 2) `storage`
- **Contract:**
  - `type Status = 'pending' | 'applied' | 'interview' | 'offer'`
  - `const STATUS_ORDER: readonly Status[]` — `['pending','applied','interview','offer']`; index = position in the chain (DEC-005)
  - `type Application = { id: string; company: string; role: string; status: Status }`
  - `validateDraft(input: { company: string; role: string }): { ok: true; value: { company: string; role: string } } | { ok: false; errors: { company?: string; role?: string } }`
    - Input: raw field text. Fields are **trimmed before the emptiness check**; each trimmed value must be non-empty and ≤ 80 characters.
    - Output: either the trimmed values ready to store, or one message per offending field.
    - Errors: `{ company: "Company is required" | "Company must be 80 characters or fewer" }`, same for `role`.
    - Invariants: an `ok: true` result never carries a value that would fail the same check again; no untrimmed value escapes.
  - `addApplication(list: readonly Application[], draft: { company: string; role: string }, id: string): { ok: true; list: Application[] } | { ok: false; errors: {...} }`
    - Adds at the end with `status: 'pending'` (REQ-001 AC1/AC6); refuses without changing the list when validation fails (AC2–AC5).
    - Idempotence: does not mutate `list`.
  - `countByStatus(list: readonly Application[]): Record<Status, number> & { total: number }`
    - Returns a count for **all four** statuses, zero included, plus `total` = list length (REQ-002 AC1/AC2). Derived only — never stored (DES-003).
    - **Amended at FIX for `RVW-091`:** `total` is the sum of the four status counts, not `list.length`. An entry whose `status` is outside `STATUS_ORDER` is not counted and therefore not totalled — so a total can never count a row no chip accounts for (REQ-002 AC4).
  - `nextStatus(status: Status): Status | null` — the transition table, exactly: `pending→applied`, `applied→interview`, `interview→offer`, `offer→null`. No other mapping exists (DEC-005).
  - `advanceApplication(list: readonly Application[], id: string): Application[]` — advances **at most one** entry, the **first** match, and returns the same content otherwise (idempotent at `offer`, unknown id). A `list.map(a => a.id === id ? … : a)` implementation is **wrong**: it advances every match and would breach REQ-004 AC4 and hand React duplicate keys (RVW-116). The advance rule lives here, never in a component (DES-001, DES-007/DEC-011). **Not built yet.**
  - **Import policy:** this module imports nothing from `react`, and no component may re-implement validation, counting or advancing.
  - **Not in this contract, delivered anyway:** `STATUS_LABELS` is a public export of this module (`RVW-061`); sprint 2 should either document it here or make it internal.

### Interface: storage (sprint 2, not built)

- **Provider:** `src/storage.ts` · **Consumer:** `App`
- **Contract:**
  - **Key:** `jobtrack.v1.applications` — versioned and app-specific. `localStorage` is scoped per **origin**, not per path, so on GitHub Pages this key is shared with every other project published under `enchi-ko.github.io`; the namespace designs collisions out (RVW-002).
  - `load(): Application[]` — returns `[]` when nothing is stored or the stored JSON is unreadable. **It is a validation boundary, not a parse boundary:** parse, require an array, then validate each entry field by field — `id` a string, `company`/`role` strings re-trimmed and re-checked against the 1–80 bound, `status` ∈ `STATUS_ORDER`. Fresh objects are built field by field; parsed entries are **never** merged with `Object.assign`/spread-into-defaults (`__proto__` pollution, RVW-001). Invalid entries are dropped, the entry count is capped, and an unknown `status` is dropped rather than defaulted (a defaulted `hired` would otherwise count as a fifth key and break REQ-002 AC4).
  - `save(list: readonly Application[]): { ok: true } | { ok: false; reason: 'quota' }` — writes the whole array; a `QuotaExceededError` is caught and **returned**, not thrown into a React event handler, so `App` can surface it (with DEC-005's append-only growth, an unreported quota failure is silent data loss).
  - Invariants: stored values use the named `Status` strings (DES-002); `load()` never throws into render and never returns a value outside the `Application` contract; only normalized objects reach React.
  - **Escape hatch (RVW-118):** the parameter is matched exactly (`params.has('reset')`), the key is removed with **`removeItem(KEY)` only — never `clear()`**, which on the shared Pages origin would wipe every sibling project's data; and `history.replaceState` strips the parameter so the effect is genuinely one-shot (a reload, bookmark or shared link must not re-wipe). Ordinary navigation never clears anything. Without the hatch, DEC-005's no-delete rule plus a poisoned blob would leave the page permanently unusable.
  - **Reset reader home (RVW-133):** a single `applyReset()` on the storage module reads the parameter, calls `removeItem` and strips the URL — `App` invokes it once before the first `load()`. No component reads the query string, so there is one home to test.
  - **Seed override (RVW-133):** `App`'s `initialApplications` prop survives **as a test-only seam**: when it is present the component uses it and skips `load()`; TST-033 (reload) therefore renders `App` with **no** seed and exercises the real path. PRODUCE must not use the seed in production code.
  - **Entry cap, with a pinned order (RVW-110):** `load()` **validates first, then drops, then caps** — it keeps the first **500 valid** entries, not the first 500 entries. Capping before validation is forbidden: a payload whose first 500 entries are junk (one ~90 KB write from a sibling Pages project) would filter to zero survivors and the app would render the empty state over the user's real data. The raw scan is separately bounded by `RAW_SCAN_LIMIT = 1000` (documented constant, ≥ the cap) so cost is bounded without letting junk shadow valid entries.
  - **Write-back semantics (RVW-111):** `save()` writes the retained array, so entries beyond the cap are dropped at the next write. That is **stated, not incidental** — the alternative (retain overflow in a second key) is deliberately rejected as out of scope for a single-key store.
  - **`id` rule (RVW-116):** an `id` must be a non-empty string of **at most 64 characters without control characters**, and unique within the payload. On a duplicate, **the first occurrence is kept and later ones are dropped** (deterministic, not inferred). Rows are keyed by `id` and advance selects its target by identifier (DEC-011).
  - **Unavailable store (RVW-117):** **no module-level `localStorage` reference** — obtaining the store itself happens inside the `try`, because browsers can throw from the property getter (`SecurityError`, blocked or partitioned contexts), which would otherwise kill the app at import and render a blank page. `load()` returns `[]` and `save()` returns `{ ok: false, reason: 'unavailable' }` in that case; a `setItem` failure whose `name === 'QuotaExceededError'` returns `reason: 'quota'` (REQ-005 AC9).
  - **Open seam (`RVW-064`):** this contract promises a quota message site and a `?reset` reader, and the component table above assigns neither an owner. Sprint 2's DESIGN should assign both before TASK-005 is produced rather than at REVIEW.

## Data Model

_Carried over sprint to sprint._

| Entity | Key Fields | Relationships |
|--------|-----------|---------------|
| `Application` | `id` (string, unique), `company` (string, trimmed, 1–80 chars), `role` (string, trimmed, 1–80 chars), `status` (`Status`, one of four) | Many applications in one list; the list is the only aggregate — no parent entity |

Status set and order (DEC-005, DES-002): `pending` → `applied` → `interview` → `offer` (terminal).

Storage form (sprint 2, DEC-004): the whole array as JSON under one `localStorage` key; no derived counters persisted.

## Shared State

_Carried over sprint to sprint._

| Name | Scope (components) | Mechanism | Rationale | Traces |
|------|-------------------|-----------|-----------|--------|
| `applications` | `App` (owner), `ApplicationList`, `StatusChips`, `ApplicationForm` (append) | React state held once in `App`, passed down as props; from sprint 2 mirrored to `localStorage` on change | Rows and counts must read the same list — REQ-002 AC4 forbids a count that disagrees with a row. One array prevents a second, drifting copy. | REQ-001, REQ-002 |
| `saveFailure` | `App` (owner), `ApplicationList` region (renders the banner) | React state in `App`, set when `save()` returns `ok:false`, cleared by the next successful save | A failed write must be visible and persistent (REQ-005 AC9, DES-008); it is not a toast and not a timer | REQ-005 |
| `fieldErrors` | `ApplicationForm` only | local component state | Per-submission validation feedback (DES-004); nothing outside the form reads it, so it is not shared state | REQ-001 |

## Technology Choices

_Carried over sprint to sprint._

| Area | Choice | Rationale | Alternatives Considered |
|------|--------|-----------|------------------------|
| Language | TypeScript (strict) | Card's stack; the domain types are the contracts above | Plain JS — rejected: no compile-time guard on `Status` |
| Build/UI | Vite + React (major pinned by the committed `package-lock.json`) | Card's stack; static build suits GitHub Pages. Concrete versions come from the lockfile, not a range (RVW-003) | Next.js — SSR/server premise contradicts DEC-003 |
| Base path | `/miniproject/` | GitHub Pages serves `enchi-ko.github.io/miniproject/` (REQ-003 AC2) | Root `/` — breaks at the published URL |
| Persistence | `localStorage`, key `jobtrack.v1.applications` (sprint 2) | Satisfies "survive reload" with no server (DEC-004); namespaced because the Pages origin is shared (RVW-002) | SQLite/Express — excluded by DEC-003 |
| Unit tests | Vitest | Runs the domain module with no browser; component tests only where rendering matters | Jest — heavier config for a Vite project |
| Runtime baseline | Node 20+ / npm 9+ | Matches REQ-003 AC1 and the development machine (Node 20.19.4 / npm 9.2.0) | — |
| Dependency integrity | `package-lock.json` committed; `npm ci` in every automated run; dependency count kept deliberate (Vite, React, Vitest only) | Build-time dependencies are the largest remaining attack surface once the server tier is gone (RVW-003); a public bundle should be reproducible from a lockfile | Floating ranges + `npm install` — non-reproducible build, unclear provenance |
| Runtime origins | Only the origin serving the static files | Matches REQ-003 AC3: no CDN script, no analytics, no third-party runtime fetch | Third-party CDN — would break AC3 and widen the trust boundary for no gain |
| Known legitimate install script | `esbuild`'s binary fetch, documented so a future reviewer does not "fix" it blindly | Vite depends on it; every other `postinstall` is reviewed or disabled where the toolchain allows | — |

## Open Questions

_Only `status: pending` design questions would be carried here. **None pending** — the one design
question raised in sprint 1 (`OQ-005`, how a refusal is surfaced) was resolved at DESIGN into `DES-004`
and closed into `REQ-001` AC7 at FIX. Its record stays in `docs/sprints/sprint-01/design.md` and
`docs/intent.md` has no pending entry either._

## Security Notes (sprint 2)

_Security-auditor design pass on the sprint-2 delta: 0 HIGH, 2 MEDIUM, 8 LOW (RVW-110..119). Both MEDIUMs and the cheap LOWs were folded into the contract before approval; the remainder are noted here for PRODUCE and REVIEW._

| Finding | Sev | Disposition |
|---|---|---|
| RVW-110 | MEDIUM | **Fixed** — cap order pinned as *validate → drop → cap the retained entries* (first **500 valid**, not first 500 raw) with a separate `RAW_SCAN_LIMIT = 1000`. The rejected reading would have let junk entries shadow the user's real data behind the cap and blank the app. REQ-005 AC7 now carries both ordering cases |
| RVW-112 | MEDIUM | **Fixed** — CSP injected via a `transformIndexHtml` tag descriptor with `injectTo: 'head-prepend'`, never a string replace: Vite emits its module script into `<head>`, so a naive injection would land the policy after governed content and enforce nothing while a presence test went green |
| RVW-111 | LOW | **Fixed** — write-back semantics stated: entries beyond the cap are dropped at the next `save()`. Deliberate, not incidental |
| RVW-113 | LOW | **Fixed** — `form-action 'none'` added: it has no `default-src` fallback and is the exfiltration shape the rest of the set closes |
| RVW-114 | LOW | **Fixed (conditional)** — `style-src 'self'` without `'unsafe-inline'` as the starting point, since React writes styles through the CSSOM; `'unsafe-inline'` only if a real violation appears, and then recorded. `img-src` carries a comment that widening it re-opens CSS exfiltration |
| RVW-115 | LOW | **Fixed** — accessible name built as a React attribute/text value, never composed markup. *Control and bidi characters* are a residual: the field rule accepts U+202A–E/U+2066–9, which could make a row's spoken target differ from the visible one. Not yet covered by an AC — **carried to TESTS/REVIEW** rather than silently dropped |
| RVW-116 | LOW | **Fixed** — `advanceApplication` changes at most one entry (first match), duplicates keep the first, `id` ≤ 64 chars without control characters |
| RVW-117 | LOW | **Fixed** — no module-level `localStorage` reference; obtaining the store happens inside the `try`, so a `SecurityError` on the getter degrades to the empty state instead of a blank page |
| RVW-118 | LOW | **Fixed** — `?reset` uses `params.has`, `removeItem(KEY)` only (never `clear()` on the shared origin), then `history.replaceState` so it is genuinely one-shot |
| RVW-119 | LOW | **Fixed** — banner mounts only when `saveFailure !== null`, copy is a fixed string per reason, no user text interpolated |

**Forwarded, not a security finding:** focus loss on the Interview → Offer transition (the focused button unmounts). Folded into REQ-004 AC7 rather than left for REVIEW.

**Calibration note from the pass:** the design's trust boundary is *one browser profile on a shared GitHub Pages origin*. No finding was raised for the absence of a server, auth, sessions, CSRF or third-party origins — they do not exist by decision (DEC-003/DEC-004).
