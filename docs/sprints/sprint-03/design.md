---
gse:
  type: design
  sprint: 3
  branch: gse/sprint-03/integration
  traces:
    derives_from: [PLN-002]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-101]
    tested_by: [TST-011, TST-012, TST-013, TST-037, TST-038]
    decided_by: [DEC-003, DEC-004, DEC-005, DEC-006, DEC-007, DEC-008, DEC-010, DEC-011, DEC-013]
  status: seeded
  carried_from: 2
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Design — Sprint 3

> **Carried over from sprint 2** by `/gse:compound` Step 4.5 — Sprint Consolidation. Only the six
> **system overview** sections are here, marked "carried over": they describe the whole current
> system and are updated in place, so the latest `design.md` is always complete. The **`DES-`
> decisions**, the Inform-tier decisions and the Security Notes of sprints 1–2 stay in their own
> sprint files — they are per sprint and are not carried. Sprint 3 has not worked on this file yet:
> `status: seeded`. The first activity that edits it (expected: `/gse:design`) sets `status: draft`
> and keeps `carried_from: 2`.
>
> **Updated in place during this carry-over** (recorded in `docs/sprints/sprint-02/alignment.md`):
> the sprint-2 text still described an unbuilt system — `src/storage.ts` "does not exist yet and
> arrives with TASK-005", the storage contract headed "sprint 2, not built", `advanceApplication`
> "Not built yet" — while all three had shipped in `v0.2.0` (`RVW-151`). Those markers were removed
> because they were false, not because the documentation debt is paid: **the debt is still open** and
> is listed at the end of the Interface Contracts section for sprint-3 DESIGN to close.

## Architecture Overview

_Carried over sprint to sprint._

JobTrack is a **client-only single-page application**. One Vite/React/TypeScript bundle owns
the whole application: a plain, framework-free domain module holds every rule (validation,
adding, counting, advancing), and React components only render and dispatch. There is no server
tier (DEC-003) and no persistence layer beyond `localStorage` (DEC-004).

The domain module is the design's load-bearing choice: it is what makes `REQ-002` AC1
(mixed-status counts) and `REQ-101` (500-application timing) verifiable at unit level, where no
UI path exists to a status other than Pending without first advancing one.

**Carried invariants (sprint 1, `DES-001` / `DEC-006`; machine-checked, not documented here again):**
the domain module imports nothing from `react`; no user-controlled text ever reaches a raw-HTML sink
(every `company`, `role`, field error and storage-read value is rendered as a React text child — no
`dangerouslySetInnerHTML`, no `innerHTML`, no `eval`). Both are enforced by `src/policy.test.ts`
(`TST-011`, `TST-012`) and, for the sink list, by `react/no-danger` at error level. Sprint 2 added a
third input to that boundary — every value read back from `localStorage` — and a fourth control, a
build-time Content-Security-Policy (`DEC-010`, asserted by `TST-037` on the built output).

**Delivered as of `v0.2.0`:** the app is published at `https://enchi-ko.github.io/miniproject/`
under that policy, with add, advance and reload working against browser storage in a real browser
(`TCP-003`).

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
                                      v
                              [src/storage.ts] --> localStorage
```

Responsibilities:

| Component | Responsibility | Imports |
|-----------|----------------|---------|
| `src/domain/applications.ts` | Types, `STATUS_ORDER`, validation, `addApplication`, `countByStatus`, `nextStatus`, `advanceApplication` | nothing (framework-free — enforced by a policy test) |
| `src/App.tsx` | Owns the single `applications` array and `saveFailure`; renders the failure banner (DES-008); dispatches advance to the domain; invokes the `?reset` reader once before the first `load()` | domain, storage |
| `src/components/ApplicationForm.tsx` | Two fields + submit; renders inline field errors | domain (validation) |
| `src/components/ApplicationList.tsx` | Rows: company, role, status. The status is an **advance button** when a next status exists and plain text at `offer` (DES-006); newest-first render | domain (types, `nextStatus`) |
| `src/components/StatusChips.tsx` | Five chips: four statuses + Total, zero counts included | domain (counts) |
| `src/storage.ts` | Validated read (`load`) and write-with-result (`save`) over `localStorage`, key `jobtrack.v1.applications` (DES-005/DES-007, DEC-011, DEC-013); the `?reset` reader lives here | domain |

`src/styles/theme.ts` (the token layer added at sprint-1 FIX, `RVW-097`) is not in the table —
styling is not an architectural component. The Pages publish is a build/deploy concern, not a
runtime component: `.github/workflows/pages.yml` plus a Vite `transformIndexHtml` plugin.

## Interface Contracts

_Carried over sprint to sprint._

### Interface: domain/applications

- **Provider:** `src/domain/applications.ts`
- **Consumer:** `App`, `ApplicationForm`, `ApplicationList`, `StatusChips`, `storage`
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
    - Returns a count for **all four** statuses, zero included, plus `total` (REQ-002 AC1/AC2). Derived only — never stored (DES-003).
    - **Amended at sprint-1 FIX for `RVW-091`:** `total` is the sum of the four status counts, not `list.length`. An entry whose `status` is outside `STATUS_ORDER` is not counted and therefore not totalled — so a total can never count a row no chip accounts for (REQ-002 AC4).
  - `nextStatus(status: Status): Status | null` — the transition table, exactly: `pending→applied`, `applied→interview`, `interview→offer`, `offer→null`. No other mapping exists (DEC-005).
  - `advanceApplication(list: readonly Application[], id: string): Application[]` — advances **at most one** entry, the **first** match, and returns the same content otherwise (idempotent at `offer`, unknown id). A `list.map(a => a.id === id ? … : a)` implementation is **wrong**: it advances every match and would breach REQ-004 AC4 and hand React duplicate keys (RVW-116). The advance rule lives here, never in a component (DES-001, DES-007/DEC-011).
  - **Import policy:** this module imports nothing from `react`, and no component may re-implement validation, counting or advancing.
  - **Known gap in the policy guard (`RVW-152`, open):** `DOMAIN_FUNCTIONS` in `src/policy.test.ts:52` lists `validateDraft`, `addApplication`, `countByStatus` — `nextStatus` and `advanceApplication` are **absent**, so a component could re-implement the advance rule and the policy suite would stay green.

### Interface: storage

- **Provider:** `src/storage.ts` · **Consumer:** `App`
- **Contract:**
  - **Key:** `jobtrack.v1.applications` — versioned and app-specific. `localStorage` is scoped per **origin**, not per path, so on GitHub Pages this key is shared with every other project published under `enchi-ko.github.io`; the namespace designs collisions out (RVW-002).
  - `load(): Application[]` — returns `[]` when nothing is stored or the stored JSON is unreadable. **It is a validation boundary, not a parse boundary:** parse, require an array, then validate each entry field by field — `id` a string, `company`/`role` strings re-trimmed and re-checked against the 1–80 bound, `status` ∈ `STATUS_ORDER`. Fresh objects are built field by field; parsed entries are **never** merged with `Object.assign`/spread-into-defaults (`__proto__` pollution, RVW-001). Invalid entries are dropped, the entry count is capped, and an unknown `status` is dropped rather than defaulted (a defaulted `hired` would otherwise count as a fifth key and break REQ-002 AC4).
  - `save(list: readonly Application[]): { ok: true } | { ok: false; reason: 'quota' | 'unavailable' | 'cap' }` — writes the whole array; a `QuotaExceededError` is caught and **returned**, not thrown into a React event handler, so `App` can surface it. **`'cap'` added at sprint-2 FIX (`DEC-013`, `RVW-140`):** a write above the 500-entry limit is **refused** with a visible message rather than silently trimmed, because trimming leaves the user believing a row exists.
  - Invariants: stored values use the named `Status` strings (DES-002); `load()` never throws into render and never returns a value outside the `Application` contract; only normalized objects reach React.
  - **Escape hatch (RVW-118):** the parameter is matched with `params.has('reset')`, the key is removed with **`removeItem(KEY)` only — never `clear()`**, which on the shared Pages origin would wipe every sibling project's data; and `history.replaceState` strips the parameter so the effect is genuinely one-shot. Ordinary navigation never clears anything.
  - **Reset reader home (RVW-133):** a single `applyReset()` on the storage module reads the parameter, calls `removeItem` and strips the URL — `App` invokes it once before the first `load()`. No component reads the query string, so there is one home to test.
  - **Seed override (RVW-133):** `App`'s `initialApplications` prop survives **as a test-only seam**: when it is present the component uses it and skips `load()`; `TST-033` (reload) therefore renders `App` with **no** seed and exercises the real path. **Known gap (`RVW-150`, open):** the guard exists on the read path only — `commit()` has no matching guard, so mutating a seeded `App` writes the fixtures into the real store.
  - **Entry cap, with a pinned order (RVW-110):** `load()` **validates first, then drops, then caps** — it keeps the first **500 valid** entries, not the first 500 entries. Capping before validation is forbidden: a payload whose first 500 entries are junk (one ~90 KB write from a sibling Pages project) would filter to zero survivors and the app would render the empty state over the user's real data. The raw scan is separately bounded by `RAW_SCAN_LIMIT = 1000` (documented constant, ≥ the cap) so cost is bounded without letting junk shadow valid entries.
  - **Write-back semantics (RVW-111):** `save()` writes the retained array, so entries beyond the cap are dropped at the next write. That is **stated, not incidental** — the alternative (retain overflow in a second key) is deliberately rejected as out of scope for a single-key store. **Known gap (`RVW-183`, open):** a store already holding 700 entries loads as 500, and the next add writes that 500-item array back whole, erasing entries 501–700 permanently.
  - **`id` rule (RVW-116):** an `id` must be a non-empty string of **at most 64 characters without control characters**, and unique within the payload. On a duplicate, **the first occurrence is kept and later ones are dropped** (deterministic, not inferred). Rows are keyed by `id` and advance selects its target by identifier (DEC-011).
  - **Unavailable store (RVW-117):** **no module-level `localStorage` reference** — obtaining the store itself happens inside the `try`, because browsers can throw from the property getter (`SecurityError`, blocked or partitioned contexts), which would otherwise kill the app at import and render a blank page. `load()` returns `[]` and `save()` returns `{ ok: false, reason: 'unavailable' }` in that case.
  - **Known gap (`RVW-153`, open — blocks `TASK-012`):** the key name carries `v1` but the **payload** carries no version and there is no migration branch. `normalizeEntry` drops any entry missing a contract field by design, so the first required field addition makes every pre-existing entry fail validation and the user's list degrades to the empty state.

- **Documentation debt carried to sprint-3 DESIGN (`RVW-151`, still open):** the contract above
  still omits exports the code needs — `labelFor` (imported by `App.tsx` and `ApplicationList.tsx`),
  `applyReset`, `SaveFailureReason` and `SaveResult` — and does not record that `nextStatus` returns
  `null` for an out-of-contract status, behaviour `ApplicationList` relies on for tampered rows.
  `STATUS_LABELS` remains an undeclared public export (`RVW-061`). Sprint 2 assigned this debt to
  itself and increased its usage instead; it is listed here so it is not lost a second time.

## Data Model

_Carried over sprint to sprint._

| Entity | Key Fields | Relationships |
|--------|-----------|---------------|
| `Application` | `id` (string, unique), `company` (string, trimmed, 1–80 chars), `role` (string, trimmed, 1–80 chars), `status` (`Status`, one of four) | Many applications in one list; the list is the only aggregate — no parent entity |

Status set and order (DEC-005, DES-002): `pending` → `applied` → `interview` → `offer` (terminal).

Storage form (DEC-004, DEC-011): the whole array as JSON under one `localStorage` key
(`jobtrack.v1.applications`); no derived counters persisted. Entry cap 500 valid entries,
`RAW_SCAN_LIMIT = 1000`. **No payload schema version** — see `RVW-153`; any sprint-3 field addition
must settle versioning first.

## Shared State

_Carried over sprint to sprint._

| Name | Scope (components) | Mechanism | Rationale | Traces |
|------|-------------------|-----------|-----------|--------|
| `applications` | `App` (owner), `ApplicationList`, `StatusChips`, `ApplicationForm` (append) | React state held once in `App`, passed down as props; mirrored to `localStorage` on change | Rows and counts must read the same list — REQ-002 AC4 forbids a count that disagrees with a row. One array prevents a second, drifting copy. | REQ-001, REQ-002, REQ-005 |
| `saveFailure` | `App` (owner), the `role="alert"` banner | React state in `App`, set when `save()` returns `ok:false`, cleared by the next successful save; keyed on a monotonic failure counter so a repeated failure re-announces (sprint-2 FIX, `RVW-141`) | A failed write must be visible and persistent (REQ-005 AC9, DES-008); it is not a toast and not a timer | REQ-005 |
| `fieldErrors` | `ApplicationForm` only | local component state | Per-submission validation feedback (DES-004); nothing outside the form reads it, so it is not shared state | REQ-001 |

## Technology Choices

_Carried over sprint to sprint._

| Area | Choice | Rationale | Alternatives Considered |
|------|--------|-----------|------------------------|
| Language | TypeScript (strict) | Card's stack; the domain types are the contracts above | Plain JS — rejected: no compile-time guard on `Status` |
| Build/UI | Vite + React (major pinned by the committed `package-lock.json`) | Card's stack; static build suits GitHub Pages. Concrete versions come from the lockfile, not a range (RVW-003) | Next.js — SSR/server premise contradicts DEC-003 |
| Base path | `/miniproject/` | GitHub Pages serves `enchi-ko.github.io/miniproject/` (REQ-003 AC2) | Root `/` — breaks at the published URL |
| Persistence | `localStorage`, key `jobtrack.v1.applications` | Satisfies "survive reload" with no server (DEC-004); namespaced because the Pages origin is shared (RVW-002) | SQLite/Express — excluded by DEC-003 |
| Security policy | Build-time meta CSP injected by a Vite `transformIndexHtml` tag descriptor (`injectTo: 'head-prepend'`), directive set per DEC-010 | GitHub Pages cannot set response headers; a dev-time meta breaks HMR. `head-prepend` is required because Vite emits its module script into `<head>` — a policy placed after the governed content enforces nothing (RVW-112). A string replace is rejected for the same reason | An explicit no-CSP decision — excluded in DEC-010; `frame-ancestors` is unavailable in a meta policy |
| Unit tests | Vitest | Runs the domain module with no browser; component tests only where rendering matters | Jest — heavier config for a Vite project |
| Runtime baseline | Node 20+ / npm 9+ locally; the Pages workflow builds on Node 22 | Matches REQ-003 AC1 and the development machine (Node 20.19.4 / npm 9.2.0). **Known gap (`RVW-185`, open):** the campaign verified 20.19.4 while the workflow builds on 22, so "the same dependency tree" is true of the lockfile, not of the artefact that was published | — |
| Dependency integrity | `package-lock.json` committed; `npm ci` in every automated run; dependency count kept deliberate (Vite, React, Vitest only) | Build-time dependencies are the largest remaining attack surface once the server tier is gone (RVW-003); a public bundle should be reproducible from a lockfile | Floating ranges + `npm install` — non-reproducible build, unclear provenance |
| CI | **None.** All test levels run locally via `/gse:tests --run` | `TASK-009` (pool) is the item that adds `npm ci` + tests + build + lockfile-drift | — |
| Runtime origins | Only the origin serving the static files | Matches REQ-003 AC3: no CDN script, no analytics, no third-party runtime fetch | Third-party CDN — would break AC3 and widen the trust boundary for no gain |
| Known legitimate install script | `esbuild`'s binary fetch, documented so a future reviewer does not "fix" it blindly | Vite depends on it; every other `postinstall` is reviewed or disabled where the toolchain allows | — |

## Open Questions

_Only `status: pending` design questions would be carried here. **None pending.** The one design
question raised in sprint 1 (`OQ-005`, how a refusal is surfaced) was resolved at DESIGN into
`DES-004` and closed into `REQ-001` AC7 at FIX. The one scope-shaping question now open — `OQ-006`,
the deadlines notification channel — resolves at **REQS**, not DESIGN, and is carried in
`reqs.md`; it may spawn a design question once its answer is known._

## Inform-tier Decisions

_None carried — Inform-tier decisions are per sprint, like `DES-` entries._
