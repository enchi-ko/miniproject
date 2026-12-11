# JobTrack — final demo

<!-- 7 minutes of slides, then ~3 minutes live. Numbers in part 3 come from the commands on the
     Appendix slide; they were re-run at commit d5c3a69. -->

# 1 · Intro

**Domain.** Job search — the part between "applied" and "heard back".

**User.** A career changer in Luxembourg applying to many jobs at once. Her applications live in
emails, notes apps and a sticky note; she forgets which ones to follow up and how many are still
pending.

**The product.** One page listing every application with its status — Pending, Applied, Interview,
Offer — with live counts per status, a one-click advance, and persistence across a reload.

**Goals, from the card.**
- Add an application by company and role; it starts at Pending.
- See the list plus per-status counts and a total.
- Advance a status in order; the counts follow.
- Keep everything after a reload.
- **Out of scope by design:** fit score, salary, deadlines (for now), filters, sorting, accounts,
  dark mode.

---

# 2 · Delivered

## Features

| Req | Name | State |
|---|---|---|
| REQ-001 | Record an application (company + role, Pending) | **delivered** |
| REQ-002 | List with per-status counts and a total | **delivered** |
| REQ-003 | Runs locally and builds for publishing | **delivered** |
| REQ-004 | Advance a status Pending → Applied → Interview → Offer | **delivered** |
| REQ-005 | Applications and statuses survive a reload | **delivered** |
| REQ-006 | Deadlines with an in-app reminder | **in the backlog** (next sprint; channel decided in DEC-014) |
| REQ-101 | 500 rows under 200 ms | **partly**: unverified in a real browser |

## Qualities

| NFR | Quality | Target | Met? |
|---|---|---|---|
| REQ-101 | Performance | < 200 ms with 500 applications | **unverified** in Chrome; jsdom proxy 341.5 ms is not evidence |
| REQ-005 AC9 | Reliability | a failed save is never silent | **met** (fixed strings per cause; a cap refusal was added in sprint 3) |
| REQ-005 AC10 | Data safety | `?reset` removes only this app's key | **met** (`removeItem`, never `clear()`) |
| REQ-004 AC6 | Accessibility | keyboard-operable advance control with a visible focus ring | **met** for the control; full WCAG conformance out of scope |
| REQ-102 | Data integrity | zero silent losses across version change, cap, unreadable payload, tabs | **met in jsdom**; the two-tab pass is manual and recorded as owed |

## Artefacts

| Artefact | Path |
|---|---|
| Code | `src/` (30 files, 1,903 lines) |
| Tests | `src/**/*.test.ts(x)` (3,820 lines, 179 tests) |
| Requirements | `docs/sprints/sprint-03/reqs.md` (carried to `sprint-04/`) |
| Design | `docs/sprints/sprint-03/design.md` (DES-010…014, DEC-015) |
| Test strategy | `docs/sprints/sprint-03/test-strategy.md` |
| Review | `docs/sprints/sprint-03/review.md` (14 findings + 5 from a second pass) |
| Release | `docs/sprints/sprint-03/release.md` · `plan-summary.md` |
| Decisions | `.gse/decisions.md` (DEC-001…015) |
| Learning notes | `docs/learning/LRN-001…003` |

---

# 3 · Numbers

Re-run at commit `d5c3a69` with the commands on the Appendix slide.

| Measure | Value |
|---|---|
| Lines of code (`src/`, excluding tests) | **1,903** |
| Lines of tests | **3,820** |
| Lines of docs | **26,746** |
| Source files | 30 |
| Tests | **179 passing, 19 files** |
| Line coverage | **97.33 %** (floor 60/60 enforced) |
| Sprints delivered | 3 · points **9/9** |
| Releases | v0.1.0 → v0.2.0 → v0.3.0 → **v0.3.1** |

**Coverage table**

| Metric | Covered |
|---|---|
| Lines | 97.33 % (329/338) |
| Statements | 93.98 % |
| Branches | 89.14 % |
| Functions | 92.98 % |

The ratio worth saying out loud: **two lines of test per line of code**, and **fourteen lines of
documentation per line of code**. That is the methodology's shape, not an accident.

---

# 4 · GSE-One

## Strengths

- **The Gate that forced a real decision.** When I had to choose the notification channel for the
  deadlines feature, the tool did not let the default happen: it put three options in front of me,
  recorded that I changed it from an in-app reminder to a notification while the tab is open, and wrote
  the revision down. The decision exists in the project, with my name on it, instead of being absorbed
  silently into the code.

- **Proof before trust.** Every fix in the last sprint had to be reverted to watch its test fail before
  anyone believed it. That is uncomfortable and slow, and it is the only reason I can say the over-cap
  bug is actually fixed: I saw the red test, then the green one.

- **Learning that carried forward.** A lesson I was given on the last day — count the artefacts,
  timestamp from git, resolve every trace edge — became eight review checks the next time I needed
  them. It did not stay a note in a folder; it changed what the tool asks me to verify.

## Weaknesses

- **Its advice repeated instead of acting.** The tool told me three times, across three sprint closes,
  that the budget should keep a reserve for review work. It also wrote, in a closing document, that the
  recommendation would become a recorded decision at the next planning Gate. That decision was never
  written. Advice without a mechanism is a reminder, and I stopped reading it.

- **Silence looked like success.** Two of seven review agents returned nothing at all, and in a green
  report that is indistinguishable from "I found no problems". The same shape appeared in the coach
  ledger: eight observations, all stamped at the opening of the sprint, none at any of the nine
  activities that closed. I only know this because someone went looking; the tool reported neither.

- **It rewards finishing over finishing well.** Every sprint closed at exactly three of three points,
  which looks like discipline. What it actually meant was that the review always happened after the
  money was spent: eight findings shipped with no owner, and "done" meant "the budget is gone" rather
  than "the work is good".

<!-- Written from the user's own answers at the closure, 2026-12-11. -->


---

# Appendix — commands and raw output

```bash
# sizes (files git keeps)
cd ~/ai4se/miniproject
echo "code:  $(git ls-files -- src | grep -v '\.test\.' | xargs cat | wc -l)"
echo "tests: $(git ls-files -- src | grep '\.test\.' | xargs cat | wc -l)"
echo "docs:  $(git ls-files -- docs README.md | xargs cat | wc -l)"

# coverage
npx vitest run --coverage
```

Raw output at `d5c3a69`:

```
code:  1903
tests: 3820
docs:  26746

Test Files  19 passed (19)
     Tests  179 passed (179)
      Lines : 97.33% (329/338)
 Statements : 93.98% (250/266)
   Branches : 89.14% (156/175)
  Functions : 92.98% (53/57)
```
