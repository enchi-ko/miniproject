---
gse:
  type: design
  sprint: 1
  branch: gse/sprint-01/integration
  traces:
    derives_from: [PLN-001]
    implements: [REQ-001, REQ-002, REQ-003, REQ-101]
    tested_by: []
    decided_by: [DEC-003, DEC-004, DEC-005, DEC-006, DEC-007]
  status: approved
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Design — Sprint 1

> Two kinds of sections (deliberate split). The six **system overview** sections
> (Architecture Overview, Component Diagram, Interface Contracts, Data Model, Shared State,
> Technology Choices) are carried over sprint to sprint. **DES- decisions** and
> Inform-tier decisions are per sprint.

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

## Design Decisions

_Per sprint — the DES- decisions taken in this sprint (not carried to the next sprint)._

### DES-001 — Framework-free domain module behind the React UI

- **Context:** REQ-002 AC1 and REQ-101 both need a list/count path that can be exercised without UI reachability — sprint 1 has no way to produce an "Applied" application or 500 stored entries through the interface. React is a heavy UI framework, so without a boundary every rule is only reachable by rendering. (Design constraint handed over from the REQS quality pass, RVW-001/RVW-002.)
- **Options Considered:**
  1. Plain domain module (`src/domain/applications.ts`) + React components — testable without rendering; small indirection cost.
  2. Logic inside React components/hooks — fewer files; count logic only testable through a render (jsdom + testing-library), and the 500-application fixture gets awkward.
- **Decision:** Option 1.
- **Rationale:** Turns two otherwise-unverifiable acceptance criteria into plain unit tests, and keeps the rules in one place as sprint 2 adds advancing and storage.
- **Trade-offs:** One extra directory and an import boundary to respect; trivial UI apps can carry that boundary without benefit, but this one is required to meet its own criteria.
- **Enforced invariants:** (a) the domain module imports nothing from `react`; (b) no user-controlled text ever reaches a raw-HTML sink — every `company`, `role`, field error and storage-read value is rendered as a React text child; no `dangerouslySetInnerHTML`, no `innerHTML`, no `eval`. Both are checked by the same policy test, with `react/no-danger` at error level in the lint config (security pass RVW-004).
- **Implements:** REQ-001, REQ-002, REQ-101
- **Status:** accepted — recorded as **DEC-006**

### DES-002 — Status as a named string with one explicit order array

- **Context:** `data-model` is in `config.yaml → decisions.always_gate`, so the status representation is a Gate decision. REQ-002 counts per status and (sprint 2) the advance action both depend on it; DEC-005 fixes the set and its order.
- **Options Considered:**
  1. `'pending' | 'applied' | 'interview' | 'offer'` with `STATUS_ORDER` as the single source of order — readable in storage, adding a status later never corrupts stored entries.
  2. Numeric index 0–3 — advancing is `+1`; inserting a status later shifts every stored number, and a bare `2` in storage means nothing to a human.
- **Decision:** Option 1.
- **Rationale:** Browser storage is the only store (DEC-004) and the user may inspect it directly; readable values are then part of the data's contract. The order lives in exactly one array, so DEC-005's linear chain is expressed once.
- **Trade-offs:** Advancing needs an index lookup rather than arithmetic — one line, and it keeps the order authoritative.
- **Implements:** REQ-002, REQ-001
- **Status:** accepted — recorded as **DEC-007**

### DES-003 — One applications array, counts always derived

- **Context:** REQ-002 AC4 requires that no count can disagree with the rows shown. Storing counters alongside the list would let them drift.
- **Options Considered:**
  1. Derive counts from the single `applications` array on every render (cheap at the required scale).
  2. Keep an incrementally updated counter map — faster in theory, drifts in practice after any missed update.
- **Decision:** Option 1.
- **Rationale:** Adequate performance (REQ-101 targets 500 entries at <200 ms) with no possibility of divergence.
- **Trade-offs:** Recomputation per render; measurable, and the metric exists precisely to check it.
- **Implements:** REQ-002, REQ-101
- **Status:** accepted

### DES-004 — Field-level inline validation messages

- **Context:** OQ-005 — the card requires a submission to be "refused" without saying what she sees.
- **Options Considered:**
  1. Inline message under the offending field.
  2. Disabled submit button until both fields are non-empty.
  3. Silent refusal.
- **Decision:** Option 1.
- **Rationale:** Makes refusal visible and therefore demonstrable; a silent refusal reads as a broken button in front of an audience.
- **Trade-offs:** An error state to manage in `ApplicationForm` (~0.2 point).
- **Implements:** REQ-001
- **Status:** accepted

### DES-005 — Storage is an untrusted boundary: validated on read, namespaced, failure surfaced

- **Context:** Security pass RVW-001/RVW-002 plus the reliability gap found alongside them. `load()` promised only "parseable"; TypeScript annotations are erased at runtime, so a tampered or stale blob could make the chips stop summing (REQ-002 AC4's invariant), make an advance regress a row, or blank the page permanently — with DEC-005 removing deletion there was no way back in-app. Separately, GitHub Pages project sites share one origin, so `localStorage` is shared with every other project published under `enchi-ko.github.io`, and `save(): void` had no failure path for a quota error.
- **Options Considered:**
  1. Treat the stored blob as untrusted input: validate every entry on read, namespace the key, and surface write failure — a small amount of code, no new dependency.
  2. Trust the store (it is the same user's browser) — cheapest, but a single bad write is durable and unrecoverable.
- **Decision:** Option 1.
- **Rationale:** Browser storage is the only store, so its integrity *is* the app's integrity. Validation on read costs one function and closes three distinct failure modes at once; encryption is explicitly not the answer (no confidentiality asset, and no key to hold).
- **Trade-offs:** A write path that can now report failure needs somewhere to show it (a message, not a crash). Invalid entries are dropped rather than repaired — a corrupt entry is lost, deliberately.
- **Implements:** REQ-002, (sprint 2) TASK-004, TASK-005
- **Status:** accepted — recorded as **DEC-008**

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
  - `nextStatus(status: Status): Status | null` — sprint 2 (TASK-004); `null` at `offer` so Offer is terminal (DEC-005).
  - **Import policy:** this module imports nothing from `react`, and no component may re-implement validation or counting.

### Interface: storage (sprint 2 preview, not built in sprint 1)

- **Provider:** `src/storage.ts` · **Consumer:** `App`
- **Contract:**
  - **Key:** `jobtrack.v1.applications` — versioned and app-specific. `localStorage` is scoped per **origin**, not per path, so on GitHub Pages this key is shared with every other project published under `enchi-ko.github.io`; the namespace designs collisions out (RVW-002).
  - `load(): Application[]` — returns `[]` when nothing is stored or the stored JSON is unreadable. **It is a validation boundary, not a parse boundary:** parse, require an array, then validate each entry field by field — `id` a string, `company`/`role` strings re-trimmed and re-checked against the 1–80 bound, `status` ∈ `STATUS_ORDER`. Fresh objects are built field by field; parsed entries are **never** merged with `Object.assign`/spread-into-defaults (`__proto__` pollution, RVW-001). Invalid entries are dropped, the entry count is capped, and an unknown `status` is dropped rather than defaulted (a defaulted `hired` would otherwise count as a fifth key and break REQ-002 AC4).
  - `save(list: readonly Application[]): { ok: true } | { ok: false; reason: 'quota' }` — writes the whole array; a `QuotaExceededError` is caught and **returned**, not thrown into a React event handler, so `App` can surface it (with DEC-005's append-only growth, an unreported quota failure is silent data loss).
  - Invariants: stored values use the named `Status` strings (DES-002); `load()` never throws into render and never returns a value outside the `Application` contract; only normalized objects reach React.
  - **Escape hatch:** a `?reset` query parameter clears the key (and the README documents the devtools equivalent). Without it, DEC-005's no-delete rule plus a poisoned blob would leave the page permanently unusable.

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

- **OQ-005** — How should a refused submission be surfaced — inline message, disabled submit, or silent refusal?
  - resolves_in: DESIGN
  - impact: cosmetic
  - status: resolved
  - raised_at: REQ-001
  - resolved_at: "2026-12-10"
  - resolved_in: DESIGN
  - answer: "Inline message under the offending field (DES-004)."
  - answered_by: user
  - confidence: Verified (user decision at DESIGN Gate)
  - traces: [DES-004]

## Inform-tier Decisions

> Low-risk autonomous decisions made during design (Step 7 closure).

- Domain module placed at `src/domain/applications.ts` with a policy test forbidding React imports, rather than a separate package — one file boundary is enough at this size.
- Counts returned as `Record<Status, number> & { total: number }` rather than a `Map` — plain objects survive JSON round-trips unchanged when storage lands in sprint 2.
- `Application.id` generated with `crypto.randomUUID()` — available in every target browser, and avoids a dependency.
- Component files kept flat under `src/components/` — no nested feature folders for four components.
- CHIPS render order follows `STATUS_ORDER` then Total, so the display order cannot drift from the data order.

## Security Notes

_LOW-severity design-layer findings kept visible for PRODUCE and REVIEW (Step 5.5)._

- **No raw-HTML sinks (RVW-004):** React escapes text children by default and the design gives it no reason not to — every user-controlled string is rendered as text. This is an invariant now, enforced by `react/no-danger` at error level plus the DES-001 policy test, because the inputs are fully attacker-shaped (≤80 chars is ample for an event-handler payload) and, from sprint 2, also arrive from storage rather than from the form.
- **Not applicable by construction:** CSRF, SQL injection, authn/authz, session management, rate limiting, cookie flags, CSP headers — there is no server, no account, no secret and no runtime network egress (DEC-003, INT-001). CSP on GitHub Pages would only be a `<meta http-equiv>`; its value here is nil until a runtime third-party source ever appears.
- **Reliability carry-over (not a security finding):** `localStorage` is typically capped near 5 MB for the whole shared origin. DEC-005 makes the list append-only, so growth is unbounded and a quota failure is the realistic data-loss path — hence `save()` returning a result rather than throwing (DES-005). Residual growth is accepted for the demo; revisit if the app is used with real applications.
- **Source maps and bundle contents** are public by decision (the source is on GitHub) — not a leak.
