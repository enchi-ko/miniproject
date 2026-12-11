---
gse:
  type: alignment
  sprint: 3
  branch: gse/sprint-03/integration
  traces:
    derives_from: [PLN-003]
    implements: [REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-101, REQ-102]
    decided_by: []
  status: draft
  created: "2026-12-11"
  updated: "2026-12-11"
---

# Alignment — Sprint 3

> Written by `/gse:compound` Step 4.5 — Sprint Consolidation (Full mode only), after the
> next sprint's starting files were seeded in `docs/sprints/sprint-04/`. It checks that
> requirements and tests still agree across the whole project (all sprints, archive included).
> Read by the next `/gse:plan` Step 0.7 as an Inform display (no question asked).

## Summary

| Measure                          | Count |
|----------------------------------|-------|
| REQs active (end of sprint)      | 7 |
| REQs added this sprint           | 1 |
| REQs changed this sprint         | 3 |
| REQs retired this sprint         | 0 |
| TSTs added this sprint           | **13 declared / 12 executable** |

Details: the seven active REQs are `REQ-001`, `REQ-002`, `REQ-003` (functional), `REQ-004`,
`REQ-005` (functional), `REQ-101` (non-functional, performance) and `REQ-102` (non-functional,
reliability — **added this sprint**). `REQ-102` ("no stored application is ever lost silently") was
written at sprint-3 REQS as the NFR that the four new acceptance criteria serve; it is the project's
first requirement whose *measurement* is a set of other requirements' criteria plus one manual pass.

Changed: `REQ-002` (AC1's verification note discharged by `TST-029`, `RVW-149`), `REQ-003` (AC4
added — the CSP criterion the project shipped without, `RVW-148`; AC5 added — the CI contract
`TASK-009` implements), `REQ-005` (AC11–AC14 added — the storage contract; AC12's reset scope
corrected to the split reset at TASK-014 closure). Each carries `**Changed:** sprint 3` naming what
changed. **No requirement was retired**, so `## Retired Requirements` stays empty and nothing moved
into it.

TSTs added: `TST-040..TST-052` — **13 declared** in `test-strategy.md`. **12 resolve to a test**:
every id from `TST-040` to `TST-050` and `TST-052` appears in a file under `src/` (resolved by
grep, not by the register). **`TST-051` resolves to nothing**: it is the Chrome page-load
measurement, declared at TESTS and never written, owed by `TASK-008`. All definitions stay in
`docs/sprints/sprint-03/test-strategy.md` — test definitions are not carried.

_Feature slugs inferred during carry-over (REQs that had none):_ **none** — all seven already carry a
slug (`application-intake`, `application-list`, `delivery`, `status-lifecycle`, `persistence`), and
`REQ-102` reused `persistence` rather than creating a new one.

**Files left untouched in `docs/sprints/sprint-04/`:** none — the folder did not exist before this
run, so all three files are new and none held non-seeded content that could have been overwritten.

**Sprint-3 source files not edited by this run:** `reqs.md`, `design.md`, `test-strategy.md`,
`review.md`, `release.md` and `plan-summary.md` are byte-identical to what delivery left. Only
`compound.md` and this file were written into `docs/sprints/sprint-03/`.

## Requirements ↔ Tests

**No problem found.**

`python3 .opencode/tools/project-audit.py --check traceability --json` (run after the sprint-04 files
were seeded, 2026-12-11T13:42:27Z, exit code 0):

```json
{
  "audit_version": "0.2.0",
  "timestamp": "2026-12-11T13:42:27.071193+00:00",
  "project_root": "/home/enchi/ai4se/miniproject",
  "phase": "Phase 1 deterministic (checks 1-16)",
  "checks": [
    "traceability"
  ],
  "findings": []
}
```

**Three `tested_by` / `implemented_by` edges were repaired during the carry-over**, because the
sprint-3 file stated things that had become false. Recorded here so they are edits, not silent drift;
the sprint-3 `reqs.md` keeps its wording as the record of what was approved, and **no acceptance
criterion, `Status`, `Priority`, `Since` or `Changed` was rewritten** (a trace edge is not a change
to a requirement):

| REQ | Correction | Why it is true now |
|---|---|---|
| `REQ-003` | `+ TST-050` in `tested_by` | `TST-050` resolves in `src/policy.test.ts` and its docblock reads `Validates: REQ-003 (AC5) · Enforces: DES-014`. AC5 was added this sprint *because of* `TASK-009`, and the test that asserts the CI contract was never added to the requirement's trace line — although `review.md`'s own frontmatter lists it. |
| `REQ-005` | `+ TASK-014` in `implemented_by`; `+ TST-040..TST-049` in `tested_by` | Sprint 3 added AC11–AC14 to this REQ. Every one is executed by a test whose docblock declares `Validates: REQ-005 (AC11..AC14)` (`storage.contract.test.ts`, `StorageContract.test.tsx`), and the tasks that implement them (`TASK-014`) traces back to `REQ-005`. The requirement still listed only its sprint-2 edges, so its four newest acceptance criteria had no test edge at all. |
| `REQ-102` | `tested_by (— filled at TESTS)` → `(TST-046, TST-047)` | TESTS closed without filling the placeholder, leaving a **Must** NFR whose only trace line said "later". `TST-046` and `TST-047` both declare `Validates: …, REQ-102`. This is the `RVW-178` shape one level up: a placeholder that reads as coverage. |

One further carry-over edit, **note-only and recorded here because it is not a trace edge**: `REQ-004`'s trailing `Carried drift (RVW-145)` bullet said "sprint 3 TESTS should reconcile the two", which sprint-3 TESTS half-did (it rewrote the *strategy's* wording). The bullet now says so and names what remains unreconciled — the acceptance criterion's own sentence and `TST-031`'s docblock. **AC6's text is untouched**; correcting it is a REQS act for sprint 4. No other requirement's prose was altered: `REQ-001`, `REQ-002` and `REQ-101` are byte-identical to the sprint-3 file.

**Deliberately not added, and why:**

- **`TST-051`** (Chrome page-load measurement) is **not** an edge on `REQ-101`, although
  `test-strategy.md` declares it. It resolves to no file under `src/`. An edge to a test that does
  not exist is the defect `RVW-178` cost a sprint to remove; `REQ-101` stays **unverified** and
  `TASK-008` owns the measurement.
- **`TST-052`** (the advance-control / chip visual grammar, `RVW-159`) exists and passes in
  `src/components/AdvanceStatus.test.tsx`, but declares **no** `Validates:` REQ anywhere — not in
  the register, not in its docblock. It has no requirement to attach to; inventing one would be the
  same false edge in the other direction. Recorded here as the mirror case: **a test with no edge**
  is as invisible as an edge with no test, because the deterministic check only asks whether every
  REQ has a test and whether every named TST resolves to a REQ.

**Residues the deterministic check cannot see**, recorded so they are decisions rather than omissions:

- **The audit does not read `src/` at all.** It parses `### TST-` sections and `- **Validates:**`
  bullets in `test-strategy.md` files. All 51 distinct TST ids that exist (001–050, 052) were
  resolved against `src/` by grep in this run; the tool would have reported "clean" whether or not
  they resolved. This is why the three repairs above were invisible to it: the tool saw REQ-005
  with *some* TST, and `TST-046` pointing at a real REQ. It answers "does the graph close", not
  "is the graph true".
- **`TST-038`'s docblock contradicts the requirement.** `src/policy.test.ts` says
  `Validates: REQ-003 (AC3) · enforces DEC-008, DEC-011`; sprint-3 REQS moved that edge to
  `REQ-005` ("`TST-038` was wrongly traced here … the edge is moved, not deleted"). The requirement
  now says `REQ-005`; the test still says `REQ-003`. The edge was moved in the file that records the
  decision and not in the code that makes the claim. `TASK-016` ("make the state files say what is
  true") is the natural owner; no code change is implied, only a comment.
- **`REQ-101` remains unverified.** Its only test (`TST-014`) is the jsdom proxy, 341.5 ms against a
  200 ms target — not evidence either way. Priority `Should`, so it blocks nothing; `TASK-008` owns
  the Chrome measurement. This is unchanged from sprint 2 and is the oldest open item in the file.
- **`RVW-199` — `REQ-102`'s measurement is half-owed.** Two of its four scenarios are
  covered by executed tests (`TST-046` over-cap, `TST-047` cross-tab model); the **manual two-tab
  pass** has never been recorded in a real browser. `REQ-102` is **Must**, so this is the one Must
  requirement with an unobserved scenario, and it is the reason `REQ-102` is "covered with a
  residual" rather than satisfied.
- **`REQ-004` AC6's wording** still says keyboard activation is verified at integration level while
  `TST-031` declines to fire key events (a native `<button>` activates by platform behaviour).
  Sprint-3 TESTS reconciled the *strategy's* wording (`RVW-145`); the acceptance criterion's own
  sentence was left as approved. It is a wording defect in a requirement, i.e. a REQS act, not a
  carry-over edit.
- **The `Cf` rule (`REQ-005` AC5's predicate) has no acceptance criterion** (`RVW-203`, and
  `RVW-170` for the bidi case). Three artefacts disagree about which task owns it (`TASK-014`'s
  description, `reqs.md:163` → `TASK-015`, `review.md` RVW-203 → "the code absorbs it"). Sprint-4
  REQS writes the criterion and settles the owner; a carry-over must not invent either.

## Design overview changes

_Changes this sprint to the carried-over overview sections of `design.md`, one line each. Three of
them repair statements delivery falsified or that the review had already recorded (`RVW-201`,
`RVW-202`) — the sprint-3 file keeps them, and the findings' `open` statuses are untouched because
closing a finding is not a `/gse:compound` act._

- **Architecture Overview** — added the storage contract as the second boundary (`v: 2` envelope,
  classification of unreadable vs partial-invalid, quarantine, write refusal) and updated the
  delivered status from `v0.2.0` to `v0.3.1` with what CI now does. Previously the section described
  a system whose storage was unversioned.
- **Component Diagram** — `src/App.tsx`'s row now names the three state pieces it gained
  (`loadNotice`, the cross-tab intent flag, the seeded-write refusal) and `src/storage.ts`'s row
  names the envelope, the quarantine key and the two new accessors. The diagram itself is unchanged:
  sprint 3 added no component, which is itself the finding — every review finding sat on a *seam*
  between existing components.
- **Interface Contracts** — the storage contract was rewritten to the delivered shape:
  `load(): LoadResult` with `notice`/`discarded`/`quarantined`, `save()` with **four** reasons
  (`quota | unavailable | cap | unreadable`), `applyReset()`'s **split** semantics
  (`?reset` keeps the quarantine, `?reset=all` clears it — `RVW-202` said it removed both),
  `serialize`/`readQuarantine`, and the quarantine key's trust model. `RVW-150` (seed guard) and
  `RVW-153` (no schema version) are marked **closed**; `RVW-152` (the policy guard omits
  `nextStatus`/`advanceApplication`) stays **open**, with its line reference corrected from `:52` to
  `:149`. The domain contract also gained `labelFor`/`STATUS_LABELS`, which were used but
  undocumented (`RVW-151`/`RVW-061`), so that one documentation debt is now paid for the storage and
  domain modules.
- **Data Model** — the payload became an entity: `v` (own-property integer ≥ 1, current 2) +
  `applications`, with the quarantine key beside it, and the explicit statement that a field
  addition is now a versioned step (which is what unblocks `TASK-012`).
- **Shared State** — the table was rebuilt from the code, closing `RVW-201`: `loadNotice` no longer
  says "set once" (the failure DES-013 names) but "set from every `load()`"; `crossTab`'s mechanism
  is stated as `lastWritten` (the echo guard) with its residual risk named (`RVW-197`), and
  `hasUnpersistedIntent` is listed with its open half-fix (`RVW-195b`). The `saveFailure` row now
  says it also covers **refused** writes (`.cap`, `.unreadable`), which is what RVW-204 forced.
- **Technology Choices** — the "CI: **None**" row was replaced by the delivered workflow, including
  the honest limit (`TASK-017`: the fail-on-skip guard withdrawn) and the two open concessions
  (`pages.yml` can publish a commit CI would reject; lint is not in CI). `RVW-185` (Node 20 verified
  vs Node 22 built) stays **open**, and the runtime-origin row now names the allowlist and why its
  entries are inert.

## Carried open questions

**None.** Six questions have been raised and six resolved: `OQ-001`/`OQ-002` at REQS (`DEC-005`),
`OQ-003`/`OQ-004` at PLAN (`DEC-003`/`DEC-004`), `OQ-005` at DESIGN (`DES-004`), and **`OQ-006` at
sprint-3 REQS (`DEC-014`)** — the Notification API fires while the app is open, the in-app indicator
stays as fallback, and "cannot fire while the tab is closed" is stated in the acceptance criteria.

Nothing is carried into `docs/sprints/sprint-04/reqs.md` or `design.md` as pending. The full records
stay in `docs/intent.md` (`OQ-001`, `OQ-002`, `OQ-003`, `OQ-004`, `OQ-006`, all `status: resolved`)
and `OQ-006`'s resolution text, answer, confidence and traces stay in
`docs/sprints/sprint-03/reqs.md` §Open Questions — the sprint-4 file says so explicitly rather than
restating it. `OQ-005` is the one exception: it was raised at sprint-1 DESIGN (not in `intent.md`)
and its record lives in `docs/sprints/sprint-01/{reqs,design}.md`, resolved into `DES-004`.

**Not an open question, but stated for the next PLAN:** `REQ-006` (deadlines) is **owed at sprint 4**
and does not exist in the seeded file; `TASK-012` (3 points) is the whole sprint-4 envelope with no
reserve. `RVW-153` — the finding that made a required `deadline` field a store-wiping change — is
**closed**: `CURRENT_VERSION = 2` exists and a downgrade is refused rather than overwritten.

## REQ id guard

No REQ id lost: OK

The check compared `docs/sprints/sprint-03/reqs.md` against the seeded
`docs/sprints/sprint-04/reqs.md` (carry-over format, `**Since:**` bullets present on all seven) and
found no id present in the former and absent from the latter: `REQ-001`, `REQ-002`, `REQ-003`,
`REQ-004`, `REQ-005`, `REQ-101` and `REQ-102` are all carried, none retired. No override DEC was
recorded and no Gate was needed. Sprint 1 and sprint 2 are still in `docs/sprints/`; `docs/archive/`
was empty before this run and now holds sprint 1 (Step 5 archival), which the check reads too — the
verdict is unaffected.
