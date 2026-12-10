---
gse:
  type: test
  sprint: 2
  branch: gse/sprint-02/integration
  traces:
    derives_from: [PLN-001]
    implements: [REQ-001, REQ-002, REQ-003, REQ-101]
    decided_by: [DEC-006, DEC-008]
  status: seeded
  carried_from: 1
  created: "2026-12-10"
  updated: "2026-12-10"
---

# Test Definitions — Sprint 2

> **Carried over from sprint 1** by `/gse:compound` Step 4.5 — Sprint Consolidation. Only the
> `## Test Strategy` and `## Test Data` sections are carried — TST definitions stay in the sprint where
> they were written (`docs/sprints/sprint-01/test-strategy.md`, `TST-001..TST-018`). Nothing here has
> been worked on yet: `status: seeded`. The first activity that edits this file (expected:
> `/gse:tests --strategy`) sets `status: draft` and keeps `carried_from: 1`.
>
> Test ID convention: TST ids are project-unique and never reused — the next id is the highest TST
> number found in any sprint (`docs/sprints/` and `docs/archive/`) + 1, i.e. **TST-019**. Each TST
> names the REQs it checks in its `**Validates:**` bullet; its `**Level:**` bullet is authoritative.

## Test Strategy

_Carried over, **not yet revisited for sprint 2**. The sprint-1 strategy was approved on 2026-12-10 and
delivered a 61-case suite at 96.29 % lines. Sprint 2 changes two of its premises (click-to-advance and
persistence arrive, so the deferred E2E layer becomes justified and a storage fixture becomes
necessary); `/gse:tests --strategy` in sprint 2 must revisit it rather than inherit it silently._

- **Domain:** web (client-only SPA; all logic in a framework-free domain module — DEC-006)
- **Pyramid target:** Unit 55% / Integration 20% / Policy 20% / Performance 5% / E2E 0% (deferred to sprint 2)
- **Coverage target:** 60% (config `testing.coverage.minimum`) — **now enforced**, not declared: `coverage.thresholds` 60/60 are set in force and firing was proven (`--coverage.thresholds.lines=99` → exit 1) at FIX for `RVW-093`
- **Framework:** Vitest (+ `@vitest/coverage-v8`; `jsdom` + Testing Library for the integration tests)
- **Rationale:**
  1. **Domain:** a web SPA whose every rule sits in `src/domain/applications.ts` (DEC-006), so unit tests reach the real logic without a browser — that is why unit dominates the pyramid.
  2. **Risks:** the two Gate-tier risks are the count invariant (REQ-002 AC4, DES-003) and the storage trust boundary (DEC-008). The first is unit-tested; the second is specified and lands with TASK-005 in sprint 2, where its fixture belongs.
  3. **must-REQ priorities:** REQ-001, REQ-002 and REQ-003 are all `must`, and their acceptance criteria map 1:1 onto TSTs — 100 % of must-REQs carry at least one test, which is the guardrail requirement.
- **Alternative considered:** *E2E-first with Playwright* — driving the real page through the demo path. **Now:** a browser download plus config for a 3-point sprint whose entire state is in memory; most of the same ground is covered by component integration tests at a fraction of the setup cost. **3 months:** E2E becomes the right layer once sprint 2 adds clicking and reload. **1 year:** E2E would be the only level that catches integration drift between the components, so it is deferred, not dropped.
- **Revisit when:** sprint 2 opens (advance + persistence arrive, E2E becomes justified), or if a component test proves unable to reach a behaviour the domain tests do not cover.
- **CI:** no CI is configured (no `.github/workflows/`). Every level runs locally on demand via `/gse:tests --run`; `npm run build` acts as the build gate, and `npm run smoke:dev` asserts the dev server answers with `id="root"`. Adding CI is a candidate for a later sprint (`RVW-053`, deferred at sprint-1 review), not yet done.

**Confidence note (P15):** the pyramid distribution above is *derived from this project*, not copied from spec §6.1 — that canonical table is not present in this install (`.opencode/references/` holds deploy references only). Treat the percentages as Moderate confidence: verify against the spec if exact conformance matters.

**Test-driven mode:** `config.yaml → testing.strategy: auto` resolves to **ATDD**, because every sprint-2 code task traces a REQ with acceptance criteria. Each task therefore starts by writing its acceptance test, running it to see it fail, committing it (`gse(sprint-02/test)`), then writing the code (`gse(sprint-02/feat)`). Stated plainly because sprint 1's ATDD claim was narrower than it read (`RVW-094`): a test written *with* the code is not an ATDD test, and any such exception must be named in the task's evidence rather than folded into "ATDD verified".

**Evidence rule carried from sprint 1 (added at FIX for `RVW-093`):** a `test_evidence.status: pass` is valid only when `campaign_ref` points at a `TCP-` campaign artefact under `test-reports/`. A prose summary alone is not evidence. Campaign `TCP-001` (`docs/sprints/sprint-01/test-reports/campaign-2026-12-10.md`) is the reference shape: environment, commands and exit codes, threshold-fires proof, per-file coverage, and an explicit "what this number does and does not mean" section.

**Known residues to close in sprint 2 (from sprint-1 review):**
- `REQ-101` — the Chrome measurement (500 applications, median of 5, under 200 ms) is **owed**; `TST-014` only asserts the jsdom proxy.
- `TST-015` — build smoke is evidenced by `npm run build` + `npm run smoke:dev`, but `--run TST-015` executes nothing; it is either encoded as a test or reclassified as a campaign step.
- `REQ-002` AC1's end-to-end form — the sprint-1 verification is unit-level over an injected fixture; sprint 2 can produce a non-Pending status through the UI.

## Test Data

_Carried over sprint to sprint._

- **Unit fixtures:** plain objects built inline (`{ id, company, role, status }`); no fixture files, no shared mutable state.
- **Large fixture:** 500 applications generated deterministically by index (so a failure is reproducible), statuses cycled through `STATUS_ORDER`.
- **Refusal fixtures:** the card's own examples — `"Acme"/"Trainer"` (accept), `""/"Trainer"` (refuse), plus whitespace-only and 80/81-character boundaries.
- **No real personal data** (INT-001): company names are invented (`Acme`, `Globex`, `Initech`, `Umbrella`).
- **Sprint 2 addition:** a `jobtrack.v1.applications` storage fixture, including a deliberately corrupt entry and an unknown status, to exercise the DEC-008 read-validation contract.
