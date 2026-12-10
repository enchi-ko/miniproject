---
gse:
  id: LRN-001
  type: learning
  sprint: 1
  status: done
  created: "2026-12-10"
  mode: quick
  topic: "Red → green: why a task's first commit is a failing test"
  traces:
    derives_from: [RVW-094, TASK-002, TASK-003]
---

# Red → green — why the first commit of a task is a failing test

**In one line:** a test you never saw fail is a test you cannot trust, because it may be passing for
a reason unrelated to the behaviour you think you built.

## What happened in your sprint

Two of the three tasks used ATDD, and the git history shows it:

```
73d17af  gse(sprint-01/test): acceptance tests for REQ-001 (TST-001..005, TST-008, TST-010)
2234855  gse(sprint-01/feat): application intake — validateDraft, addApplication, inline field errors
```

`73d17af` is the **red** commit: 23 tests, all failing, for one specific reason — `validateDraft` threw
`not implemented yet`, and the form rendered a `<section>` with no fields at all. The failures were
about missing behaviour, not a broken setup. That distinction matters: a test that fails because the
test itself is wrong teaches you nothing.

`2234855` is the **green** commit. And the check that makes this claim trustworthy is mechanical:

```
git diff --quiet 73d17af 2234855 -- src/domain/applications.add.test.ts   → no change
git diff --quiet 73d17af 2234855 -- src/domain/applications.validate.test.ts → no change
git diff --quiet 73d17af 2234855 -- src/components/ApplicationForm.test.tsx → no change
```

The tests were not edited between red and green. If they had been, "ATDD" would have meant "we wrote
some tests and then adjusted them until they agreed with the code" — which is a very different and much
weaker claim.

## Where the claim was narrower than it read

TASK-002's evidence line said "3 acceptance test files unchanged between red and green". True — and
incomplete. The green commit also **added** a fourth test (`ApplicationForm.roleError.test.tsx`, the
Role-refusal mirror). Two more tests had shipped in the red commit with no TST id at all.

So the honest sentence is: *"the three red acceptance files were untouched; one acceptance test for the
role branch was written with the code."* The review caught this (`RVW-094`) because it compared the
claims against `git diff` instead of reading the summary.

## Why this is worth internalising

- **A passing test is evidence only if you know what would make it fail.** Red-then-green gives you
  that knowledge for free: you saw the failure, so you know the test is sensitive to the behaviour.
- **"It passes" is compatible with "it tests nothing."** Your own contrast test measured an exported
  colour constant rather than the rendered chip — it would have stayed green if the component's colour
  changed (`RVW-027`). Same shape of problem, different level.
- **The same logic applies to invariants.** A policy test that has never been seen to fail is also a
  claim. At FIX I added `import { useState } from 'react'` to the domain module and watched `TST-011`
  fail on purpose — that is the equivalent of red, and it is why the boundary is now enforced rather
  than asserted.

## What to do differently next sprint

1. Commit the failing tests **alone**, with the failing output in the commit body.
2. Run `git diff --quiet <red> <green> -- <the test files>` before claiming ATDD. One command, no
   interpretation needed.
3. When a test must change, say so in the commit and name the finding that forced it — an expectation
   change is a fact, not a footnote.

## Related

- `TST-016`/`TST-017`/`TST-018` now carry the ids of the tests that were previously unlabelled.
- Deferred lesson: *traceability as an executable claim* — re-offered in sprint 2 (declined "not now"
  at FIX start).
