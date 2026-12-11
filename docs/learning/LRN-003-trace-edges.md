---
gse:
  type: learning
  id: LRN-003
  title: "Trace edges are promises, not notes"
  sprint: 3
  status: done
  created: "2026-12-11"
  traces:
    derives_from: [RVW-178, RVW-149, LRN-002]
---

# Trace edges are promises, not notes

## The one-sentence version

`tested_by: [TST-015]` does not mean "a test exists". It means **"if this requirement stopped being
true, that specific check would go red"** — and nothing in the file system verifies that promise.

## The audit is one command

```bash
$ grep -rn "TST-015" src/
(no output)
```

That is the whole check. Run against the project after sprint 2's fix, every edge in the seeded
sprint-3 requirements resolves; before the fix, `TST-015` resolved to nothing at all — yet 108 tests
passed at 96.84 % coverage and the requirement it guarded (`REQ-003 AC2`, "the built app is served
from `/miniproject/`") had no test behind it whatsoever.

## Why a false edge is worse than a missing one

A missing edge looks like a gap. Someone notices, someone writes the test.

A false edge looks like **coverage**. It survives review, it survives a green build, and it survives
an audit that asks the wrong question.

Sprint 2 had five reviewers. All five checked for *missing* edges ("does this REQ have a `tested_by`?").
None checked for *false* ones ("does that id resolve?"). The false edge was then inherited by the next
sprint's seed for free.

## Three ways edges fail

| Failure | What it looks like | Instance |
|---|---|---|
| **Phantom** | the id resolves to nothing | `REQ-003 → TST-015`, which never existed (RVW-178) |
| **Stale both ways** | the test exists, the prose says otherwise | `REQ-002 AC1` still read "not asserted anywhere" while `TST-029` exercised it (RVW-149) |
| **Ownership gap** | an artefact points at no owner | 42 open findings with no TASK; in PLAN a finding with `derives_from: []` is the same defect |

The third one is the one that matters next: a findings list is not a plan. A finding with no owning
TASK is an edge pointing at nothing — it will be rediscovered, not fixed.

## The loop worth keeping

At **REQS/TESTS closure** (do the promises point at real checks):

```bash
for id in $(grep -oE 'TST-[0-9]{3}' docs/sprints/sprint-NN/reqs.md | sort -u); do
  grep -rq "$id" src/ || echo "UNRESOLVED: $id"
done
```

At **PLAN closure** (does every carried finding point at a TASK):

```bash
# every open finding should appear in at least one TASK's derives_from
grep -oE 'RVW-[0-9]{3}' .gse/backlog.yaml | sort -u   # what the plan claims
```

## The trap

Edges are written once and read rarely. A test is renamed, a file moves, an id is copied into the next
sprint's seed — and the edge keeps pointing at where the test *used* to be. Resolution has to be
**re-run**, which is why it belongs in a closure checklist (`.gse/config.yaml → review.custom_checks`)
rather than in good intentions.
