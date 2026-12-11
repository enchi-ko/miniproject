---
gse:
  type: learning
  id: LRN-002
  title: "Three recomputations: how to check your own project records"
  sprint: 2
  status: done
  created: "2026-12-11"
  traces:
    derives_from: [RVW-178, RVW-181, RVW-182, RVW-143, RVW-146]
---

# Three recomputations

Sprint 2 delivered working software and still got its own records wrong in three ways. None of the
errors was a coding mistake — every one was a **document that said something nobody re-derived**.

This note is the habit that catches them. It takes about ten minutes per milestone and works on any
project, with or without an AI.

## The three things to recompute

**1. Counts — count the artefacts, never quote the summary.**

Sprint 2 reported "20 findings carried". The review file contained 42 open: 20 MEDIUM + 22 LOW. The
number 20 was correct for one field (HIGH+MEDIUM) and wrong for the sentence it was used in. Nobody
lied; everyone quoted. The five places that repeated it all agreed with each other and none agreed
with the file.

> Recompute: `grep -c "Status:\*\* open" review.md`, not "what did we say last time?"

**2. Timestamps — derive them from the tool that owns time.**

FIX was recorded at 12:30Z and DELIVER at 11:35Z, while git showed the fixes at 10:18Z and the
delivery at 10:20Z. The history read as though delivery preceded the fixes. A reader reconstructing
"what happened when" would have been misled by a document that looked authoritative.

> Recompute: `git log --format='%h %cI %s'`. The VCS is the clock; hand-typed dates are folklore.

**3. Identifiers — resolve every trace edge to a real thing.**

`REQ-003` — "the built app is served from `/miniproject/`" — was traced to `TST-015`. No such test
has ever existed. It had been recorded as missing in sprint 1 and re-inherited in sprint 2. The
result: the one criterion guarding the published URL was asserted by nothing, while 108 tests were
green and coverage read 96.8 %.

A trace edge is a *promise that a check exists*. An unresolvable edge is worse than no edge, because
it looks like coverage.

> Recompute: for each ID in `tested_by`, find the test. `grep -r "TST-015" src/` returning nothing is
> the whole audit.

## Why these three are the same mistake

All three trust a **claim** where a **fact** was available. The claim was cheap to write and the fact
was one command away. This is the failure mode that survives testing: the tests genuinely passed —
they just were not testing the thing the document said they were.

The signal to watch for: a number or an ID that appears in more than one file. Duplication is where
drift lives. (In sprint 2, "20" appeared in five files. The truth was in one.)

## Apply it at every closure

Before you call a milestone done, spend ten minutes:

1. Count the real things (findings, tests, tasks) in the file that contains them.
2. Read the timestamps from the tool, not from your notes.
3. Click through every ID that claims a verification exists.

If the three agree with the documents, the documents are worth trusting for the next sprint. If they
do not, you have found the defect before a reviewer, a demo, or a user did.

## The companion habit: make checks fail-able

A check that cannot fail is decoration. Sprint 2 had four: a reconciliation that reported "aligned"
on files with no task behind them, a `pass` flag beside a campaign that said the criterion was owed,
policy tests that silently skipped when no build existed, and eight decision records missing the
field they are supposed to carry.

Two questions make a check honest: *"What would make this fail?"* and *"If it did not run, would I be
able to tell?"* If either answer is "nothing" or "no", the check is a green light with no bulb.
