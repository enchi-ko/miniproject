---
gse:
  type: design
  sprint: 2
  branch: gse/sprint-02/integration
  traces:
    derives_from: [PLN-001]
    implements: [REQ-001, REQ-002, REQ-003, REQ-101]
    tested_by: [TST-011, TST-012, TST-013]
    decided_by: [DEC-003, DEC-004, DEC-006, DEC-007, DEC-008]
  status: seeded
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
| `src/App.tsx` | Owns the single `applications` array; composes the three components | domain |
| `src/components/ApplicationForm.tsx` | Two fields + submit; renders inline field errors | domain (validation) |
| `src/components/ApplicationList.tsx` | Rows: company, role, status | domain (types) |
| `src/components/StatusChips.tsx` | Five chips: four statuses + Total, zero counts included | domain (counts) |
| `src/storage.ts` | Read/write the array (sprint 2, TASK-005) | domain |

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
  - `nextStatus(status: Status): Status | null` — sprint 2 (TASK-004); `null` at `offer` so Offer is terminal (DEC-005). **Not built yet.**
  - **Import policy:** this module imports nothing from `react`, and no component may re-implement validation, counting or advancing.
  - **Not in this contract, delivered anyway:** `STATUS_LABELS` is a public export of this module (`RVW-061`); sprint 2 should either document it here or make it internal.

### Interface: storage (sprint 2, not built)

- **Provider:** `src/storage.ts` · **Consumer:** `App`
- **Contract:**
  - **Key:** `jobtrack.v1.applications` — versioned and app-specific. `localStorage` is scoped per **origin**, not per path, so on GitHub Pages this key is shared with every other project published under `enchi-ko.github.io`; the namespace designs collisions out (RVW-002).
  - `load(): Application[]` — returns `[]` when nothing is stored or the stored JSON is unreadable. **It is a validation boundary, not a parse boundary:** parse, require an array, then validate each entry field by field — `id` a string, `company`/`role` strings re-trimmed and re-checked against the 1–80 bound, `status` ∈ `STATUS_ORDER`. Fresh objects are built field by field; parsed entries are **never** merged with `Object.assign`/spread-into-defaults (`__proto__` pollution, RVW-001). Invalid entries are dropped, the entry count is capped, and an unknown `status` is dropped rather than defaulted (a defaulted `hired` would otherwise count as a fifth key and break REQ-002 AC4).
  - `save(list: readonly Application[]): { ok: true } | { ok: false; reason: 'quota' }` — writes the whole array; a `QuotaExceededError` is caught and **returned**, not thrown into a React event handler, so `App` can surface it (with DEC-005's append-only growth, an unreported quota failure is silent data loss).
  - Invariants: stored values use the named `Status` strings (DES-002); `load()` never throws into render and never returns a value outside the `Application` contract; only normalized objects reach React.
  - **Escape hatch:** a `?reset` query parameter clears the key (and the README documents the devtools equivalent). Without it, DEC-005's no-delete rule plus a poisoned blob would leave the page permanently unusable.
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
