---
gse:
  type: design
  sprint: 4
  branch: gse/sprint-04/integration
  traces:
    derives_from: [PLN-003]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-101, REQ-102]
    tested_by: [TST-011, TST-012, TST-013, TST-037, TST-038]
    decided_by: [DEC-003, DEC-004, DEC-005, DEC-006, DEC-007, DEC-008, DEC-010, DEC-011, DEC-013, DEC-015]
  status: seeded
  carried_from: 3
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Design — Sprint 4

> **Carried over from sprint 3** by `/gse:compound` Step 4.5 — Sprint Consolidation. Only the six
> **system overview** sections are here, marked "carried over": they describe the whole current
> system and are updated in place, so the latest `design.md` is always complete. The **`DES-`
> decisions**, the Inform-tier decisions and the Security Notes of sprints 1–3 stay in their own
> sprint files — they are per sprint and are not carried. Sprint 4 has not worked on this file yet:
> `status: seeded`. The first activity that edits it (expected: `/gse:design`) sets `status: draft`
> and keeps `carried_from: 3`.
>
> **Updated in place during this carry-over, from the delivered code** — recorded in
> `docs/sprints/sprint-03/alignment.md`: sprint 3's `design.md` carried two documented drifts that
> had never been corrected (`RVW-201`, `RVW-202`) and one claim delivery falsified (the Technology
> Choices row still said "CI: None" after `TASK-009` shipped CI). Those three were repaired here
> because a carried overview that contradicts the code is worse than no overview; the sprint-3 file
> stays as written, and the review findings' statuses stay `open` because closing a finding is not a
> `/gse:compound` act. Everything still open is marked **open** below, in the place a reader will
> look for it.

## Architecture Overview

_Carried over sprint to sprint._

JobTrack is a **client-only single-page application**. One Vite/React/TypeScript bundle owns
the whole application: a plain, framework-free domain module holds every rule (validation,
adding, counting, advancing), and React components only render and dispatch. There is no server
tier (DEC-003) and no persistence layer beyond `localStorage` (DEC-004).

The domain module is the design's load-bearing choice: it is what makes `REQ-002` AC1
(mixed-status counts) and `REQ-101` (500-application timing) verifiable at unit level, where no
UI path exists to a status other than Pending without first advancing one.

**The storage module is the second boundary, and since `v0.3.0` it is a versioned one.** The stored
value is an envelope `{ v: 2, applications: [...] }` in the unchanged key
`jobtrack.v1.applications` (DES-010/DEC-015). The read path classifies the payload before it trusts
it: unparseable, malformed or newer-than-this-build payloads are **unreadable** (empty state plus a
fixed message, raw bytes copied once to `jobtrack.v1.applications.unreadable`), while a valid
envelope with invalid entries is the partial-invalid class (entries dropped, no notice). Saves
return a result instead of throwing, and a session that could not quarantine an unreadable payload
— or that read a payload newer than the code — refuses to write (`reason: 'unreadable'`) rather
than destroying what it could not read.

**Carried invariants (sprint 1, `DES-001` / `DEC-006`; machine-checked, not documented here again):**
the domain module imports nothing from `react`; no user-controlled text ever reaches a raw-HTML sink
(every `company`, `role`, field error and storage-read value is rendered as a React text child — no
`dangerouslySetInnerHTML`, no `innerHTML`, no `eval`). Both are enforced by `src/policy.test.ts`
(`TST-011`, `TST-012`) and, for the sink list, by `react/no-danger` at error level. Three further
inputs cross that boundary: values read back from `localStorage` (sprint 2), the **load notice**
(sprint 3, DES-012) and the **foreign-write prompt** (sprint 3, DES-013). A fourth control is the
build-time Content-Security-Policy (`DEC-010`, asserted by `TST-037` on the built output).

**Delivered as of `v0.3.1`:** the app is published at `https://enchi-ko.github.io/miniproject/`
under that policy, with add, advance and reload working against browser storage in a real browser
(`TCP-003`, re-checked after the sprint-3 deploys). CI (`TASK-009`) builds before it tests, scopes
permissions per job, gates deploy to `main`, pins actions by SHA with dependabot rotation, and scans
every emitted file for a runtime origin. Its one withdrawn control is recorded under Technology
Choices.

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
                                                 (app key + quarantine key)
```

Responsibilities:

| Component | Responsibility | Imports |
|-----------|----------------|---------|
| `src/domain/applications.ts` | Types, `STATUS_ORDER`, `STATUS_LABELS`, `labelFor`, validation, `addApplication`, `countByStatus`, `nextStatus`, `advanceApplication` | nothing (framework-free — enforced by a policy test) |
| `src/App.tsx` | Owns the single `applications` array, `saveFailure`, the `loadNotice` and the cross-tab intent flag; renders the failure banner (DES-008) and the load-notice region (DES-012); dispatches advance to the domain; invokes the `?reset` reader once before the first `load()`; subscribes to the `storage` event and **never writes from the listener** (DES-013); a seeded `App` refuses to write (RVW-150, closed) | domain, storage |
| `src/components/ApplicationForm.tsx` | Two fields + submit; renders inline field errors | domain (validation) |
| `src/components/ApplicationList.tsx` | Rows: company, role, status. The status is an **advance button** when a next status exists and plain text at `offer` (DES-006); newest-first render | domain (types, `nextStatus`) |
| `src/components/StatusChips.tsx` | Five chips: four statuses + Total, zero counts included | domain (counts) |
| `src/storage.ts` | The whole storage contract: validated, versioned read returning `LoadResult`; write returning `SaveResult` over `localStorage` (`jobtrack.v1.applications`); quarantine of unreadable payloads (`jobtrack.v1.applications.unreadable`, first copy wins); `serialize()` / `readQuarantine()`; the `?reset` / `?reset=all` reader (DES-005/DES-007, DEC-011, DEC-013, DES-010..DES-013, DEC-015) | domain |

`src/styles/theme.ts` (the token layer added at sprint-1 FIX, `RVW-097`) is not in the table —
styling is not an architectural component. The Pages publish and CI are build/deploy concerns, not
runtime components: `.github/workflows/pages.yml`, `.github/workflows/ci.yml`, `.github/dependabot.yml`
and a Vite `transformIndexHtml` plugin that injects the CSP.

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
  - `nextStatus(status: Status): Status | null` — the transition table, exactly: `pending→applied`, `applied→interview`, `interview→offer`, `offer→null`. No other mapping exists (DEC-005). Returns `null` for an out-of-contract status, which is why `ApplicationList` renders a tampered row as plain text.
  - `advanceApplication(list: readonly Application[], id: string): Application[]` — advances **at most one** entry, the **first** match, and returns the same content otherwise (idempotent at `offer`, unknown id). A `list.map(a => a.id === id ? … : a)` implementation is **wrong**: it advances every match and would breach REQ-004 AC4 and hand React duplicate keys (RVW-116). The advance rule lives here, never in a component (DES-001, DES-007/DEC-011).
  - `labelFor(status: string): string` and `STATUS_LABELS` / `UNKNOWN_STATUS_LABEL` — the label map imported by `App` and `ApplicationList` (documented here since sprint 3; the omission was `RVW-151`/`RVW-061`).
  - **Import policy:** this module imports nothing from `react`, and no component may re-implement validation, counting or advancing.
  - **Known gap in the policy guard (`RVW-152`, open):** `DOMAIN_FUNCTIONS` in `src/policy.test.ts:149` lists `validateDraft`, `addApplication`, `countByStatus` — `nextStatus` and `advanceApplication` are **absent**, so a component could re-implement the advance rule and the policy suite would stay green.

### Interface: storage

- **Provider:** `src/storage.ts` · **Consumer:** `App`
- **Contract (as delivered in `v0.3.0`):**
  - **Constants:** `STORAGE_KEY = 'jobtrack.v1.applications'` · `QUARANTINE_KEY = STORAGE_KEY + '.unreadable'` · `CURRENT_VERSION = 2` · `ENTRY_LIMIT = 500` · `RAW_SCAN_LIMIT = 1000` · `MAX_ID_LENGTH = 64`.
  - **Two keys, one payload.** The primary key holds `{ v: 2, applications: [...] }`. `localStorage` is scoped per **origin**, not per path, so on GitHub Pages the key is shared with every other project under `enchi-ko.github.io`; the namespace designs collisions out (RVW-002). The quarantine key holds the raw bytes of an unreadable payload, written **only when empty — first copy wins** (DES-011), and it protects against *our own* overwrite only: any sibling-origin script can read or delete it. No confidentiality or integrity boundary exists on the shared origin (DEC-015's trust model, stated not implied).
  - `load(): { applications: Application[]; notice: 'unreadable' | 'over-cap' | null; discarded?: number; quarantined: boolean }` — never throws into render, and **arms the session write guard before any `save()`**.
    - Classification: unparseable JSON, a malformed envelope, or `v > CURRENT_VERSION` → `notice: 'unreadable'`, `applications: []`, quarantine attempted, writes blocked.
    - A **valid envelope with invalid entries** → invalid entries dropped, the rest rendered, **no notice** (AC4's class, not AC12's).
    - `validate → drop → cap`: keeps the first **500 valid** entries, scanning at most 1000 raw ones; capping before validation is forbidden (RVW-110). `discarded` counts entries beyond `ENTRY_LIMIT` within the scanned prefix, so a store past `RAW_SCAN_LIMIT` is announced as *at least* that many (RVW-196).
    - The envelope is a **trust input**: `v` and `applications` are read as **own properties**; `v` must satisfy `typeof v === 'number' && Number.isInteger(v) && v >= 1` — no coercion, so `"2"`, `2.5`, `-1`, `1e9`, `null` and a prototype-injected `v` all classify as unreadable (DES-010). Entries are rebuilt field by field and never merged with `Object.assign`/spread-into-defaults (RVW-001). An unknown extra key inside a known version is ignored (forward compatibility).
    - `quarantined` reports whether *this* read left a copy in place (**identical bytes only**), so the notice can say "a copy is kept" only when one is (RVW-194).
  - `save(list: readonly Application[]): { ok: true } | { ok: false; reason: 'quota' | 'unavailable' | 'cap' | 'unreadable' }` — writes the whole array; never throws into a React event handler.
    - `'cap'`: a list longer than `ENTRY_LIMIT` is **refused**, not trimmed (DEC-013/RVW-140).
    - `'unreadable'`: the session is guarded — the payload could not be quarantined, or it is newer than this build and must never be overwritten (DES-010/DES-012, DEC-015).
    - `'quota'` / `'unavailable'`: the store threw; obtained **inside** the `try` because the `localStorage` property getter itself can throw (RVW-117).
    - **Invariant:** a refusal is reported by the caller, not swallowed. `commit()` returns a `SaveResult` and callers announce "… was not saved" (RVW-204).
  - `serialize(list): string` and `readQuarantine(): string | null` — the write form and the read-only accessor behind the copy affordance. There is **no automatic restore**: a wrong restore is worse than a read (DES-011).
  - `applyReset(): void` — the single home of the `?reset` escape hatch, invoked by `App` once before the first `load()`. It matches the parameter by presence (`params.has('reset')`), removes **only this app's keys** (`removeItem`, never `clear()` — the Pages origin is shared), and strips the parameter with `history.replaceState` so a reload, bookmark or shared link cannot wipe again. **Reset is split:** `?reset` removes the primary key and **keeps** the quarantine; only `?reset=all` removes both (DES-011). Any other value behaves as `?reset` — **open, `RVW-156`/`RVW-200`:** `?reset=all` is reachable from a shared link, so the one path that destroys the backup needs a deliberate confirmation. Any refusal (blocked store, refused `replaceState`) is swallowed so reset cannot break the first render.
  - **Seed override (RVW-133, closed):** `App`'s `initialApplications` prop survives **as a test-only seam**; when present the component uses it and skips `load()`, **and refuses to write** (RVW-150 closed at sprint 3). `TST-033` renders `App` with no seed and exercises the real path.
  - **Cross-tab (DES-013):** `App` listens for `storage` events on the app key; a foreign value re-reads and re-renders, the listener **never writes**, and a foreign write arriving while this tab holds unpersisted intent shows "changed in another tab — reload" instead of silently merging. `event.newValue === null` (another tab ran `?reset`) is a real event, not "no change".
- **Documentation debt (`RVW-151`):** paid for the storage module by this carry-over — every exported symbol is named above. What remains open is the *policy* guard (`RVW-152`) and the design file's own per-sprint residue (`RVW-201`/`RVW-202`, repaired here; the sprint-3 file still contains them).

## Data Model

_Carried over sprint to sprint._

| Entity | Key Fields | Relationships |
|--------|-----------|---------------|
| `Application` | `id` (string, unique, ≤ 64 chars, no control characters), `company` (string, trimmed, 1–80 chars), `role` (string, trimmed, 1–80 chars), `status` (`Status`, one of four) | Many applications in one list; the list is the only aggregate — no parent entity |
| Storage payload | `v` (own-property integer ≥ 1; current value 2), `applications` (own-property array of `Application`) | One payload per origin, in one key; no derived counters persisted |

Status set and order (DEC-005, DES-002): `pending` → `applied` → `interview` → `offer` (terminal).

Storage form (DEC-004, DEC-011, DEC-015): the envelope above as JSON under
`jobtrack.v1.applications`; the raw bytes of an unreadable payload under
`jobtrack.v1.applications.unreadable` (first copy wins, cleared only by `?reset=all`). Entry cap 500
valid entries, `RAW_SCAN_LIMIT = 1000`.

**A field addition is now a versioned step.** A bare array (sprint 2's shape) is read as `v: 1` and
migrates on the next write; a payload whose `v` exceeds `CURRENT_VERSION` is unreadable and is
**never** overwritten. This is what closes `RVW-153`, the finding that made `TASK-012`'s
required `deadline` field a store-wiping change; optional-field additions remain a no-op for readers
because unknown extra keys inside a known version are ignored.

## Shared State

_Carried over sprint to sprint._

| Name | Scope (components) | Mechanism | Rationale | Traces |
|------|-------------------|-----------|-----------|--------|
| `applications` | `App` (owner), `ApplicationList`, `StatusChips`, `ApplicationForm` (append) | React state held once in `App`, passed down as props; mirrored to `localStorage` on change | Rows and counts must read the same list — REQ-002 AC4 forbids a count that disagrees with a row. One array prevents a second, drifting copy. | REQ-001, REQ-002, REQ-005 |
| `saveFailure` | `App` (owner), the `role="alert"` banner | React state in `App`, set when `save()` returns `ok:false`, cleared by the next successful save; keyed on a monotonic failure counter so a repeated failure re-announces (sprint-2 FIX, `RVW-141`) | A failed write must be visible and persistent (REQ-005 AC9, DES-008); it is not a toast and not a timer. Since sprint 3 it also covers a **refused** write (`.cap`, `.unreadable`), so "not saved" is announced for a write that never reached the store (RVW-204). | REQ-005 |
| `loadNotice` | `App` (owner), the `role="status"` region above the chips | React state set from **every** `load()` — the initial one and each event-driven re-read — replacing the previous value; `unreadable` clears only on an explicit acknowledgement, `over-cap` clears on the next successful save | A load problem is a different event from a write problem and needs its own surface: telling the user "could not save" when nothing was saved yet is false (DES-012). "Set once" was the failure the design names; a mid-session unreadable payload must not be silent. | REQ-005 AC12, AC13 |
| `hasUnpersistedIntent` | `App` (owner), the foreign-write prompt | React state, set when the user has typed into the form, cleared **only inside `commit()`'s success branch** | Makes a lost update *surfaced* rather than silent (REQ-102, DES-013): a foreign write while this tab has unsaved intent shows "changed in another tab — reload" instead of merging. **Open (`RVW-195b`):** it tracks "typed at least once", not current draft content, so typing and abandoning leaves the session permanently in that mode. | REQ-005 AC14, REQ-102 |
| `lastWritten` | `App` (owner), the storage listener | The last value this tab wrote, kept in a ref; a `storage` event whose `newValue` equals it is this tab's own echo and is ignored | Without it the listener would react to its own write and could loop; with it, a foreign write of identical bytes is indistinguishable from an echo — which is why the *listener-never-writes* claim is pinned by byte equality and wants a `save` spy (RVW-197, open). | REQ-005 AC14 |
| `quarantined payload` | `storage.ts` only | second `localStorage` key, written once | Preserves what the app could not read so a human can recover it (REQ-005 AC12); never overwritten, cleared only by `?reset=all`. | REQ-005 AC12, REQ-102 |
| `fieldErrors` | `ApplicationForm` only | local component state | Per-submission validation feedback (DES-004); nothing outside the form reads it, so it is not shared state | REQ-001 |

## Technology Choices

_Carried over sprint to sprint._

| Area | Choice | Rationale | Alternatives Considered |
|------|--------|-----------|------------------------|
| Language | TypeScript (strict) | Card's stack; the domain types are the contracts above | Plain JS — rejected: no compile-time guard on `Status` |
| Build/UI | Vite + React (major pinned by the committed `package-lock.json`) | Card's stack; static build suits GitHub Pages. Concrete versions come from the lockfile, not a range (RVW-003) | Next.js — SSR/server premise contradicts DEC-003 |
| Base path | `/miniproject/` | GitHub Pages serves `enchi-ko.github.io/miniproject/` (REQ-003 AC2) | Root `/` — breaks at the published URL |
| Persistence | `localStorage`, key `jobtrack.v1.applications`, `v: 2` envelope, quarantine key beside it | Satisfies "survive reload" with no server (DEC-004); namespaced because the Pages origin is shared (RVW-002); versioned in the payload so a field addition cannot wipe the list (DEC-015/RVW-153) | SQLite/Express — excluded by DEC-003; a `v2` key bump — excluded in DEC-015 (two version homes drift, a stale tab never sees the new key) |
| Security policy | Build-time meta CSP injected by a Vite `transformIndexHtml` tag descriptor (`injectTo: 'head-prepend'`), directive set per DEC-010 | GitHub Pages cannot set response headers; a dev-time meta breaks HMR. `head-prepend` is required because Vite emits its module script into `<head>` — a policy placed after the governed content enforces nothing (RVW-112). A string replace is rejected for the same reason | An explicit no-CSP decision — excluded in DEC-010; `frame-ancestors` is unavailable in a meta policy |
| Unit tests | Vitest | Runs the domain module with no browser; component tests only where rendering matters | Jest — heavier config for a Vite project |
| Runtime baseline | Node 20+ / npm 9+ locally; CI and the Pages workflow build on Node 22 | Matches REQ-003 AC1 and the development machine (Node 20.19.4 / npm 9.2.0). **Open (`RVW-185`):** the campaign verified 20.19.4 while the workflows build on 22, so "the same dependency tree" is true of the lockfile, not of the artefact that was published | — |
| Dependency integrity | `package-lock.json` committed; `npm ci` in every automated run; dependency count kept deliberate (Vite, React, Vitest only) | Build-time dependencies are the largest remaining attack surface once the server tier is gone (RVW-003); a public bundle should be reproducible from a lockfile | Floating ranges + `npm install` — non-reproducible build, unclear provenance |
| CI | **`.github/workflows/ci.yml`** (TASK-009, sprint 3, DES-014): `npm ci` → **`npm run build`** → assert `dist/index.html` → the suite with coverage → lockfile-drift check → a shell origin scan over every emitted file; permissions per job; deploy gated to `main`; actions pinned by SHA with weekly dependabot rotation | Build-before-test is what makes the built-output assertions execute instead of skipping (RVW-143); per-job scoping keeps the deployment token off the job that runs repository code (RVW-155); an origin scan in shell is a second net behind `TST-013`, so a test-file edit cannot silently disable it (RVW-184) | Running the Pages deploy's own build as the only gate — excluded: it runs no tests, so it would publish what CI never saw |
| CI — known limit | The **"fail if any test skipped" guard was withdrawn** (`TASK-017`, open). Two runs showed the shell asserting `dist/index.html` while the vitest process reported it missing at the same path, and neither `CI_REQUIRE_BUILD` nor `CI_BUILD_PRESENT` was observed by the spec. What CI does prove today: a build precedes the suite, and a missing artefact fails with a diagnosis | Shipping a guard that cannot be shown to fire would certify a control nobody has demonstrated — the `TST-050`/`RVW-198` defect in the pipeline itself. The honest position is a published limitation plus a pool TASK | Keeping the guard and hoping — excluded in the delivery-day Gate |
| CI — open concession | `pages.yml` deploys with its own build and **no dependency on CI**, so it can publish a commit the suite would reject; lint is not in CI at all | Both are stated in the workflow headers and in `TCP-005`'s concessions, and owned by **no** AC, DEC or TASK — a recorded gap that is still a gap (sprint-3 review, closing paragraph) | Gating the deploy on CI — the untaken alternative; it needs an AC amendment first |
| Runtime origins | Only the origin serving the static files | Matches REQ-003 AC3: no CDN script, no analytics, no third-party runtime fetch. The emitted chunk legitimately carries four XML namespace strings and React 19's error-doc base, allowlisted **with their rationale** in `src/policy.test.ts` and repeated in the CI shell scan | Third-party CDN — would break AC3 and widen the trust boundary for no gain |
| Known legitimate install script | `esbuild`'s binary fetch, documented so a future reviewer does not "fix" it blindly | Vite depends on it; every other `postinstall` is reviewed or disabled where the toolchain allows | — |

## Open Questions

_Only `status: pending` design questions are carried here. **None pending.** The one design question
raised in sprint 1 (`OQ-005`, how a refusal is surfaced) was resolved at DESIGN into `DES-004` and
closed into `REQ-001` AC7 at FIX. `OQ-006` (the deadlines notification channel) resolved at **REQS**
in sprint 3 as `DEC-014`, so it does not appear here either. Sprint 4's REQS writes `REQ-006`; if
that requirement raises a design question (the `deadline` field's shape, the reminder's scheduling
point against the 500-entry read path), it is recorded here at that sprint's DESIGN — not invented
by a carry-over._

## Inform-tier Decisions (sprint 4, accepted)

_None — Inform-tier decisions are per sprint, like `DES-` entries. Sprints 1–3 keep their own._
