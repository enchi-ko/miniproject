---
gse:
  type: release
  sprint: 2
  version: 0.2.0
  tag: v0.2.0
  commit: 84a4afd
  created: "2026-12-11"
  traces:
    implements: [TASK-004, TASK-005, TASK-007]
    decided_by: [DEC-010, DEC-011, DEC-012, DEC-013]
---

# Release v0.2.0 — Sprint 2

## Overview

Sprint 2 turns the tracker from a form and a list into something she can actually use: a status
she can advance, and a list that is still there tomorrow. It also publishes the app — for the
first time it is reachable at **https://enchi-ko.github.io/miniproject/** — under a build-time
Content-Security-Policy that is now asserted by a test rather than asserted in prose.

Three tasks, 3/3 complexity points, 112 tests, 45 review findings of which 3 were fixed before
delivery and 42 left open (none HIGH) with their statuses visible.

## What's New

### Features
- **Advance an application's status** — the status itself is the control ("Advance Acme to Applied");
  Pending → Applied → Interview → Offer, Offer terminal and rendering no control at all (TASK-004,
  REQ-004).
- **Applications survive a reload** — the list is written to `localStorage` on every change and
  validated on read; unreadable entries are dropped rather than crashing the page (TASK-005,
  REQ-005).
- **The app is published** — GitHub Pages workflow, build-time CSP, `/miniproject/` base path
  (TASK-007, REQ-003).

### Improvements
- `save()` now refuses writes above the 500-entry cap instead of silently losing the newest entry
  (DEC-013, RVW-140).
- A repeated save failure re-announces itself instead of speaking once per session (RVW-141).
- `TST-015` exists: the built output is asserted to carry no root-absolute asset path (RVW-178).

### Bug Fixes
- Silent data loss at the cap (RVW-140).
- Silent second failure for assistive-technology users (RVW-141).

## Quality Summary

| Metric | Value |
|---|---|
| Tests | 112 passing in 16 files (TCP-002 plus the FIX run) |
| Line coverage | 96.84% (thresholds 60/60 enforced) |
| Review findings | 45 total · 3 fixed · **42 open** (0 HIGH, 20 MEDIUM, 22 LOW) |
| Health score | 7.5 / 10 |
| Security | 0 HIGH; CSP enforced and manually probed (inline script and cross-origin fetch both blocked) |

## Known Issues

Carried, with their review statuses visible in `review.md` (none is HIGH):

- **RVW-153 — no payload schema version.** Adding a required field wipes every stored list on the
  next load. This is the first thing sprint 3's deadlines task must settle.
- **RVW-154 — two tabs overwrite each other silently.** No `storage` listener; the write succeeds,
  so the failure banner cannot help.
- **RVW-183 — a 700-entry store is truncated on load.** The write-side cap (DEC-013) now prevents
  the follow-on overwrite, but the truncation itself remains.
- **RVW-156 — `?reset` destroys data on any GET navigation** and accepts any value.
- **RVW-155 / RVW-179 — the deploy workflow** grants `pages: write` + `id-token: write` at workflow
  scope (so the build job holds them), and `workflow_dispatch` can publish any ref. Its comment
  advertises a pre-merge proof that GitHub does not permit.
- **RVW-143 / RVW-184 — the built-output tests skip without `dist/`** and nothing in a pipeline
  builds before testing; `TST-013` scans only `index.html`, never the bundle.
- **RVW-172 — actions pinned to majors the producer verified to be stale.** The first deploy
  confirmed it: GitHub annotated the run with the Node-20 deprecation for checkout/setup-node/
  configure-pages/upload-artifact.
- **RVW-174 / RVW-173 / RVW-175 — accessibility polish** (possible double announcement, accessible
  name omits the role, ~26 px touch target).

**Verification limit, stated rather than implied:** the live URL was verified to answer 200, to
serve the CSP meta, to serve its JS asset from `/miniproject/assets/`, and to execute the bundle
under that policy with zero console violations. The add-then-reload cycle at the live URL was
proven in jsdom (TST-033) and in a real browser against the local production build — not re-run
against the deployed page after the FIX commit. That check is owned by TASK-013.

## Sprint History

Sprint 2 goal: *"Day 6 — advance a status, survive a reload, publish the app to GitHub Pages."*
Three tasks planned, three delivered, 3/3 points. Review produced its heaviest finding density of
the project (45 findings for 3 points, both HIGHs in the storage write path); FIX closed every HIGH
and the phantom trace edge that the devil's advocate found.
