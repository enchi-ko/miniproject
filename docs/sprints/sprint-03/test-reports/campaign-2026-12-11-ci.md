---
gse:
  id: TCP-005
  type: test-campaign
  title: "Sprint 3 TASK-009 — CI contract and workflow hardening — 2026-12-11"
  sprint: 3
  status: done
  created: "2026-12-11"
  author: agent
  traces:
    derives_from: [TASK-009, DES-014, REQ-003]
    implements: [REQ-003]
---

# Test campaign — TASK-009

Recorded from `gse/sprint-03/chore/ci-workflow` at `bc582cb`, before review.

## Results (orchestrator re-run)

| Command | Exit | Result |
|---|---|---|
| `npm run build` | 0 | clean |
| `CI_REQUIRE_BUILD=1 npm run test:coverage` | 0 | **120 passed (120) in 16 files**; lines 96.84 %, statements 93.98 %, branches 89.14 %; floors 60/60 |
| `npm run lint` | 0 | clean |

`CI_REQUIRE_BUILD=1` turns a missing `dist/` into a failure instead of a skip — the guard that makes
the CSP/subpath assertions real in CI rather than nominally present.

## Mutation proofs

| Mutation | Result |
|---|---|
| `pages: write` moved back to workflow level | TST-050 failed at the workflow-level assertion; restored → 8/8 pass |
| `fetch("https://telemetry.example/collect")` appended to the emitted JS chunk | TST-013 failed naming `dist/assets/index-*.js`; restored → passes |
| test step moved above the build step | TST-050 ordering assertion failed (`591 > 741`); restored byte-identical |
| `dist/` removed with `CI_REQUIRE_BUILD=1` | hard failure, not a skip |

Action pins resolved by SHA and **verified by fetch** (`git cat-file -t` = commit): checkout v4.4.0,
setup-node v4.4.0, configure-pages v5.0.0, upload-pages-artifact v3.0.1, deploy-pages v4.0.5.

## Proved statically vs only by a real run

**Static (TST-050):** step ordering, permission scoping, main-only deploy gate, 40-hex pins with
version comments, origin-scan scope, and that the deploy job executes no repository code.

**Only a real run can prove:** that GitHub accepts the workflow, that Node 22 is on the runner, that
`npm ci` succeeds cold, and that `deploy-pages` publishes.

## Concessions stated rather than hidden

- **Origin scan uses an argued allowlist.** The emitted bundle always contains six `https?://`
  strings: four XML namespace identifiers and React 19's `https://react.dev/errors/` base. The old
  TST-013 passed only because it read `index.html`, which contains none — it never scanned the file
  that could fail. The allowlist is a real concession and belongs in review.
- **`pages.yml` can deploy a commit CI would reject** (deploy depends on its own `build`, not on the CI
  workflow). Inherited from TASK-007's separation; named in the workflow header but owned by no AC/DEC.
- **Lint is not in CI** — not required by any AC, and a lint regression can reach `main` unnoticed.
