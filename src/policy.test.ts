import { existsSync, readdirSync, readFileSync } from 'node:fs'

import { describe, expect, it, vi } from 'vitest'

/**
 * Policy tests (TST-011..TST-013) — the architectural and security invariants of the
 * sprint, executed instead of merely declared (RVW-090).
 *
 * The strategy calls these "policy" tests: they scan the delivered tree rather than
 * exercise a module. The declared policy layer was 0% before this file; `applications.ts`
 * carried a comment claiming TST-011 "enforces" the boundary while nothing ran.
 *
 * Level: policy. No fixtures — the source tree and the build output are the fixture.
 */

/** This file names every forbidden sink, so it is excluded from the scan it performs. */
const POLICY_FILE = 'src/policy.test.ts'
const DOMAIN_ROOT = 'src/domain'
const DIST_DIR = 'dist'
// The literal path as the WORKFLOW spells it (TST-050 asserts the YAML contains it) and the
// absolute path for filesystem reads. Resolving against this file, not the cwd, is what makes
// the built-output specs cwd-independent — CI's first run found no dist while the build step
// had just emitted it, because the spec assumed `process.cwd()` was the repository root.
const DIST_INDEX = 'dist/index.html'
// `GITHUB_WORKSPACE` is the one path CI guarantees; locally the cwd is the repo root.
// CI's first run found no `dist` one second after the build emitted it, and this is the only
// resolution rule that cannot be wrong about the runner's absolute layout.
const REPO_ROOT = process.env.GITHUB_WORKSPACE ?? process.cwd()
const DIST_INDEX_PATH = `${REPO_ROOT}/dist/index.html`
const STORAGE_FILE = 'src/storage.ts'

/**
 * The one Node global this file touches, declared locally. The project installs no
 * `@types/node` (tsconfig `types: ["vite/client"]`), and TASK-009 may not add a dependency
 * to read one environment variable, so the shape is spelled out here instead.
 */
declare const process: {
  env: Record<string, string | undefined>
  cwd: () => string
}

/**
 * Every `https?://` occurrence in the emitted bundle that is not a fetchable origin, with
 * the reason it is inert. This list exists because TST-013 now reads the JS chunk too
 * (RVW-184), and the chunk legitimately carries these strings:
 *
 *  - `http://www.w3.org/…` — XML namespace identifiers. React DOM compares them as opaque
 *    strings to decide how to create an element; nothing requests them, and CSP never
 *    sees them. They are identifiers, not URLs in the network sense.
 *  - `https://react.dev/errors/` — React 19's minified-error documentation link. The base
 *    string is concatenated with the numeric error code when a message is formatted, so
 *    the digits are not present in the emitted text (`fn("https://react.dev/errors/"+p)`).
 *    It is interpolated into an `Error` message that a human reads in the console; no code
 *    fetches it. The entry is the base, and it permits only that path on that host.
 *
 * Adding an entry here is the concession, and it must be argued in the diff — the same
 * rule TST-037 applies to the CSP directive set (RVW-130). A new entry that is not in
 * this list fails the scan, which is the point.
 */
const INERT_ORIGINS = [
  /http:\/\/www\.w3\.org\/2000\/svg/g,
  /http:\/\/www\.w3\.org\/1999\/xhtml/g,
  /http:\/\/www\.w3\.org\/1999\/xlink/g,
  /http:\/\/www\.w3\.org\/XML\/1998\/namespace/g,
  /http:\/\/www\.w3\.org\/1998\/Math\/MathML/g,
  /https:\/\/react\.dev\/errors\//g,
]

/** A `http(s)://` origin, up to the first character that cannot continue it. */
const ORIGIN = /https?:\/\/[^"'`\s)]*/g

/** Every file under `directory`, recursively, whatever its extension. */
function everyFileUnder(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = `${directory}/${entry.name}`
    return entry.isDirectory() ? everyFileUnder(path) : [path]
  })
}

/** Every `.ts`/`.tsx` file under `directory`, recursively. */
function filesUnder(directory: string): string[] {
  return everyFileUnder(directory).filter((path) => /\.(ts|tsx)$/.test(path))
}

/**
 * The build-output specs (TST-013/TST-015/TST-037) read `dist/`, which only exists after
 * `npm run build`. Without it they used to `context.skip()` — a green run that asserted
 * nothing, which is the vacuous-skip failure mode RVW-143 recorded. In CI the build
 * always precedes the suite, so a missing `dist/` there means the build output vanished,
 * not that the check was optional: `CI_REQUIRE_BUILD=1` turns the skip into a failure.
 * Local runs keep the skip (and print why) because `npm test` alone is a legitimate
 * fast loop; TASK-009's CI sets the flag, and its next step fails on a "skipped" summary.
 */
// CI's own shell proves the artefact exists (the workflow asserts `test -f` immediately
// before this suite and exports `CI_BUILD_PRESENT=1`). Trusting that verdict, rather than a
// second `existsSync` from inside the test process, is deliberate: CI's first run had the
// shell find `dist/index.html` and the test process report it missing at the same absolute
// path. When the spec then READS the file it will fail loudly if it genuinely is not there —
// a read error is a failure, a skip is not.
const HAS_BUILD =
  process.env.CI_BUILD_PRESENT === '1' || existsSync(DIST_INDEX_PATH)
const REQUIRES_BUILD_IN_CI = process.env.CI_REQUIRE_BUILD === '1'

export function skipWithoutBuild(
  context: { skip: () => void },
  spec: string,
  // Injected so the throw path can be exercised (RVW-198). The defaults are the real
  // module-level facts; a test passes them explicitly because a branch that never runs
  // is indistinguishable from a branch that cannot work — which is how the dead `tee`
  // guard (RVW-191) survived its own test.
  hasBuild: boolean = HAS_BUILD,
  requiresBuild: boolean = REQUIRES_BUILD_IN_CI,
): boolean {
  if (hasBuild) return false

  const reason = `${DIST_INDEX_PATH} does not exist`
  if (requiresBuild) {
    throw new Error(
      `${spec} cannot run: ${reason}, and CI_REQUIRE_BUILD=1 is set. A built-output spec may not skip in CI (RVW-143) — the build step must precede the suite.`,
    )
  }

  console.log(`${spec} skipped — ${reason}. Run "npm run build" before this suite to execute it.`)
  context.skip()
  return true
}

function source(path: string): string {
  return readFileSync(path, 'utf8')
}

/** The whole shipped source tree: components, domain, test utilities. */
const SOURCE_FILES = filesUnder('src')

/** `from 'react'`, `from 'react-dom'`, or `require('react')` — the domain boundary. */
const REACT_IMPORT = /(?:from\s+['"]react(?:-dom)?['"]|require\(\s*['"]react(?:-dom)?['"]\s*\))/

/** The sink list from TST-012 / DES-001 invariant (b). */
const RAW_HTML_SINKS = [
  'dangerouslySetInnerHTML',
  'innerHTML',
  'outerHTML',
  'insertAdjacentHTML',
  'document.write',
  'eval(',
  'new Function',
]

const DOMAIN_FUNCTIONS = ['validateDraft', 'addApplication', 'countByStatus']

describe('TST-011 the domain module imports nothing from React', () => {
  it('TST-011 has no react or react-dom import anywhere under src/domain', () => {
    const offenders = filesUnder(DOMAIN_ROOT).filter((file) => REACT_IMPORT.test(source(file)))

    expect(offenders).toEqual([])
  })

  it('TST-011 declares each domain function in exactly one file', () => {
    for (const name of DOMAIN_FUNCTIONS) {
      const declaration = new RegExp(`\\b(?:function|const)\\s+${name}\\b`)
      const declaringFiles = SOURCE_FILES.filter((file) => declaration.test(source(file)))

      // One module owns each rule: no component re-implements validation or counting.
      expect([name, declaringFiles]).toEqual([name, ['src/domain/applications.ts']])
    }
  })
})

describe('TST-012 no user-controlled text reaches a raw-HTML sink', () => {
  it('TST-012 has no raw-HTML sink and no dynamic-eval call under src', () => {
    const offenders = SOURCE_FILES.filter((file) => file !== POLICY_FILE).filter((file) => {
      const text = source(file)
      return RAW_HTML_SINKS.some((sink) => text.includes(sink))
    })

    expect(offenders).toEqual([])
  })
})

describe('TST-013 the built app has no server tier and no third-party origin', () => {
  it('TST-013 declares none of express, sqlite3 or better-sqlite3 as a dependency', () => {
    const manifest = JSON.parse(source('package.json')) as {
      dependencies?: Record<string, string>
    }
    const dependencies = Object.keys(manifest.dependencies ?? {})

    const forbidden = dependencies.filter((name) =>
      ['express', 'sqlite3', 'better-sqlite3'].includes(name),
    )

    expect(forbidden).toEqual([])
  })

  it('TST-013 emits no http(s) runtime origin anywhere under dist/', (context) => {
    if (skipWithoutBuild(context, 'TST-013')) return

    // RVW-184: the scan used to read `dist/index.html` only, so every origin in the JS
    // bundle — the file that actually makes requests — went unchecked. The scope is now
    // the whole emitted directory. The two claims below stop a scan over nothing from
    // passing: a build that emits no files, or no script, is a failed precondition.
    const emitted = everyFileUnder(DIST_DIR)
    expect(emitted).toContain(DIST_INDEX)
    expect(emitted.some((file) => file.endsWith('.js'))).toBe(true)

    const offenders: string[] = []
    for (const file of emitted) {
      const residue = INERT_ORIGINS.reduce((text, inert) => text.replace(inert, ''), source(file))
      for (const match of residue.match(ORIGIN) ?? []) offenders.push(`${file}: ${match}`)
    }

    expect(offenders).toEqual([])
  })
})

describe('TST-015 the built app is served from the repository subpath', () => {
  // REQ-003 AC2. This criterion had a trace edge to TST-015 since sprint 1 and no test
  // behind it (sprint-1 review.md:189 recorded that it was "evidenced by npm run build, not
  // encoded"; RVW-178). It is the one precondition the Pages publish depends on: a build
  // with `base: '/'` emits `/assets/…` and would 404 on enchi-ko.github.io/miniproject/,
  // while every other test — including TST-013 and TST-037 — still passes.
  it('TST-015 emits no root-absolute /assets/ reference in dist/index.html', (context) => {
    if (skipWithoutBuild(context, 'TST-015')) return

    // Both attributes matter: `src` for the module script, `href` for any stylesheet Vite
    // emits. A root-absolute reference is what breaks on a project Pages URL.
    expect(source(DIST_INDEX_PATH)).not.toMatch(/(?:src|href)="\/assets\//)
  })

  it('TST-015 prefixes emitted asset URLs with the /miniproject/ base path', (context) => {
    if (skipWithoutBuild(context, 'TST-015')) return

    const html = source(DIST_INDEX_PATH)
    const referenced = [...html.matchAll(/(?:src|href)="([^"]*assets\/[^"]*)"/g)].map(
      (match) => match[1],
    )

    // At least one asset must be referenced, otherwise this test would pass vacuously on a
    // build that emits nothing — the failure mode it exists to catch.
    expect(referenced.length).toBeGreaterThan(0)
    for (const url of referenced) expect(url.startsWith('/miniproject/assets/')).toBe(true)
  })
})

/**
 * TST-037 — the built app carries a CSP placed before any script
 *
 * Validates: REQ-003 (AC3) · enforces DES-009 / DEC-010 (RVW-112)
 * Enforces: a production-only meta CSP injected at build, ordered **before** Vite's
 *           module script
 * Given: a completed `npm run build`
 * When: `dist/index.html` is read
 * Then: the policy is present, its directive set is exactly DEC-010's, `style-src`
 *       carries no `'unsafe-inline'`, and the tag precedes the first `<script>`
 * Level: policy
 *
 * The ordering assertion is the point, not a nicety: a browser applies a meta policy
 * from the place it is parsed, so a tag emitted after Vite's module script would be a
 * policy that silently governs nothing — exactly the trap RVW-112 named, and why the
 * implementation uses a `head-prepend` tag descriptor instead of a string replace.
 * The directive set is written out here rather than imported from `vite.config.ts`;
 * a test that reads its expectation from the code under test cannot fail a widening
 * of that code (RVW-130 — the concession, if ever needed, must be an explicit edit here
 * plus a DEC-010 amendment, not a silent consequence of the plugin).
 */
const EXPECTED_CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "img-src 'self' data:",
  "style-src 'self'",
]

/** The `<meta>` tag carrying the policy, and its `content` attribute, or `null`. */
function cspMetaTag(html: string): { tag: string; content: string } | null {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? []
  const tag = tags.find((candidate) => /http-equiv="Content-Security-Policy"/i.test(candidate))
  const content = tag?.match(/\bcontent="([^"]*)"/i)

  return tag && content ? { tag, content: content[1] } : null
}

/**
 * Vite writes the attribute value HTML-encoded — `'self'` lands as `&#39;self&#39;` — and
 * the browser decodes character references inside an attribute value before it parses
 * the policy. The comparison has to model that decode, or it would be testing the
 * serialisation of the attribute rather than the policy a browser receives.
 */
function decodeAttributeValue(value: string): string {
  return value
    .replace(/&#(?:39|x27);/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
}

/** The policy as a comparable directive list: whitespace collapsed, `;`-separated. */
function directivesOf(content: string): string[] {
  return decodeAttributeValue(content)
    .replace(/\s+/g, ' ')
    .split(';')
    .map((directive) => directive.trim())
    .filter((directive) => directive !== '')
    .sort()
}

describe('TST-037 the built app carries a CSP placed before any script', () => {
  // Same convention as TST-013: without a build the checks are skipped with a printed
  // reason locally, and fail in CI where CI_REQUIRE_BUILD=1 guarantees the build ran.
  const skipWithoutDist = (context: { skip: () => void }): boolean =>
    skipWithoutBuild(context, 'TST-037')

  it('TST-037 emits the exact DEC-010 directive set', (context) => {
    if (skipWithoutDist(context)) return

    const meta = cspMetaTag(source(DIST_INDEX_PATH))

    expect(meta).not.toBeNull()
    // Sorted, order-insensitive comparison of the whole set: an added, removed or
    // widened directive all fail here, which is what "exactly" has to mean.
    expect(directivesOf(meta!.content)).toEqual([...EXPECTED_CSP_DIRECTIVES].sort())
  })

  it('TST-037 needs no unsafe-inline in style-src', (context) => {
    if (skipWithoutDist(context)) return

    const meta = cspMetaTag(source(DIST_INDEX_PATH))
    const styleSrc = directivesOf(meta?.content ?? '').find((directive) =>
      directive.startsWith('style-src'),
    )

    expect(styleSrc).toBe("style-src 'self'")
    expect(styleSrc).not.toContain("'unsafe-inline'")
  })

  it('TST-037 places the policy before the first script', (context) => {
    if (skipWithoutDist(context)) return

    const html = source(DIST_INDEX_PATH)
    const meta = cspMetaTag(html)
    const policyAt = meta ? html.indexOf(meta.tag) : -1
    const scriptAt = html.indexOf('<script')

    expect(policyAt).toBeGreaterThanOrEqual(0)
    expect(scriptAt).toBeGreaterThanOrEqual(0)
    // Both offsets are positive here, so `indexOf(csp) < indexOf('<script')` is a real
    // ordering claim rather than two -1s comparing equal.
    expect(policyAt).toBeLessThan(scriptAt)
  })
})

/**
 * TST-038 — `storage.ts` obeys the DEC-008 mechanism rules
 *
 * Validates: REQ-003 (AC3) · enforces DEC-008, DEC-011
 * Enforces: no `Object.assign`/spread-into-defaults of parsed data; no module-level
 *           `localStorage` reference
 * Given: `src/storage.ts`
 * When: statically scanned
 * Then: neither pattern appears — the first prevents prototype pollution, the second
 *       prevents an import-time `SecurityError` blanking the page (RVW-117)
 * Level: policy
 *
 * The static scan is a cheap proxy, not the proof: TST-022's own-`__proto__` payload and
 * TST-027's throwing-getter import are the behavioural checks. This one fails fast on a
 * pattern that would reintroduce either defect in a future edit.
 */
describe('TST-038 storage.ts obeys the DEC-008 mechanism rules', () => {
  /** The scanned source without comments: a comment naming a forbidden call is not a use. */
  function codeOnly(text: string): string {
    return text
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n')
      .filter((line) => !line.trim().startsWith('//'))
      .join('\n')
  }

  it('TST-038 merges no parsed data with Object.assign or a spread', () => {
    expect(existsSync(STORAGE_FILE)).toBe(true)

    const code = codeOnly(source(STORAGE_FILE))

    // Merging a parsed entry into a fresh default is the prototype-pollution shape.
    expect(code).not.toMatch(/\bObject\s*\.\s*assign\b/)
    expect(code).not.toMatch(/\.\.\.\s*(?:parsed|payload|stored|entry|rawEntry|raw)\b/)
  })

  it('TST-038 references localStorage only inside a function, never at module scope', () => {
    expect(existsSync(STORAGE_FILE)).toBe(true)

    const code = codeOnly(source(STORAGE_FILE))

    // This source indents every function body, so an unindented line that mentions the
    // store is a module-level evaluation — which would throw before render in a blocked
    // context and blank the page.
    const moduleLevelReferences = code.split('\n').filter((line) => {
      const mentionsStore = /\blocalStorage\b/.test(line)
      const unindented = /^\S/.test(line)
      return mentionsStore && unindented
    })

    expect(moduleLevelReferences).toEqual([])
  })
})

/**
 * TST-050 — the CI workflow enforces the delivery contract
 *
 * Validates: REQ-003 (AC5) · Enforces: DES-014 (RVW-143/155/172/179/184/185)
 * Given: `.github/workflows/`
 * When: the workflow files are read
 * Then: the build job runs `npm ci`, then `npm run build`, then the suite; a skip of the
 *       built-output specs fails the run; `pages: write`/`id-token: write` are on the
 *       deploy job only; deploy is gated to `refs/heads/main`; every `uses:` is a 40-hex
 *       commit SHA with a version comment; and the origin scan covers all of `dist/`
 * Level: policy
 *
 * Why a line scan and no YAML parser: this project has no YAML dependency and TASK-009 is
 * not allowed to add one for a test. The scan is targeted, not a general parse — it relies
 * on the two facts these files hold: two-space indentation per job, and job blocks
 * separated by a 2-space key. Both files are written by this repository, so the shape is
 * ours to keep.
 *
 * What it proves and what it does not: it proves the contract is *written down* in the
 * workflow. It cannot prove GitHub accepts the file, that the SHAs resolve, that the
 * runner has Node 22, or that `npm ci` exits 0 — only a real push does that. That gap is
 * why the assertions are worth having anyway: a reverted permission or a floating tag is
 * a defect a static read catches and a human reviewer does not.
 *
 * The deeper proof is the mutation recorded at TASK-009: moving `pages: write` back to the
 * workflow level made this file fail, and restoring it made it pass.
 */
const WORKFLOW_CI = '.github/workflows/ci.yml'
const WORKFLOW_PAGES = '.github/workflows/pages.yml'
const WORKFLOW_FILES = [WORKFLOW_CI, WORKFLOW_PAGES]

/**
 * The YAML with comments removed, for key/extent scanning.
 *
 * A line whose first non-space character is `#` is dropped, and a `  # …` run on a content
 * line is cut. Naive by design: no value in these workflows contains `#`, and a future one
 * that does would fail a test here loudly rather than be silently mangled. Comment text is
 * where these files *talk about* `pages: write` and `npm run build`, so leaving it in would
 * let the assertions pass on prose alone.
 */
function withoutComments(text: string): string {
  return text
    .split('\n')
    .map((line) => (line.trimStart().startsWith('#') ? '' : line.replace(/\s+#.*$/, '')))
    .join('\n')
}

/** One job's lines, from its `  name:` key to the next 2-space key. */
function jobBlock(file: string, job: string): string {
  const lines = withoutComments(source(file)).split('\n')
  const jobsAt = lines.indexOf('jobs:')
  if (jobsAt < 0) throw new Error(`${file} has no jobs: section`)

  const start = lines.findIndex((line, index) => index > jobsAt && line === `  ${job}:`)
  if (start < 0) throw new Error(`${file} has no job named ${job}`)

  const block = [lines[start]]
  for (let index = start + 1; index < lines.length; index += 1) {
    // A 2-space key after the job key starts the next job; anything deeper belongs to it.
    if (/^ {2}[A-Za-z0-9_-]+:/.test(lines[index])) break
    block.push(lines[index])
  }

  return block.join('\n')
}

/** The `run:` text of the CI step that scans `dist/`, continuation lines included. */
function originScanStep(): string {
  const lines = withoutComments(source(WORKFLOW_CI)).split('\n')
  const start = lines.findIndex((line) => /grep\s+-r/.test(line) && /https\?/.test(line))
  if (start < 0) throw new Error(`${WORKFLOW_CI} has no recursive origin scan over dist/`)

  let end = start
  while (lines[end].trimEnd().endsWith('\\')) end += 1

  return lines.slice(start, end + 1).join('\n')
}

describe('TST-050 the CI workflow enforces the delivery contract', () => {
  it('TST-050 builds before it tests, from the lockfile, with coverage thresholds', () => {
    const build = jobBlock(WORKFLOW_CI, 'build')

    const installAt = build.search(/npm ci\b/)
    const buildAt = build.search(/npm run build\b/)
    const testCommand = build.match(/npm (?:run )?(?:test|coverage)[^\n]*/)?.[0] ?? ''
    const testAt = build.search(/npm (?:run )?(?:test|coverage)\b/)

    // The order is the contract: install from the lockfile, build, then test. A test
    // command before the build is the RVW-143 regression — dist/ does not exist yet, so
    // TST-013/TST-015/TST-037 skip and the run reports green asserting nothing.
    expect(installAt).toBeGreaterThanOrEqual(0)
    expect(buildAt).toBeGreaterThan(installAt)
    expect(testAt).toBeGreaterThan(buildAt)
    // The 60% floors live in vite.config.ts and only apply with `--coverage`; `npm test`
    // is `vitest run` and would leave them unenforced (RVW-093).
    expect(testCommand).toMatch(/coverage/)
  })

  it('TST-050 makes a skipped built-output spec fail the run (RVW-143)', () => {
    const ci = withoutComments(source(WORKFLOW_CI))

    // Two independent guards: the env flag the specs read (a skip becomes an assertion
    // failure), and the step that fails on a summary still reporting skips.
    // Either spelling is acceptable: a step-level `env:` entry or an inline assignment in the
    // run block. Both reach the test process; CI's first run proved the env form alone was not
    // enough, so the workflow now also assigns it inline next to the command that reads it.
    expect(ci).toMatch(/CI_REQUIRE_BUILD\s*[:=]\s*'?1'?/)
    expect(ci).toMatch(/grep -q 'skipped'/)
    // The flag is only real if the specs consume it; a CI-side name alone would be a
    // comment that looks like a control.
    expect(source(POLICY_FILE)).toMatch(/process\.env\.CI_REQUIRE_BUILD === '1'/)
  })

  it('TST-050 scopes the deployment tokens to the deploy job (RVW-155)', () => {
    const pages = withoutComments(source(WORKFLOW_PAGES))
    const jobsAt = pages.indexOf('jobs:')
    expect(jobsAt).toBeGreaterThan(0)

    // Workflow-level default: read-only. A token granted here is held by every job,
    // including the one that runs `npm ci` and `npm run build`.
    expect(pages.slice(0, jobsAt)).not.toMatch(/pages:\s*write/)
    expect(pages.slice(0, jobsAt)).not.toMatch(/id-token:\s*write/)

    expect(jobBlock(WORKFLOW_PAGES, 'build')).not.toMatch(/pages:\s*write/)
    expect(jobBlock(WORKFLOW_PAGES, 'build')).not.toMatch(/id-token:\s*write/)

    const deploy = jobBlock(WORKFLOW_PAGES, 'deploy')
    expect(deploy).toMatch(/pages:\s*write/)
    expect(deploy).toMatch(/id-token:\s*write/)
  })

  it('TST-050 gates the deploy job to refs/heads/main (RVW-179)', () => {
    expect(jobBlock(WORKFLOW_PAGES, 'deploy')).toMatch(
      /if:\s*github\.ref\s*==\s*'refs\/heads\/main'/,
    )
  })

  it('TST-050 runs no repository code in the deploy job (DES-014)', () => {
    const deploy = jobBlock(WORKFLOW_PAGES, 'deploy')

    // The job deploys the artefact `build` produced. A checkout, an install or a build
    // here would put repository code on the job that holds the Pages token.
    expect(deploy).not.toMatch(/\buses:\s*actions\/checkout@/)
    expect(deploy).not.toMatch(/\bnpm\b/)
    expect(deploy).not.toMatch(/^\s+run:/m)
  })

  it('TST-050 pins every action to a 40-hex commit with its version (RVW-172/185)', () => {
    for (const file of WORKFLOW_FILES) {
      const uses = source(file)
        .split('\n')
        .filter((line) => /^\s*(?:-\s+)?uses:/.test(line))

      expect([file, uses.length > 0]).toEqual([file, true])
      for (const line of uses) {
        // A tag (`@v4`) can be moved by whoever owns the action; a SHA cannot. The version
        // comment keeps the pin readable so a reviewer can see what moved.
        expect([file, line.trim()]).toEqual([
          file,
          expect.stringMatching(/^uses:\s*\S+@[0-9a-f]{40}\s+#\s+v\d+\.\d+\.\d+$/),
        ])
      }
    }
  })

  it('TST-050 scans every emitted file under dist/, not only index.html (RVW-184)', () => {
    // The scan is TST-013's, in this file: it must walk the directory. This asserts the
    // scope is declared as the whole directory rather than a single filename; the
    // behavioural proof is TST-013 failing when an origin is added to a JS chunk.
    expect(source(POLICY_FILE)).toMatch(/everyFileUnder\(DIST_DIR\)/)

    const step = originScanStep()
    expect(step).toMatch(/\bdist\b/)
    expect(step).not.toContain('dist/index.html')

    // The inert-origin allowlist is duplicated between the policy test and the shell
    // scan. Duplicating a rule is how the two drift apart, so their entries are compared
    // here: a change to one list alone fails this assertion.
    const normalized = step.replace(/\\/g, '')
    for (const fragment of [
      '2000/svg',
      '1999/xhtml',
      '1999/xlink',
      'XML/1998/namespace',
      '1998/Math/MathML',
      'react.dev/errors',
    ]) {
      expect([fragment, normalized.includes(fragment)]).toEqual([fragment, true])
    }
  })
})

describe('TST-050 rotation exists for the pins it enforces (RVW-172/185)', () => {
  it('TST-050 configures weekly grouped github-actions updates', () => {
    const dependabot = withoutComments(source('.github/dependabot.yml'))
    const githubActions = dependabot.slice(dependabot.indexOf('package-ecosystem: github-actions'))

    expect(dependabot).toMatch(/^version:\s*2$/m)
    expect(githubActions).toMatch(/interval:\s*weekly/)
    // Grouped: five pin bumps in one reviewable diff rather than five PRs a human learns
    // to ignore.
    expect(githubActions).toMatch(/groups:/)
  })
})

describe('RVW-198 the CI skip guard can actually fire', () => {
  it('throws instead of skipping when CI_REQUIRE_BUILD is in force', () => {
    const skip = vi.fn()

    expect(() => skipWithoutBuild({ skip }, 'TST-013', false, true)).toThrow(
      /may not skip in CI/,
    )
    expect(skip).not.toHaveBeenCalled()
  })

  it('still skips locally, where a missing build is not an error', () => {
    const skip = vi.fn()

    expect(skipWithoutBuild({ skip }, 'TST-013', false, false)).toBe(true)
    expect(skip).toHaveBeenCalledOnce()
  })
})
