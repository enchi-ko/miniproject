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
  status: approved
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

## Inform-tier Decisions (sprint 3, accepted)

_None carried — Inform-tier decisions are per sprint, like `DES-` entries._

## Design Decisions (sprint 3)

Sprint 3 changes no component boundary. It changes one **contract** — the stored payload — and one
**pipeline**. The requirement's acceptance criteria (REQ-005 AC11–AC14) already fix the behaviour; the
decisions below fix the shape, so TASK-014 cannot invent it mid-build.

### DES-010 — The payload gains an envelope; the key does not move

- **Decision:** the stored value becomes `{ "v": 2, "applications": [ … ] }`, written to the **same**
  key, `jobtrack.v1.applications`. A bare array (sprint 2's shape) is read as `v: 1` and migrated on
  read; the next write persists it as `v: 2`. `CURRENT_VERSION = 2`.
- **Rationale:** REQ-005 AC11 puts the version **in the payload** and explicitly forbids bumping the
  key — two version homes drift, and a key bump would strand every existing user's data in an
  unread key. One home, one rule.
- **Downgrade (the case the first draft missed):** a payload whose `v` exceeds `CURRENT_VERSION` is
  **unreadable**, not "best effort". It renders the empty state, emits the AC12 message, and is
  **never** overwritten. This is the one case where a newer user opening an old tab must not lose data.
- **Forward compatibility:** an unknown **extra key inside a known version** is ignored, not fatal —
  that is what makes an optional field additive later.
- **The envelope is a trust input, so it gets its own rule (security pass, MEDIUM):** `v` and
  `applications` are read as **own properties**; `v` must satisfy `typeof v === 'number' &&
  Number.isInteger(v) && v >= 1` — no coercion, so `"2"`, `2.5`, `-1`, `1e9`, `null` and a
  prototype-injected `v` all classify as **unreadable** rather than reaching a branch; `applications`
  must be an own-property array. The envelope is **never** `Object.assign`-ed or spread into defaults
  (the DEC-008/RVW-001 pollution shape). Each of those six inputs is a TST-014 fixture.
- **Consequence horizon:** now — one migration branch and a test fixture per case; 3 months — adding
  an optional field is a no-op for readers; 1 year — a `v: 3` is a deliberate, testable step rather
  than an accidental wipe.
- **Reversibility:** Medium — the migration is one-way in practice, but the quarantine key keeps the
  pre-migration value recoverable until `?reset`.

### DES-011 — An unreadable payload is quarantined before the first write

- **Decision:** when `load()` classifies the payload as unreadable (unparseable, invalid envelope,
  newer version, or wholly rejected), the raw string is copied to **`jobtrack.v1.applications.unreadable`**
  **only if that key is empty — first copy wins**. It is never overwritten by a later unreadable
  payload: the earliest recoverable bytes are the ones a human is most likely to want. If the copy
  cannot be made (quota, blocked store), no write may proceed for the rest of the session (`save()`
  returns `reason: 'unreadable'`, DES-012).
- **Reset is split (security pass, HIGH):** `?reset` clears the **primary key only**; the quarantine
  survives. `?reset=all` clears both and is the only path that destroys the backup — deliberate,
  documented, and never triggered by the ordinary reset link.
- **Recoverability is part of the design, not a hope:** the notice copy (DES-012) names the quarantine
  key and offers a one-click copy-to-clipboard of its value, so "a human might still recover" is an
  action, not a sentence. There is no automatic restore: a wrong restore is worse than a read.
- **Retry:** the next `load()` re-attempts a failed quarantine copy; if it succeeds, writes unblock.
- **Trust model, stated rather than implied:** on the shared Pages origin any sibling project's script
  can read or delete the quarantine key. This key protects against *our own* overwrite, not against a
  hostile origin — no confidentiality or integrity boundary exists, the same stance DEC-004 already
  records for the primary key. Recorded in DEC-015 so the claim is not overstated.
- **Rationale:** AC12 forbids destroying what a human might still recover. Today `load()` returns `[]`
  and the next `add` calls `setItem` over the original — the exact destruction AC12 names.
- **Cost:** one extra `setItem` on the rare unreadable path; a second key to clean only on `?reset=all`.
- **Reversibility:** Low — additive.

### DES-012 — `load()` returns a result, not a bare array; the notice has its own surface

- **Interface change:** `load(): { applications: Application[]; notice: 'unreadable' | 'over-cap' | null; discarded?: number }`.
  Callers that only need the list keep reading `.applications`.
- **Notice surface:** a distinct fixed-string region above the chips, `role="status"` (polite),
  mounted only when `notice !== null`. It is **not** the save-failure banner: a load problem and a
  write problem are different events with different remedies, and merging them would tell the user
  "could not save" when nothing was saved yet.
- **Lifecycle (security pass, HIGH):** an `unreadable` notice is **not** cleared by an incidental
  successful save — that would let the benign act of adding an unrelated application erase the last
  copy of her data. It clears only on an explicit "dismiss" that names the consequence, or after a
  successful restore. The `over-cap` notice clears on the next successful save (nothing is at risk).
- **`over-cap` copy** states the retained count and that the rest were not loaded (AC13's read half).
- **`unreadable` copy** names the quarantine key and offers the copy affordance (DES-011). *(Corrected at
  TASK-014 closure: the first wording claimed "new applications will not be saved until she dismisses or
  restores". That is false — once the quarantine copy succeeds, saves are allowed and the notice survives
  them; only a **failed** copy blocks writes (`reason: 'unreadable'`). Dismissing does not unblock a newer
  payload either. The implementation wrote truthful copy; this line now matches it.)*
- **`quarantined` flag:** `load()`'s result also reports whether a copy actually exists, so the notice can
  claim "a copy is kept" only when one is — the failed-copy case is precisely when writes are blocked.
- **Fourth write reason (security pass, MEDIUM):** `save()` gains `reason: 'unreadable'`, returned when
  a write is blocked because the payload could not be read and could not be quarantined. Without it,
  TASK-014 would invent a reason string and a message under build pressure — the failure DEC-013
  existed to prevent. Recorded in DEC-015.
- **Reversibility:** Low — a return shape and one region.

### DES-013 — Cross-tab synchronisation lives in `App`, keyed on the `storage` event

- **Decision:** `App` subscribes to `window.addEventListener('storage', …)`; when the event's key is
  the app key and `newValue` differs from the last value this tab wrote, it re-runs `load()` and
  replaces the owned array. No component touches the event; `storage.ts` stays pure.
- **Never write from the listener:** it sets state only. Calling `commit()`/`save()` there would turn a
  foreign write into a local write and create an event-driven write loop across tabs.
- **Lost update is surfaced, not merged (security pass, MEDIUM):** two tabs holding the same array can
  still lose one tab's addition (A adds row 2, stale B adds row 3, A re-reads). The design does not
  pretend a merge solves it — when a foreign write arrives while this tab has unpersisted intent, the
  tab shows "changed in another tab — reload to see it" and replaces the array only on acknowledgement.
  Silent loss is what REQ-102 forbids; an explicit reload prompt is not silent.
- **Tolerate removal:** `event.newValue === null` (another tab ran `?reset`) is a real event, not "no
  change" — the tab re-reads and shows the empty state with the reset named.
- **Every `load()` is classified identically:** the initial load and the event-driven re-read both
  replace `loadNotice`, update `discarded`, and arm the DES-011 quarantine guard before any `save()`.
  "Set once" would leave a mid-session unreadable payload silent — the failure AC12 forbids.
- **Known limit recorded:** a tab that is mid-edit keeps its form text.
- **Reversibility:** Low.

### DES-014 — The CI workflow is hardened per job, and it builds before it tests

- **Decision:** job-scoped permissions (`build`: `contents: read`; `deploy`: `pages: write` +
  `id-token: write`); `checkout` with `persist-credentials: false`; deploy gated on
  `github.ref == 'refs/heads/main'`; actions pinned by **commit SHA** with the version in a trailing
  comment; the build job runs `npm ci` → **`npm run build`** → `npm test` (so TST-013/015/037 execute
  instead of skipping) → a lockfile-drift check → an origin scan over **every emitted file**, not only
  `dist/index.html`.
- **Rotation (security pass, LOW):** SHA pins without a rotation mechanism recreate RVW-172 in a
  different form. TASK-009 therefore includes a `.github/dependabot.yml` entry for `github-actions`
  (weekly, grouped), so the immutable pins are moved by a bot with a diff, not by someone remembering.
- **Two facts to keep true, stated so a later edit cannot reintroduce the risk:** the `deploy` job
  executes **no repository code** (no `checkout`, no `npm ci`, no build) — it uploads and deploys the
  artefact the `build` job produced; and `vite build` is the only writer of `dist/`, while the
  built-output tests only read it. The `github-pages` environment gates nothing by default and is not
  a control.
- **Rationale:** RVW-143 (vacuous skips), RVW-155 (deployment token on the build job), RVW-172/185
  (stale, mutable pins), RVW-179 (dispatch can publish any ref), RVW-184 (scan too narrow).
- **Reversibility:** Low — workflow text.

### Interface additions (in place, under `## Interface Contracts`)

```
load()   -> { applications, notice: 'unreadable' | 'over-cap' | null, discarded?: number }
save(list) -> { ok: true } | { ok: false, reason: 'quota' | 'unavailable' | 'cap' }
applyReset()  -> removes the app key AND the quarantine key, strips the parameter
```

### Shared State additions (in place, under `## Shared State`)

| Name | Scope | Mechanism | Rationale | Traces |
|------|-------|-----------|-----------|--------|
| `loadNotice` | App, list region | React state owned by `App`, set once from `load()`'s result | a load problem must be visible without pretending it was a save failure | REQ-005 AC12/AC13 |
| `quarantined payload` | storage.ts only | second `localStorage` key | preserves what the app could not read | REQ-005 AC12 |

## Security Notes (design pass, sprint 3)

Findings from the Step 5.5 threat pass and their disposition:

| Finding | Sev | Disposition |
|---|---|---|
| Preserved payload unreachable: `?reset` deleted the only backup, and an incidental save cleared the notice | **HIGH** | Fixed — reset split (`?reset` / `?reset=all`), notice clears only on explicit acknowledgement, copy affordance in DES-011/012 |
| Occupied quarantine key overwritten by a second unreadable payload | MEDIUM | Fixed — first copy wins, stated and pinned in TST-014 |
| The version field as an unvalidated attacker-writable branch selector | MEDIUM | Fixed — envelope rule in DES-010, six fixtures named |
| Event-driven re-read not classified, quarantine guard skipped mid-session | MEDIUM | Fixed — identical classification on every load (DES-013) |
| Cross-tab lost update not addressed against REQ-102's zero-silent-loss target | MEDIUM | Fixed — surfaced reload prompt, never merged silently (DES-013) |
| "Do not overwrite" state had no interface or message | MEDIUM | Fixed — fourth reason `'unreadable'` + fixed copy (DES-012, DEC-015) |
| SHA pins with no rotation path | LOW | TASK-009 gains dependabot `github-actions` rotation |

**Confirmed sound by the pass:** entry-level validation is unchanged by the envelope; DEC-013's
write-side cap survives the format change; `?reset` keeps `removeItem`-only; no new sink or runtime
origin; the `storage` listener does not loop as designed; CI job scoping closes RVW-155/179/184.

### Inform-tier decisions accepted at design closure

1. The envelope lives in the **existing key**; no `v2` key bump (one version home).
2. `load()` returns a result object instead of gaining a second function.
3. The load notice uses `role="status"`, deliberately distinct from the save banner's `role="alert"`.
4. Cross-tab lost update is surfaced with a reload prompt, not merged by `id` (a merge can resolve a
   same-id conflict wrongly and silently).
5. No automatic restore from quarantine — a wrong restore is worse than a read.
6. `DES-` numbering continues at 010; earlier sprints' decisions stay in their own folders.
