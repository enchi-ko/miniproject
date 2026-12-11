---
gse:
  type: alignment
  sprint: 2
  branch: gse/sprint-02/integration
  traces:
    derives_from: [PLN-002]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-101]
    decided_by: []
  status: draft
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Alignment — Sprint 2

> Written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode only), after the
> next sprint's starting files were seeded in `docs/sprints/sprint-03/`. It checks that
> requirements and tests still agree across the whole project (all sprints, archive included).
> Read by the next `/gse:plan` Step 0.7 as an Inform display (no question asked).

## Summary

| Measure | Count |
|---|---|
| REQs active (end of sprint) | 6 |
| REQs added this sprint | 2 |
| REQs changed this sprint | 1 |
| REQs retired this sprint | 0 |
| TSTs added this sprint | 21 |

Details: the six active REQs are `REQ-001`, `REQ-002`, `REQ-003` (functional), `REQ-004`,
`REQ-005` (functional, added this sprint) and `REQ-101` (non-functional). Added at REQS on
2026-12-10: `REQ-004` (advance an application's status, 7 ACs) and `REQ-005` (persistence, 10 ACs).
Changed: `REQ-001` — AC5 now names the unit (80 UTF-16 **code units**, measured after trimming),
closing `RVW-036`, so its `**Changed:**` reads `sprint 2`. No requirement was retired, so nothing
moved to `## Retired Requirements`.

TSTs added: `TST-019..TST-039` (21 definitions) at TESTS. All 21 stay in
`docs/sprints/sprint-02/test-strategy.md` — test definitions are not carried. `TST-SPEC` fired
automatically when the register passed 20 entries and produced 1 HIGH (`TST-037` named its directive
set by reference instead of literally; `DEC-010` amended) + 7 MEDIUM + 2 LOW, all applied before
`/gse:produce`.

_Feature slugs inferred during carry-over (REQs that had none):_ **none** — all six already carried
a slug (`application-intake`, `application-list`, `delivery`, `status-lifecycle`, `persistence`), and
the two new REQs reused existing slugs rather than creating new ones.

**Files left untouched in `docs/sprints/sprint-03/`:** none — the folder did not exist before this
run, so all three files are new and none held non-seeded content that could have been overwritten.

## Requirements ↔ Tests

**No problem found.**

`python3 .opencode/tools/project-audit.py --check traceability --json` (run after the sprint-03 files
were seeded, 2026-12-11T11:03:38Z, exit code 0):

```json
{
  "audit_version": "0.2.0",
  "timestamp": "2026-12-11T11:03:38.050125+00:00",
  "project_root": "/home/enchi/ai4se/miniproject",
  "phase": "Phase 1 deterministic (checks 1-16)",
  "checks": [
    "traceability"
  ],
  "findings": []
}
```

**Three `tested_by` edges were corrected during the carry-over**, because the sprint-2 file stated
things that had become false. Recorded here so they are edits, not silent drift; the sprint-2
`reqs.md` keeps the original wording as the record of what was approved, and no `**Changed:**` was
rewritten (a trace edge is not an acceptance-criterion change):

| REQ | Correction | Why it is true now |
|---|---|---|
| `REQ-002` | `+ TST-029` in `tested_by`; AC1's parenthetical rewritten from "owed in sprint 2 and is not yet asserted anywhere" to "now asserted by `TST-029`" | `RVW-149` — `TST-029` renders the App over a mixed-status list and recounts the chips after an advance, which is exactly AC1's end-to-end form. Carrying "not asserted anywhere" would have carried a falsehood. |
| `REQ-003` | `+ TST-037, TST-038` in `tested_by`; `implemented_by` now names `TASK-007` alongside `TASK-001` | `RVW-149` / `RVW-148` — both tests exist and both validate this REQ. Note `TST-015` is now genuinely executable: it was encoded at sprint-2 FIX (`4bd54fa`) after `RVW-178` found the edge pointed at nothing. |
| `REQ-005` | `+ TST-038, TST-039` in `tested_by` | `RVW-149` — the mechanism scan and the render-path half of AC3 existed but were missing from the requirement's trace line. AC9's note was also extended to name `DEC-013`'s third failure reason (`'cap'`). |

Residues the deterministic check cannot see, recorded so they are decisions rather than omissions:

- **`RVW-148` is still open, deliberately.** The CSP shipped as a security control with **no
  acceptance criterion**; `TST-037`/`TST-038` are traced to `REQ-003` AC3, which describes neither a
  meta policy nor a mechanism scan. Adding an AC is a **REQS act**, not a carry-over, so it was not
  invented here. The seeded `reqs.md` carries the gap as an explicit note under `REQ-003`.
- **`REQ-101` remains unverified.** Its only test (`TST-014`) is the jsdom proxy, which measured
  341.5 ms against a 200 ms target and is not evidence either way. The Chrome measurement is owed and
  owned by `TASK-008` (pool). Priority `Should`, so it blocks nothing.
- **`REQ-004` AC6's verification level disagrees with `TST-031`** (`RVW-145`, LOW): the AC says
  keyboard activation is integration-verified; the test declines to fire key events because a native
  `<button>` activates by platform behaviour. The defect is in the strategy's wording, not the app.
  Carried as a note under `REQ-004` for sprint-3 TESTS.
- **Two register gaps** (`RVW-145`, `RVW-159`) are stated in the seeded `test-strategy.md` rather
  than silently carried: one TST names no id, and one pins JS `mouseenter` instead of CSS `:hover`.
- **`TST-019..039` are implemented** — `review.md` records that every declared TST in that range is
  present and the campaign executed them. The one test without an id is the `mouseenter` case above.

## Design overview changes

_Changes this sprint to the carried-over overview sections of `design.md`. All six were edited at
sprint-2 DESIGN and then updated again during this carry-over to remove claims that delivery had
falsified (`RVW-151`)._

- **Architecture Overview** — sprint 2 added the build-time CSP (`DEC-010`) and the `localStorage`
  read boundary as a fourth input to the sink/validation boundary; the carry-over added the delivered
  status of `v0.2.0` and the live URL, because the section described a system that had not shipped.
- **Component Diagram** — `src/storage.ts` moved from "does not exist yet, arrives with TASK-005" to
  a delivered row with its real responsibilities (`load`, `save`, the `?reset` reader); the Pages
  publish is recorded as a build/deploy concern, not a runtime component.
- **Interface Contracts** — storage left its "sprint 2, not built" heading; `save()` gained the third
  failure reason `'cap'` (`DEC-013`); `advanceApplication` lost its "**Not built yet**" marker. Three
  gaps were **added** rather than removed, because they are real: `RVW-152` (the policy guard omits
  `nextStatus`/`advanceApplication`), `RVW-150` (the seed guard covers the read path only) and
  `RVW-153` (no payload schema version). The contract's **documentation debt is still open**
  (`RVW-151`: `labelFor`, `applyReset`, `SaveFailureReason`, `SaveResult`, `nextStatus`'s
  out-of-contract `null`, and `STATUS_LABELS` from `RVW-061`) and is stated as such in the seeded file.
- **Data Model** — one line added: the payload carries no schema version, so any sprint-3 field
  addition must settle versioning first (`RVW-153`, a confirmed `TASK-012` blocker).
- **Shared State** — `saveFailure` now records that it is keyed on a monotonic failure counter so a
  repeated failure re-announces (sprint-2 FIX, `RVW-141`); the `banner` row's trace list gained
  `REQ-005` and its `applications` row gained the storage mirror.
- **Technology Choices** — two rows added (the build-time CSP mechanism and `CI: none`), and the
  runtime baseline row now carries `RVW-185`'s gap: the campaign verified Node 20.19.4 while the
  workflow builds on Node 22.

## Carried open questions

| OQ ID  | Question | From file |
|--------|----------|-----------|
| OQ-006 | Deadlines with a due-date reminder: in-app only, browser notification while the tab is open, or a reminder that fires while the app is closed (service worker + push, not available from the static host alone)? | `docs/intent.md` (raised 2026-12-11; carried into `docs/sprints/sprint-03/reqs.md`) |

`OQ-006` is `status: pending`, `resolves_in: REQS`, `impact: scope-shaping`. It was raised by the user
during TASK-007 production, captured as `TASK-012` (3 pts, DRAFT acceptance criteria) and recorded as
`DEC-012`. It governs the sprint-3 scope, the `Application` data model and whether "no backend"
survives as a boundary. **It is the only open question in the project** — `OQ-001..OQ-005` are
resolved and their records stay in `docs/intent.md`.

**Blocking dependency stated for the next PLAN:** `RVW-153` (no payload schema version) must be
settled before `TASK-012`'s `deadline` field lands, or every stored entry fails `normalizeEntry` on
first load and the user's whole list degrades to the empty state.

## REQ id guard

No REQ id lost: OK

The check compared `docs/sprints/sprint-02/reqs.md` against the seeded
`docs/sprints/sprint-03/reqs.md` (carry-over format, `**Since:**` bullets present on all six) and
found no id present in the former and absent from the latter: `REQ-001`, `REQ-002`, `REQ-003`,
`REQ-004`, `REQ-005` and `REQ-101` are all carried, none retired. No override DEC was recorded and no
Gate was needed.
