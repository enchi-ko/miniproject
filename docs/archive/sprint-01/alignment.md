---
gse:
  type: alignment
  sprint: 1
  branch: gse/sprint-01/integration
  traces:
    derives_from: [PLN-001]
    implements: [REQ-001, REQ-002, REQ-003, REQ-101]
    decided_by: []
  status: draft
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Alignment — Sprint 1

> Written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode only), after the
> next sprint's starting files were seeded in `docs/sprints/sprint-02/`. It checks that
> requirements and tests still agree across the whole project (all sprints, archive included).
> Read by the next `/gse:plan` Step 0.7 as an Inform display (no question asked).

## Summary

| Measure | Count |
|---|---|
| REQs active (end of sprint) | 4 |
| REQs added this sprint | 4 |
| REQs changed this sprint | 1 |
| REQs retired this sprint | 0 |
| TSTs added this sprint | 18 |

Details: active REQs are `REQ-001`, `REQ-002`, `REQ-003` (functional) and `REQ-101`
(non-functional). All four were created in sprint 1 — this is the project's first sprint with
requirements, so nothing was carried in from an earlier file.
The one changed REQ is `REQ-001`: AC7 was added at DESIGN from `OQ-005 → DES-004` and folded into the
REQ at FIX (`RVW-096`), with `**Changed:** sprint 1` now recording it. TSTs added: `TST-001..TST-015`
at TESTS, plus `TST-016..TST-018` specified retroactively at FIX for three behaviours implemented
during PRODUCE without an id (`RVW-094`).

_Feature slugs inferred during carry-over (REQs that had none):_ none — all four REQs already carried
`application-intake`, `application-list` or `delivery`.

**Two wording corrections made while carrying** (recorded here so they are edits, not silent drift):
`REQ-002` AC1's parenthetical said the end-to-end scenario "is verified in sprint 2"; it now says that
version is **owed** in sprint 2, because no such assertion exists yet. `REQ-101`'s verification status
now also names the end-to-end reload path as owed with TASK-005, and its `Traces` lists TASK-005
alongside TASK-003, which is where the page-load measurement actually lands. No `Status`, `Priority`,
`Since` or acceptance criterion changed, so `**Changed:**` stays as it was; the sprint-1 file keeps the
original wording as the record of what was approved.

## Requirements ↔ Tests

**No problem found.**

`python3 .opencode/tools/project-audit.py --check traceability --json` (run after the sprint-02 files
were seeded, exit code 0):

```json
{
  "audit_version": "0.2.0",
  "timestamp": "2026-12-10T14:30:16.895761+00:00",
  "project_root": "/home/enchi/ai4se/miniproject",
  "phase": "Phase 1 deterministic (checks 1-16)",
  "checks": [
    "traceability"
  ],
  "findings": []
}
```

Residues the deterministic check cannot see, recorded so they are decisions rather than omissions:

- `REQ-101` is validated only by `TST-014`, whose executed instrument is the jsdom proxy. The REQ is
  tagged **unverified** and the Chrome number is owed — the trace edge exists, the evidence does not
  yet. Priority `Should`, so it does not block anything.
- `REQ-002` AC1's sprint-1 verification is unit-level over an injected fixture (`TST-006`, `TST-009`);
  the end-to-end form is owed in sprint 2 with TASK-004 and is now stated as owed inside the AC rather
  than implied as done.
- `TST-015` is declared but executes nothing (`--run TST-015` runs no test); the build assertions are
  evidenced by `npm run build` and `npm run smoke:dev` in campaign `TCP-001`. Listed as technical debt
  in `compound.md`, not as a passing test.

## Design overview changes

- **Architecture Overview** — created; records the client-only SPA (`DEC-003`), the framework-free domain module (`DEC-006`), the `localStorage`-only persistence from sprint 2 (`DEC-004`), and now the two carried invariants that are machine-checked by `src/policy.test.ts`.
- **Component Diagram** — created; five delivered components plus the not-yet-built `src/storage.ts` for TASK-005. `src/styles/theme.ts` (token layer, FIX `RVW-097`) is deliberately not an architectural component.
- **Interface Contracts** — created; `domain/applications` implemented, `storage` written ahead of code (`DES-005`/`DEC-008`, with the `?reset` escape hatch and quota result). Amended at FIX (`RVW-091`): `countByStatus.total` is the sum of the four counts, not `list.length`. Two documented seams remain open — `STATUS_LABELS` is exported but absent from the contract (`RVW-061`), and the quota-message site plus `?reset` reader have no named owner (`RVW-064`).
- **Data Model** — created; one `Application` entity, four named statuses with a single `STATUS_ORDER` (`DEC-005`, `DEC-007`), no derived counters persisted.
- **Shared State** — created; `applications` owned once in `App` (rows and chips must read the same list, `REQ-002` AC4) and `fieldErrors` local to the form.
- **Technology Choices** — created; TypeScript strict, Vite + React pinned by the committed lockfile, base path `/miniproject/`, Vitest, Node 20+/npm 9+, deliberate dependency count, single runtime origin. No choice changed at FIX; the lockfile/`npm ci` integrity row gained its rationale from `RVW-003`/`DEC-008`.

## Carried open questions

| OQ ID | Question | From file |
|---|---|---|
| — | None pending | — |

All five questions raised so far are resolved: `OQ-001` and `OQ-002` at REQS (`DEC-005`), `OQ-003`
and `OQ-004` at PLAN (`DEC-003`, `DEC-004`), `OQ-005` at DESIGN (`DES-004`, closed into `REQ-001` AC7
at FIX). Their records stay in `docs/intent.md` and `docs/sprints/sprint-01/reqs.md`; only pending
entries are carried, and there are none.

## REQ id guard

No REQ id lost: OK

The check compared `docs/sprints/sprint-01/reqs.md` against the seeded
`docs/sprints/sprint-02/reqs.md` (carry-over format, `**Since:**` bullets present) and found no id
present in the former and absent from the latter: `REQ-001`, `REQ-002`, `REQ-003`, `REQ-101` are all
carried, none retired. No override DEC was needed.
