![JobTrack banner](docs/media/jobtrack-header.png)

# JobTrack

![JobTrack demo: add three invented applications, move one to Interview, reload the page and they are still there](docs/media/jobtrack-demo.gif)

A single-page tracker for someone applying to many jobs at once: it shows at a glance where each
application stands — Pending, Applied, Interview, Offer — and remembers them across a reload.

## Run it

```bash
npm ci
npm run dev        # http://localhost:5173/miniproject/
```

Tests and build:

```bash
npm test                      # 179 tests
npm run coverage              # with the 60/60 floors enforced
npm run build                 # tsc --noEmit && vite build
```

## Live

**https://enchi-ko.github.io/miniproject/** — published from `main` by GitHub Actions
(`.github/workflows/pages.yml`), so every push to `main` redeploys.

## Known limits

- **Saving stops at 500 applications.** The read path keeps the first 500 and the write path refuses
  beyond that. It is announced, not silent — but the list cannot grow past the cap without a reset.
- **Notifications only fire while the app is open.** The reminder channel chosen for the next feature
  (Notification API, DEC-014) cannot fire with the tab closed; that would need a server, which this
  project deliberately does not have.
- **Two tabs are only partially modelled.** A foreign write is surfaced ("changed in another tab") and
  the listener never writes, but the browser-level behaviour has been verified in one realm only.
- **Deadlines are not built yet.** They are the next sprint's work; the storage version they need
  exists as of v0.3.0.
- **REQ-101 (500 rows under 200 ms in Chrome) is still unverified** in a real browser; the jsdom proxy
  measured 341.5 ms, which is not evidence either way.
- **Emoji ZWJ sequences are refused** in company and role (e.g. 👩‍💻), because the character U+200D
  is a Unicode `Cf` character and the validation rejects those to block bidi spoofing.
- **CI cannot yet prove the built-output specs ran.** A guard was written, found unprovable, and
  withdrawn rather than shipped green — see `TASK-017`.
- **No delete.** An application cannot be removed (DEC-005); the reset link (`?reset`) clears the
  whole list and `?reset=all` also clears the recovery copy.

## Ethics and compliance

- **AI:** the app uses no AI and calls no model. No AI Act transparency obligation applies to the
  product; AI was used only as a development tool. Risk class under Regulation (EU) 2024/1689: none —
  it is a local record-keeping tool with no inference, profiling or automated decision.
- **Personal data:** none collected by this project. Demo data is invented companies. What the user
  types is stored **only in her browser** (`localStorage`), never transmitted; clearing it is the
  `?reset` link. No accounts, no analytics, no cookies, no server logs.
- **Licences:** this repository is **MIT** (see `LICENSE`). Runtime dependencies are React and
  React DOM (MIT); the build/test toolchain (Vite, TypeScript, Vitest, ESLint) is MIT or Apache-2.0.
  No dependency is copyleft.
- **Secrets:** no `.env`, no API keys, no tokens in the repository or its history. The GitHub Actions
  workflows use the platform-issued `GITHUB_TOKEN`/OIDC only.

### Verify these claims

```bash
git log --all --oneline -- .env      # prints nothing
ls .env                              # no such file
git ls-files | grep -i secret        # no match
npm test                             # 179 passing
```
