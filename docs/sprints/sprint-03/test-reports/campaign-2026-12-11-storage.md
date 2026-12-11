---
gse:
  id: TCP-004
  type: test-campaign
  title: "Sprint 3 TASK-014 — storage contract v2 — 2026-12-11"
  sprint: 3
  status: done
  created: "2026-12-11"
  author: agent
  traces:
    derives_from: [TASK-014, DES-010, DES-011, DES-012, DES-013, DEC-015]
    implements: [REQ-005, REQ-102]
---

# Test campaign — TASK-014

Recorded from `gse/sprint-03/feat/storage-contract` at `ebc1c96`, before review. Produced `atdd`:
acceptance tests committed first (`8fa073f`), 46 of 47 failing for the right reason.

## Results (orchestrator re-run)

| Command | Exit | Result |
|---|---|---|
| `npm run build` | 0 | dist emitted; built-output specs therefore executed |
| `npm run test:coverage` | 0 | **166 passed (166) in 19 files** — Lines **97.55 %** (319/327), Statements 94.25 %, Branches 89.11 %, Functions 93.42 %; 60/60 floor untouched |
| `npm run typecheck` | 0 | clean |
| `npm run lint` | 0 | clean |

Declared-vs-implemented check: TST-040..049 and TST-052 each resolve to at least one test file.

## Mutation checks (revert → observe → restore)

| Reverted behaviour | Test that failed | Message |
|---|---|---|
| malformed envelope treated as readable | TST-042 (5 cases) | `expected null to be 'unreadable'` |
| quarantine always overwrites | TST-043 | `expected 'second…' to be 'first…'` |
| incidental save clears every notice | TST-045 | notice gone after an unrelated add |
| listener calls `commit()` on a foreign write | TST-047 | store rewritten with the stale array |

## What this campaign does NOT prove

- **Two tabs are modelled in one jsdom realm.** The write guard is module-scoped in tests; real tabs are
  separate realms. TST-047 proves the listener does not write and that a foreign value is surfaced — it
  does not prove browser behaviour. A manual two-tab pass is owed (REQ-102's measurement).
- **The metered page-load path is still unmeasured** — TST-051 is TASK-008/TASK-013's.
- **The CI contract (TST-050) does not exist yet** — TASK-009 is next in this sprint.
- **`Cf` refusal is literal:** emoji ZWJ sequences (U+200D) are rejected in company/role. Documented and
  asserted; whether that is acceptable is a decision, not a bug (flagged into review).
