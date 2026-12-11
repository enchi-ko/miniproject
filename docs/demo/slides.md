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

- **…**
- **…**
- **…**

## Weaknesses

- **…**
- **…**
- **…**

<!-- Part 4 is written by the user, in their own words, one answer at a time: three strengths and
     three weaknesses of GSE-One, each with a moment lived in this project. Left blank on purpose —
     inventing these would be the exact failure the project spent a sprint fixing. -->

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
