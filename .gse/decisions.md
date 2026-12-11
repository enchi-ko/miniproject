# Decision Journal

<!-- Append DEC-NNN entries below. Gate/Inform: full format. Auto-tier: logged in decisions-auto.log. -->
<!-- Target: .gse/decisions.md -->
<!-- This is the AUTHORITATIVE format — spec §11 and activities reference this template. -->

## Format

Each DEC-NNN entry follows this canonical structure — the single DEC format; activities and spec §11.2 — Format follow it. The `sprint:` field is REQUIRED — it lets `/gse:compound` Axe 2 filter entries by sprint.

### DEC-NNN — <Short title>

- **Sprint:** {NN}
- **Type:** scope-shaping | architectural | methodology-deviation | behavioral | cosmetic
- **Tier:** Gate | Inform | Auto
- **Date:** YYYY-MM-DD
- **Activity:** /gse:<activity>
- **Branch:** <branch name>
- **Decision:** <what was decided, one sentence>
- **Context:** <why this decision was needed>
- **Options considered:** <Gate: the options presented; otherwise "not applicable (Inform/Auto tier)">
- **Chosen:** <the selected option>
- **Excluded alternative:** <choice-Gates with P8 analysis only>
- **Rationale:** <why this option was chosen>
- **Consequence horizon:**
  - **Now:** <immediate effect>
  - **3 months:** <medium-term effect>
  - **1 year:** <long-term effect>
- **Reversibility:** High cost | Medium cost | Low cost
- **Review trigger:** <when to revisit>
- **Traces:**
  - derives_from: [...]
  - impacts: [...]
  - supersedes: [...]
- **Status:** draft | accepted | superseded
- **Decided by:** user | agent

<!-- Begin DEC entries below this line. Entries are appended chronologically. -->

### DEC-001 — Bootstrap via Intent Capture instead of Adopt baseline

- **Sprint:** null
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:go
- **Decision:** Start the project via Intent Capture (INT-001) rather than the Adopt-mode sprint-0 baseline, even though the repository holds a project card and therefore matched the "adopt candidate" branch of Step 1.
- **Context:** `.gse/` held only the install registry (no GSE state) and `docs/project.md` existed with no source code, no manifest and two commits. Step 1 classifies that as an adopt candidate; Adopt mode's inference steps (prior sprints, releases, team context, branch patterns) had nothing to infer, and its only remaining contribution would have been a sprint-0 marker plus an optional frontmatter annotation of the card.
- **Options considered:** (1) Adopt mode — sprint-0 baseline, optional annotation Gate, no intent artefact; (2) Intent Capture — transcribe the card into INT-001, seed tasks from it, existing files untouched; (3) explain both paths before choosing.
- **Chosen:** Option 2, after the user asked to see the difference between paths (option 3 first, then option 2).
- **Rationale:** The card is already an intent document. Recording it as INT-001 gives a traceability root (`INT-001 → OQ → TASK → REQ`) for one confirmation round, whereas Adopt mode would leave the card as an orphan artefact with no ID chain. No prior work exists to separate into a baseline sprint.
- **Reversibility:** Low cost
- **Review trigger:** If the project later needs a pre-GSE baseline for retrospective comparison, a sprint-0 record can be added retroactively from commit `3941ab9`.
- **Traces:**
  - derives_from: []
  - impacts: [INT-001, TASK-001, TASK-002, TASK-003, TASK-004, TASK-005, TASK-006]
- **Status:** accepted
- **Decided by:** user

### DEC-002 — Full lifecycle mode for JobTrack

- **Sprint:** null
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:go
- **Decision:** Run the project in Full mode (worktree isolation, DESIGN/PREVIEW/TESTS/REVIEW/FIX/COMPOUND, 8 health dimensions, complexity budget tracking).
- **Context:** Complexity assessment: persistence and multi-component signals (both declared on the card, neither yet in code) match the rule for Full. The competing considerations were the 6-point milestone envelope and the two-day horizon, against which Full's ~11 activities per sprint are heavy ceremony.
- **Options considered:** (1) Lightweight — PLAN > REQS > PRODUCE > DELIVER, branch-only, 3 health dimensions, agent recommended it for the budget; (2) Full — the rule-based match; (3) discuss.
- **Chosen:** Full, at explicit user request.
- **Rationale:** The user's declared learning goal is the GSE-One methodology itself (sprint / Gate / traceability cycle), and the card's demo requires showing one Gate. Full mode exercises the complete cycle the user wants to learn. Accepted cost: ceremony roughly equal to implementation effort across two 3-point sprints.
- **Consequence horizon:**
  - **Now:** ~11 activities per sprint against 3 points of work; DESIGN, PREVIEW, REVIEW and COMPOUND all become part of the two days.
  - **3 months:** the project demonstrates the full methodology, not a subset; health trends and review findings exist as data.
  - **1 year:** heavier process memory to revisit if the project is ever resumed casually — downgrading to Lightweight is available at any time.
- **Reversibility:** Low cost (config field)
- **Review trigger:** Day-5 review, if ceremony consumes implementation time.
- **Traces:**
  - derives_from: []
  - impacts: [INT-001]
- **Status:** accepted
- **Decided by:** user

### DEC-003 — Re-slice scope to fit the 6-point milestone envelope and drop the server tier

- **Sprint:** 1
- **Type:** scope-shaping
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:plan --strategic (Step 0 — Open Questions Gate, OQ-003)
- **Decision:** Honour the card's 3-points-per-sprint milestone: the app is client-only (Vite + React + browser storage), the Express/SQLite tier is dropped, TASK-006 is folded into the day-6 DELIVER closure, and a 1-point TASK-007 covers publishing to GitHub Pages. Total 6 points over two sprints.
- **Context:** Seeded work totalled 8 points (TASK-001 2, TASK-002 1, TASK-003 1, TASK-004 1, TASK-005 2, TASK-006 1) against a 6-point envelope (2 sprints x 3). The card's own technology line (Vite + React + Node/Express + SQLite) conflicted with its own milestone line, which is what OQ-003 recorded.
- **Options considered:** (1) Re-slice to 6 points keeping Express/SQLite inside TASK-001; (2) extend the budget to 8 points (4+4), breaking the stated 3-point milestone; (3) client-only, 5 points, stated stack unused; plus the user's question "which is fastest?" and the GitHub-hosting follow-up.
- **Chosen:** Option 3, after the user asked for a GitHub Pages live link — which excludes a Node server, since Pages serves static files only. Sizes updated: TASK-001 2→1 (client-only scaffold), TASK-005 2→1 (browser storage), TASK-007 +1 (publish).
- **Excluded alternative:** Option 1 (re-slice keeping the stack at 6 points) — excluded because the user's stated hosting requirement makes a server unrunnable at the published URL, so the Express/SQLite tier would be dead weight inside TASK-001; and cutting a card behaviour (e.g. the Offer status) to save points was rejected as trading a visible requirement for a rounding error.
- **Rationale:** A published demo URL was an explicit user requirement and the milestone a stated constraint; both survive this option. Browser storage costs ~0.5 point against a server tier and removes the demo's most common failure modes (server not started, CORS, DB path).
- **Consequence horizon:**
  - **Now:** 6 points across two 3-point sprints; the demo is reachable at a public URL; scaffolding and persistence are simpler.
  - **3 months:** data lives per-browser, so applications are lost on cache clearing and invisible across devices; growing the app to multi-device needs a new persistence tier.
  - **1 year:** no server to maintain and nothing to secure, but the card's stated course stack is not exercised; if a course rubric requires it, this decision is the one to revisit.
- **Reversibility:** Medium cost — adding a server tier later means reworking TASK-005 and TASK-001, roughly 2-3 points; dropping one is ~1 point.
- **Review trigger:** Day-5 review, or immediately if the course rubric turns out to require Express/SQLite.
- **Traces:**
  - derives_from: [OQ-003, OQ-004]
  - impacts: [TASK-001, TASK-005, TASK-006, TASK-007]
- **Status:** accepted
- **Decided by:** user

### DEC-004 — Applications persist in browser storage


- **Sprint:** 1
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:plan --strategic (Step 0, OQ-004 — settled early as a consequence of DEC-003)
- **Decision:** Applications and their statuses persist in browser storage (`localStorage`) instead of a server-side SQLite database.
- **Context:** The card names SQLite, but its only persistence requirement is "keep the applications after a reload", which browser storage satisfies. The user's requirement of a live GitHub Pages link makes a Node server unrunnable at the published URL.
- **Options considered:** (1) SQLite through Express — card default, 2 points, real file; (2) browser storage — 1 point, no server; (3) defer to DESIGN.
- **Chosen:** Option 2, recorded at PLAN rather than at DESIGN because DEC-003 made it a consequence rather than a free choice.
- **Rationale:** Satisfies the stated behaviour at lower cost with fewer runtime dependencies. DESIGN therefore has no persistence decision left to make; it may still settle the state shape (status enum, single source of truth) but is not expected to reopen storage.
- **Consequence horizon:**
  - **Now:** one 1-point task (TASK-005) instead of a 2-point one, plus no server lifecycle to manage.
  - **3 months:** per-browser data only; clearing site data erases applications. Amended 2026-12-10 after security pass RVW-002: `localStorage` is scoped per **origin**, and GitHub Pages project sites all share `enchi-ko.github.io`, so this app's stored data is readable and writable by every other project published under the same account. Mitigated by the namespaced key `jobtrack.v1.applications` (DES-005/DEC-008) — collision designed out, tampering not prevented.
  - **1 year:** if the tool is ever used for real applications, a durable store is the first change required.
- **Reversibility:** Medium cost
- **Review trigger:** First sign that persistence across devices or browsers is wanted.
- **Traces:**
  - derives_from: [OQ-004, DEC-003]
  - impacts: [TASK-001, TASK-005]
- **Status:** accepted
- **Decided by:** user

### DEC-005 — Application lifecycle scope: no deletion, no Rejected status

- **Sprint:** 1
- **Type:** scope-shaping
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:reqs (Step 0 — Open Questions Gate, OQ-001 + OQ-002)
- **Decision:** An application can be recorded and advanced but never deleted, and the status chain is strictly linear Pending → Applied → Interview → Offer with Offer terminal — no Pass/Rejected status.
- **Context:** The card's out-of-scope list never mentions deletion, and its only status statement is the four-step order; the demo moves one application to Interview. Both features were therefore genuinely open, and both cost points against a fully allocated 6-point budget (DEC-003).
- **Options considered:** OQ-001 — (1) no deletion, (2) add a delete action with confirmation (~1 pt); OQ-002 — (1) keep it linear, (2) add a terminal Rejected status reachable from any point (~1 pt, turns TASK-004 into a two-action state machine).
- **Chosen:** Option 1 for both.
- **Rationale:** Preserves the 6-point envelope and matches the card's explicit text. Stated plainly to the user: these are the scope-preserving choices, not the better product — a real job tracker would want rejection as the most common terminal outcome, and a wrong entry currently cannot be corrected.
- **Consequence horizon:**
  - **Now:** TASK-004 stays a 1-point task and fits sprint 2 exactly; the app is append-and-advance only.
  - **3 months:** the list only grows; an application rejected in reality can only be left sitting at Interview, so the count chips overstate live applications.
  - **1 year:** a real-world use would need both deletion and a terminal rejected state; both are small additions (~1 pt each) once the budget allows.
- **Reversibility:** Low cost — additive changes, no rework of existing requirements.
- **Review trigger:** After the day-6 demo, or the first time a mistyped entry is noticed.
- **Traces:**
  - derives_from: [OQ-001, OQ-002]
  - impacts: [TASK-004, REQ-001]
- **Status:** accepted
- **Decided by:** user

### DEC-006 — Framework-free domain module behind the React UI

- **Sprint:** 1
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:design
- **Branch:** gse/sprint-01/integration
- **Decision:** All application rules (validation, adding, counting, and from sprint 2 advancing) live in a plain TypeScript module `src/domain/applications.ts` that imports nothing from React; React components only render and dispatch.
- **Context:** Two acceptance criteria cannot be exercised through the UI in sprint 1 — REQ-002 AC1 needs an application in a non-Pending status (only TASK-004 in sprint 2 can produce one) and REQ-101 needs 500 entries pre-loaded (needs TASK-005's storage). The REQS quality pass (RVW-001/RVW-002) handed this over as a design constraint. Step 2 of /gse:design requires checking whether a framework-free domain module is warranted whenever a heavy UI framework is in scope.
- **Options considered:** (1) plain domain module + React components; (2) logic inside components/hooks, tested through rendering (jsdom + testing-library); (3) discuss.
- **Chosen:** Option 1.
- **Rationale:** Converts the two unverifiable criteria into plain unit tests and gives sprint 2's advance-and-persist work a single place to land. React is a heavy framework, so the boundary is warranted by the criteria themselves, not by style preference.
- **Consequence horizon:**
  - **Now:** one extra directory and an import boundary enforced by a policy test; every rule testable without a browser.
  - **3 months:** rules survive any UI change; a component rewrite would not touch the domain.
  - **1 year:** if the app grows a second surface (mobile, CLI), the domain module is reusable as-is.
- **Reversibility:** Low cost — inlining the module back into components is mechanical.
- **Review trigger:** If the module becomes a dumping ground rather than a rule set.
- **Traces:**
  - derives_from: [REQ-001, REQ-002, REQ-101]
  - impacts: [DES-001, TASK-002, TASK-003]
- **Status:** accepted
- **Decided by:** user

### DEC-007 — Status stored as a named string with one explicit order array

- **Sprint:** 1
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:design
- **Branch:** gse/sprint-01/integration
- **Decision:** A status is stored as one of the strings `pending` | `applied` | `interview` | `offer`, with the chain order expressed once in `STATUS_ORDER`; not as a numeric index.
- **Context:** `data-model` sits in `config.yaml → decisions.always_gate`, so the representation is Gate-tier by project configuration. REQ-002 counts per status and TASK-004 (sprint 2) advances along the order fixed by DEC-005; browser storage will hold these values verbatim from sprint 2 (DEC-004).
- **Options considered:** (1) named strings + explicit order array; (2) numeric index 0–3 where advancing is `+1`; (3) discuss.
- **Chosen:** Option 1.
- **Rationale:** Browser storage is the only store and may be inspected by a human, so readable values become part of the data contract. Named strings also survive a later status insertion without rewriting stored entries — an index would shift every stored number. Order lives in exactly one array, keeping DEC-005's linear chain single-sourced.
- **Consequence horizon:**
  - **Now:** advancing needs an index lookup rather than arithmetic — one line of code.
  - **3 months:** stored data stays legible in devtools; adding a status is additive.
  - **1 year:** a migration to any other store keeps the same readable values.
- **Reversibility:** Medium cost once real data exists in storage (a migration would rewrite every entry); Low cost before sprint 2's persistence lands.
- **Review trigger:** If a status is ever inserted mid-chain, confirm stored values still map cleanly.
- **Traces:**
  - derives_from: [REQ-002, DEC-005]
  - impacts: [DES-002, TASK-004, TASK-005]
- **Status:** accepted
- **Decided by:** user

### DEC-008 — Storage is an untrusted boundary (validated read, namespaced key, surfaced write)

- **Sprint:** 1
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:design (Step 5.5 security pass — RVW-001, RVW-002, plus the quota gap)
- **Branch:** gse/sprint-01/integration
- **Decision:** The sprint-2 storage layer validates every entry on read (field whitelist, re-applied trim and 1–80 bound, `status` ∈ `STATUS_ORDER`, no prototype-merging), uses the namespaced key `jobtrack.v1.applications`, returns a result from `save()` instead of throwing on quota failure, and offers a `?reset` escape hatch.
- **Context:** The security-auditor rated three MEDIUM findings against the design. Two concerned the storage layer: `load()` guaranteed only "parseable" (so tampered or stale data could break the count invariant, regress an advance, or permanently blank the page — unrecoverable because DEC-005 removed deletion), and `localStorage` is scoped per origin, which on GitHub Pages is shared with every other project published by the same account. The same pass exposed that `save(): void` had no failure path for `QuotaExceededError`.
- **Options considered:** (1) amend the design as recommended for all four findings; (2) amend RVW-001 only and defer the rest to implementation review; (3) accept as-is with a DEC justifying the risk; (4) discuss.
- **Chosen:** Option 1 — all four amendments.
- **Rationale:** Every fix is text plus one scaffold line, and RVW-001 is cheapest before any storage code exists. Validating on read converts three durable failure modes into dropped entries; namespacing the key designs collisions out without encryption, which would protect nothing here (no confidentiality asset, no key to hold).
- **Consequence horizon:**
  - **Now:** no code cost in sprint 1 — the contract is written ahead of TASK-005, which inherits it. TASK-001 gains lockfile/`npm ci` acceptance criteria.
  - **3 months:** stored data stays legible and namespaced across the user's other Pages projects; a corrupt entry costs that entry, not the page.
  - **1 year:** if the app is used with real applications, the trust stance ("stored data is untrusted input") is already the right one; only the storage *durability* would need revisiting (DEC-004).
- **Reversibility:** Low cost — a stricter read path can be loosened, a namespaced key renamed with one migration.
- **Review trigger:** When TASK-005 implements `storage.ts`, confirm the contract is implemented as written rather than partially.
- **Traces:**
  - derives_from: [RVW-001, RVW-002, RVW-003, RVW-004, DEC-004]
  - impacts: [DES-005, TASK-001, TASK-005]
- **Status:** accepted
- **Decided by:** user

### DEC-009 — TASK-001 fast-forwarded into the sprint integration branch before REVIEW

- **Sprint:** 1
- **Type:** methodology-deviation
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:produce (TASK-002 start)
- **Branch:** gse/sprint-01/integration
- **Decision:** Produced tasks are merged into `gse/sprint-01/integration` before REVIEW runs, so later tasks can branch from integration and build on earlier work: TASK-001 `8ad8e8c` was fast-forwarded; TASK-002 was integrated with a merge commit (`149c434`) because integration had gained record-only commits while the feature branch was out.
- **Context:** The plan gives every task its own branch cut from the sprint integration branch, but TASK-002/003 depend on files created by TASK-001 (and TASK-003 on TASK-002). With no merge, those branches would either lack the prior code or have to stack — and `merge_strategy_default: squash` makes stacked branches muddy at DELIVER. Merging a feature branch is Gate-tier (`decisions.always_gate: merge-strategy`) and merging *unreviewed* code is a Hard guardrail, so neither was done silently. **Scope of this decision:** it applies to the whole produce phase of sprint 1, not to a single merge.
- **Options considered:** (1) fast-forward into integration now, REVIEW at the end of the produce phase as normal; (2) stack TASK-002 on TASK-001's branch; (3) run REVIEW on TASK-001 alone before merging; (4) discuss.
- **Chosen:** Option 1.
- **Rationale:** Integration is the sprint workspace, not `main`; TASK-001 was verified green by the orchestrator (build, types, tests, subpath assets) rather than merely reported. REVIEW is deferred to its designed position, not skipped. The alternative histories cost more in branch-graph clarity than they buy in guardrail purity.
- **Consequence horizon:**
  - **Now:** linear history, tasks branch cleanly from integration, REVIEW sees the full sprint at once.
  - **3 months:** if REVIEW flags TASK-001 code, the fix lands on a new branch against integration — a normal flow, not a rewrite.
  - **1 year:** integration is discarded at DELIVER in favour of `main`; the intermediate state has no lasting footprint beyond the history.
- **Reversibility:** Medium cost — if this decision proves wrong, integration can be reset to `3b2a7c8` and TASK-001 re-isolated, at the cost of the TASK-002 work cut from it.
- **Review trigger:** If REVIEW raises findings against TASK-001 code, confirm they are fixed on integration rather than assumed.
- **Traces:**
  - derives_from: [DEC-003]
  - impacts: [TASK-001, TASK-002, TASK-003]
- **Status:** accepted
- **Decided by:** user
### DEC-010 — Narrow CSP adopted, injected at build

- **Sprint:** 2
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:design (DES-009; answers the security pass's RVW-054 from sprint 1)
- **Decision:** Ship a narrow Content-Security-Policy as a `<meta http-equiv>` injected only in the production build: `default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; img-src 'self' data:; style-src 'self'` **without** `'unsafe-inline'` — added only if a real violation appears, and then recorded here. A test asserts the built `dist/index.html` carries exactly that set, ordered before any script. *(Amended 2026-12-10 during the TST-SPEC pass, RVW-130: the original text pinned `'unsafe-inline'`, contradicting DES-009 which treats it as a conditional concession, so the test could not be written determinately.)*
- **Context:** GitHub Pages cannot set response headers, so any policy must be meta-based — which supports neither `frame-ancestors` nor `report-uri`. The sprint-1 design dismissed CSP as "nil value"; the security pass argued that dismissal conflated "no third-party origin" with "no inline-script risk", and the question had been deferred twice since.
- **Options considered:** (1) narrow build-time CSP + a test on the built output; (2) an explicit no-CSP DEC with a precise rationale; (3) defer again. The agent laid out what a CSP does and does not buy here before the choice: React escaping plus the TST-012 sink guard are the primary control; CSP is defence in depth against a regression or a compromised build artefact, and cannot mitigate the shared-origin `localStorage` exposure.
- **Chosen:** Option 1.
- **Rationale:** cheap, catches regressions, and puts the policy under test so a future build change cannot silently drop it. The `style-src 'unsafe-inline'` concession is recorded rather than hidden.
- **Consequence horizon:**
  - **Now:** ~0.3 point outside the sprint budget; a meta CSP is strictly weaker than a header policy and cannot set `frame-ancestors`.
  - **3 months:** any future inline-script or third-party runtime origin fails loudly in the browser console instead of silently widening the trust boundary.
  - **1 year:** if the app ever moves behind a host that can set headers, the same directives promote to real headers with `frame-ancestors` added.
- **Reversibility:** Low cost
- **Review trigger:** First time a runtime third-party origin or an inline script is genuinely needed — the policy will have to be relaxed, deliberately.
- **Traces:**
  - derives_from: [RVW-054, DEC-008]
  - impacts: [DES-009, TASK-010, TASK-007]
- **Status:** accepted
- **Decided by:** user

### DEC-011 — Storage contract extended (cap 500, id rules, unavailable reason, list-level advance)

- **Sprint:** 2
- **Type:** architectural
- **Tier:** Gate
- **Date:** 2026-12-10
- **Activity:** /gse:design (DES-007; satisfies REQ-005 AC6/AC7/AC9 and REQ-004's domain ownership)
- **Decision:** `DES-005`'s contract gains four clauses: **cap 500** entries on read (reconciled with REQ-101's 500-entry fixture); **`id` must be a non-empty string, unique within the payload**, else the entry is dropped; **`save()` returns `{ok:false, reason:'quota'|'unavailable'}`** and `load()` catches a throwing store; and the domain exposes **`advanceApplication(list, id)`**, idempotent at `offer`.
- **Context:** The analyst pass (RVW-102/106) found that the contract promised a cap with no number, validated `id` only as "a string", and had one failure reason — while rows are keyed by `id` and advance selects its target by identifier, so a duplicate id from a tampered blob could advance two rows at once (breaching REQ-004 AC3). TASK-011 existed precisely to force this before `TASK-005` was produced.
- **Options considered:** (1) extend the contract in place; (2) leave it and let PRODUCE invent the missing clauses.
- **Chosen:** Option 1.
- **Rationale:** an unspecified invariant becomes an arbitrary constant invented under time pressure, and the cap's value must agree with the performance requirement's fixture or the read path discards data REQ-101 assumes exists.
- **Consequence horizon:**
  - **Now:** a slightly larger contract; `TASK-005` inherits a complete specification instead of inventing one.
  - **3 months:** tampered blobs degrade to dropped entries rather than duplicated keys or double advances.
  - **1 year:** any alternative store (IndexedDB, a server) reuses the same validation rules unchanged.
- **Reversibility:** Low cost before TASK-005 lands; Medium afterwards (stored data already shaped).
- **Review trigger:** When a real user needs more than 500 tracked applications — the cap then becomes a UI decision, not a guard.
- **Traces:**
  - derives_from: [RVW-102, RVW-106, DEC-008]
  - impacts: [DES-007, TASK-005, TASK-011]
- **Status:** accepted
- **Decided by:** user


### DEC-012 — Deadlines enter scope for sprint 3; notification channel deferred to REQS

- **Sprint:** 2 (planning decision; the work belongs to sprint 3)
- **Type:** scope
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** user request during /gse:produce (TASK-007) — captured via the backlog, not implemented
- **Decision:** Deadlines with a due-date reminder **re-open the `INT-001` boundary that excluded them**. Captured as **TASK-012** (3 pts, provisional) and scheduled as the **first item of sprint 3**. The delivery channel is **not** decided here — it is raised as **OQ-006** and resolved at sprint-3 REQS.
- **Context:** The user asked, verbatim, for "Your job application is due tomorrow for - the position". `INT-001` Boundaries say "No fit score, French level, ADEM flag, salary, **deadlines** or notes", and the card's 6-point envelope is fully allocated (sprint 1 = 3, sprint 2 = 3, one point of which is TASK-007, in flight). Three different features hide behind "notification": in-app reminder (~1 pt, works today), browser notification while the tab is open (~1.5 pt, permission-gated), and a reminder that fires while the app is closed (3+ pts, needs a service worker plus a push service). The third is what "notification" usually means and is the one the static GitHub Pages architecture cannot provide, because DEC-003/DEC-004 removed the server.
- **Options considered:** (1) queue for sprint 3 with the channel settled at REQS; (2) spike notification feasibility now (max 3 pts, non-deliverable); (3) pull into sprint 2 today; (4) discuss the channel first. Channel options within (1): in-app / browser-while-open / background.
- **Chosen:** Option 1 — scope accepted, channel deferred to REQS, sprint 3.
- **Rationale:** choosing a channel now would either over-promise (background push on a serverless host) or under-build (a `setTimeout` masquerading as a reminder); REQS is where acceptance criteria are written, and the answer changes the data model, the DEC-011 validated read path, and whether "no backend" survives as a boundary. Sprint 3 has 0 of 3 points allocated, so the item has a home that costs today nothing.
- **Consequence horizon:**
  - **Now:** no change to sprint 2. TASK-007 publish → REVIEW → DELIVER keep the afternoon; TASK-012 sits in the pool at 3 pts.
  - **3 months:** a deadline field invites "sort by due date", also out of scope — the line must be drawn at sprint-3 REQS or it drags 2–3 extra points. The storage payload gains a field and must pass the same 500-entry cap and invalid-entry rules.
  - **1 year:** reminders are the retention feature; only the in-app version is free of a server bill. If background push is ever chosen, it is a new architecture decision, not a detail of this one.
- **Excluded alternative (anti-framing):** pulling TASK-012 into sprint 2 today. Excluded because zero points remain in the sprint budget, the 15:30 code freeze exists to protect the demo, and an unreviewed deadline field would ship in the same delivery that first publishes the app.
- **Reversibility:** High — nothing is built; reverting is deleting a backlog entry.
- **Review trigger:** sprint-3 REQS resolving OQ-006. If it selects background push, **DEC-003/DEC-004 must be explicitly re-opened**, not silently contradicted.
- **Traces:**
  - derives_from: [OQ-006, INT-001]
  - impacts: [TASK-012]
- **Status:** accepted
- **Decided by:** user

### DEC-013 — `save()` gains a third failure reason (`cap`) and refuses writes above the entry limit

- **Sprint:** 2
- **Type:** data-model
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:fix (RVW-140)
- **Decision:** `SaveFailureReason` becomes `'quota' | 'unavailable' | 'cap'`. `save()` returns `{ok:false, reason:'cap'}` and writes nothing when the list exceeds `ENTRY_LIMIT` (500). The existing DES-008 banner renders a third fixed string for it.
- **Context:** DEC-011's cap was implemented on the read path only. `load()` retains the **first** 500 valid entries while `addApplication` appends to the **end**, so entry 501 was persisted whole under `{ok:true}` and discarded on the next reload — silent data loss with a success report. The same guard also closes RVW-183's truncate-then-overwrite path (a 700-entry store loads as 500 and the next write would have erased 501–700 permanently).
- **Options considered:** (1) clamp on write (`slice(0, 500)`) and return the retained array; (2) refuse the write and report `cap`; (3) refuse the *add* in the domain with a field-level error.
- **Chosen:** Option 2.
- **Rationale:** (1) still loses the newest entry, just earlier — the user sees a row disappear with no explanation, and `slice(-500)` would diverge from the read contract and lose the *oldest* instead. (3) is the best long-term UX but needs a form-level error surface that does not exist yet, and would have rewritten the add flow under a 15:30 freeze. (2) reuses the mechanism REQ-005 AC9 already mandates, keeps `state`/`storage`/`load()` in agreement, and makes the loss audible.
- **Consequence horizon:**
  - **Now:** at 500 applications the 501st add shows the banner and is not persisted. Honest, and no silent loss.
  - **3 months:** if the limit becomes a real nuisance, option 3 (refuse at add, with a field error) is the natural upgrade — it needs the form surface, not a contract change.
  - **1 year:** if a server or IndexedDB arrives, the same three reasons map onto its error classes unchanged.
- **Excluded alternative (anti-framing):** raising `ENTRY_LIMIT` to "make the problem go away". Excluded because the limit is reconciled with REQ-101's 500-entry performance fixture; raising it would invalidate the only scenario that performance requirement is written against.
- **Reversibility:** Low cost — one enum value and one guard.
- **Review trigger:** The first real user who hits 500 (unlikely), or the day REQ-101 is measured and the fixture moves.
- **Traces:**
  - derives_from: [RVW-140, RVW-183, DEC-011]
  - impacts: [REQ-005, DES-008]
- **Status:** accepted
- **Decided by:** user (fix scope approved at the REVIEW Gate)

### DEC-014 — Deadlines notify via the Notification API while the app is open, with the in-app reminder as fallback

- **Sprint:** 3 (resolves an OQ raised in sprint 2)
- **Type:** scope
- **Tier:** Gate
- **Date:** 2026-12-11 (revised the same day, A -> B)
- **Activity:** /gse:reqs (OQ-006 Gate)
- **Decision:** TASK-012 keeps the **in-app** due/overdue indicator and adds an optional **desktop notification via the Notification API, fired only while the app is open**. Permission is requested at a user gesture; a denial degrades silently to the in-app indicator. No service worker, no push service, no account. TASK-012 resized **2 -> 3 points** (2.5 rounded up, because the permission flow and its copy are user-visible state).
- **Context:** "Your job application is due tomorrow" reads like a push notification, but the app is static-hosted with browser storage only (DEC-003/DEC-004). The channels differ by an order of magnitude in cost and by an architectural boundary. The first answer at this Gate was A (in-app only); it was revised to B on the user's call.
- **Options considered:** (A) in-app reminder only; (B) Notification API while the tab is open; (C) service worker + push service, firing while the app is closed.
- **Chosen:** Option B, with A's in-app indicator retained as the fallback rather than replaced.
- **Rationale:** B is the strongest option that still needs no server. It is additive (the data model does not move), it degrades to A when permission is denied, and it avoids C's boundary change. The honest limitation — it cannot fire when the tab is closed — is recorded in the acceptance criteria rather than implied away.
- **Consequence horizon:**
  - **Now:** one permission prompt at a user gesture, plus a fixed fallback path. TASK-012 at 3 points, which is the whole sprint-4 envelope unless a reserve is agreed.
  - **3 months:** if she wants reminders without opening the app, that is C — a boundary DEC re-opening DEC-003, not a requirement tweak.
  - **1 year:** no server bill and no push subscription key to leak. The limitation (tab open) stays honest.
- **Excluded alternative (anti-framing):** shipping C by quietly adding a service worker plus a third-party push service. Excluded because it contradicts DEC-003/DEC-004 and disguises a scope change as a notification feature.
- **Reversibility:** High — nothing is built; downgrading to A is deleting one component.
- **Review trigger:** the first time a user asks for a reminder that arrives with the app closed.
- **Traces:**
  - derives_from: [OQ-006, DEC-003, DEC-004]
  - impacts: [TASK-012, REQ-006]
- **Status:** accepted
- **Decided by:** user

### DEC-015 — Storage contract v2: envelope, quarantine, split reset, fourth reason

- **Sprint:** 3
- **Type:** data-model
- **Tier:** Gate
- **Date:** 2026-12-11
- **Activity:** /gse:design (DES-010..DES-013), hardened by the Step 5.5 security pass
- **Decision:** the stored value becomes `{ v: 2, applications: [...] }` in the existing key. A bare array reads as `v: 1` and migrates on write. The envelope's `v` must be an own-property integer `>= 1` and `applications` an own-property array; anything else is **unreadable**, never coerced and never merged into defaults. An unreadable payload is copied to `jobtrack.v1.applications.unreadable` **only if that key is empty** (first copy wins). `?reset` clears the primary key only; `?reset=all` clears both. `save()` gains a fourth reason, `'unreadable'`, for a session blocked by an unreadable-and-unquarantinable payload. The `role="status"` load notice clears on explicit acknowledgement (or successful restore), not on an incidental save.
- **Context:** DEC-011's contract had no version, so any required field invalidated every stored entry; RVW-183 showed the read-side cap silently dropping entries and the next write erasing them. The security pass then found that the first draft preserved the bytes but offered only a deleting remedy.
- **Options considered:** (A) key bump to `jobtrack.v2.applications`; (B) envelope in the same key with a payload version; (C) quarantine into memory only for the session.
- **Chosen:** B, with the hardening above.
- **Rationale:** one version home (a key bump strands data in an unread key and creates two homes to keep consistent); a key is a namespace, a payload version is a schema — conflating them is what produced the drift in the first place.
- **Excluded alternative:** A (key bump). Excluded because a stale tab on the old build would never see the new key, and a user with both keys would have no single source of truth.
- **Consequence horizon:**
  - **Now:** one migration branch, six envelope fixtures, one extra key to reason about.
  - **3 months:** adding an optional field is a no-op for readers; a required field is a deliberate `v: 3` step.
  - **1 year:** the recovery affordance means an unreadable payload is recoverable by a human rather than a support ticket.
- **Trust model (stated, not implied):** the quarantine key protects against *our own* overwrite only — any sibling-origin script can read or delete it. No confidentiality or integrity boundary exists on the shared origin, matching DEC-004's recorded stance.
- **Reversibility:** Medium — migration is one-way in practice, but the quarantine keeps the pre-migration value until `?reset=all`.
- **Review trigger:** the first payload that lands in quarantine in real use — that is when the restore affordance gets its usability test.
- **Traces:**
  - derives_from: [RVW-153, RVW-183, RVW-169, DES-010, DES-011, DES-012]
  - impacts: [TASK-014, REQ-005, REQ-102]
- **Status:** accepted
- **Decided by:** user (design Gate)

### DEC-016 — `status.yaml` is rebuilt as one document before DELIVER, and the sprint-3 timestamps are declared suspect

- **Sprint:** 3
- **Type:** methodology-deviation
- **Tier:** Inform
- **Date:** 2026-12-11
- **Activity:** /gse:go (recovery check, pre-deliver) — user chose "repair state, then DELIVER"
- **Branch:** main (record-only commit — every file under `.gse/`)
- **Decision:** `.gse/status.yaml` is reduced to one document holding the newer value of every key, and three cursor fields are corrected: `current_phase` → `LC02`, `last_activity` → `/gse:fix` @ `2026-12-11T14:30:00Z`, `activity_start_sha` → `""`. The file's two-block disagreement is resolved as a **union of the newer block per key**, never as "last copy wins".
- **Context:** the file had carried a full second copy of itself since `8a37e64` (sprint 2) — first a partial head copy (86 dead lines) and then a duplicated *tail*: two `workflow_observations` lists and two `activity_history` blocks. The two tails disagreed **in opposite directions** — the earlier one held 55 observations (a strict superset of the later 47) while the later one held the 8 real sprint-3 `activity_history` entries the earlier one had reset to `[]`. Because YAML parsers take the last duplicate silently, every reader since sprint 2 has been reading 8 newer observations as absent and could have read an empty history if the order had been reversed. TASK-016 AC1 already described this defect ("status.yaml has exactly one learning_preambles key and it parses with all entries") — it was recorded, planned for the pool, and never scheduled.
- **Options considered:** (A) keep the tail-most block verbatim — cheapest, but discards the 8 newer observations and keeps the loss invisible; (B) restore from the newest checkpoint — loses the sprint-3 closures recorded after it; (C) union of the newer value per key, per-field, with the backup kept.
- **Chosen:** C.
- **Rationale:** neither block was wholly newer. Resolving per key keeps both irreplaceable halves (55 observations, 8 history entries) and, unlike A or B, leaves no silent gap that a later audit would have to guess about. The pre-repair file is preserved at `.gse/checkpoints/pre-repair-status-2026-12-11-1411.yaml`.
- **Excluded alternative:** A (last copy wins). Excluded because it is exactly the rule that hid eight sprint-3 coach observations for a whole sprint — adopting it as the repair rule would have ratified the bug instead of fixing it.
- **Consequence horizon:**
  - **Now:** one document, 22 keys, 55 observations, 8 history entries, parses clean. DELIVER reads correct state.
  - **3 months:** the writer that appends a whole document instead of updating fields is still unidentified; without a guard (the dedupe check TASK-016 asks for) it can re-split the file at the next closure.
  - **1 year:** a state file whose truth depends on key order is a substrate that silently rewards the wrong reader; the durable fix is `counters.py`-style tooling, not discipline.
- **Secondary finding recorded, not repaired:** the sprint's closure timestamps run ahead of git — `fix` is recorded at `14:30Z` while its commits are `13:33:10+0100 = 12:33:10Z`, and `reqs` at `12:25Z` while `fcc52d5` is `11:44Z`. The cursor keeps the recorded `14:30Z` so it stays consistent with `activity_history`, with the discrepancy written inline. Re-deriving all eight entries is a COMPOUND item, not a pre-deliver edit — rewriting history to look accurate is worse than labelling it.
- **Reversibility:** High — single file, byte-restorable from the checkpoint and from git.
- **Review trigger:** the next `/gse:go` or `/gse:resume` that finds more than one occurrence of any top-level key in `status.yaml`.
- **Traces:**
  - derives_from: [TASK-016, LRN-002]
  - impacts: [TASK-016]
- **Status:** accepted
- **Decided by:** user
