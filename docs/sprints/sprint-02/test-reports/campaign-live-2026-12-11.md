---
gse:
  id: TCP-003
  type: test-campaign
  title: "Live Pages URL — interactive add / advance / reload — 2026-12-11"
  sprint: 2
  status: done
  created: "2026-12-11"
  author: agent
  traces:
    derives_from: [TASK-013, RVW-147, TCP-002]
    implements: [REQ-005, REQ-003]
---

# Test campaign — live URL, interactive path

Closes the fact TCP-002 recorded as **owed**: the deployed page must accept an application, advance
it, and still show it after a reload. Recorded after v0.2.0 was live.

## Method

Headless Chromium driven over CDP (`--remote-debugging-pipe`, JSON over stdio — no new dependency,
no websocket client). Real controlled inputs: the native `value` setter plus a dispatched `input`
event, which is what React listens to, so the form's own validation runs. Every step is a real DOM
interaction against `https://enchi-ko.github.io/miniproject/`, not a jsdom render.

## Results

| Step | Observed |
|---|---|
| Page title | `JobTrack` |
| CSP meta present in the served DOM | `true` |
| Add "Acme / Trainer" | row appears |
| Add "Globex / Analyst" | 2 rows |
| Add "Initech / Designer" | 3 rows |
| Activate the first row's control | accessible name `Advance Initech from Pending to Applied` |
| After the advance | Initech `Applied to Interview` · Globex `Pending to Applied` · Acme `Pending to Applied` |
| **Page reload** | **3 rows, same statuses** |
| `localStorage['jobtrack.v1.applications']` | **3 entries** |
| Chips after reload | Pending 2 · Applied 1 · Interview 0 · Offer 0 · Total 3 |

(Rows are newest-first, so the first control belongs to Initech — the third application added.)

## What this proves

REQ-005 AC1's authoritative check — the real-browser reload at the Pages URL — is **satisfied**.
REQ-003 AC2's subpath and REQ-004's advance path are both exercised on the deployed artefact. Chips
recount correctly after a reload, so count/list consistency survives persistence (REQ-002 AC4,
REQ-004 AC5).

## Residual

- Console violations were not captured in this run (the driver did not subscribe to
  `Runtime.consoleAPICalled`); the earlier static check observed zero violations while the bundle
  rendered under the policy, and the app executing here is consistent with that. A console-capture
  pass would make this airtight rather than consistent.
- No E2E layer exists, so this campaign is a hand-run artefact and will not re-execute itself. That
  is RVW-143's standing finding, not a new one.
