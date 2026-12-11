import { existsSync, readdirSync, readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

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
const DIST_INDEX = 'dist/index.html'
const STORAGE_FILE = 'src/storage.ts'

/** Every `.ts`/`.tsx` file under `directory`, recursively. */
function filesUnder(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = `${directory}/${entry.name}`
    if (entry.isDirectory()) return filesUnder(path)
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : []
  })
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

  // The build output only exists after `npm run build`; without it the check is skipped
  // with a printed reason rather than silently passing as if it had run.
  const hasBuild = existsSync(DIST_INDEX)

  it('TST-013 emits no http(s) runtime origin in dist/index.html', (context) => {
    if (!hasBuild) {
      console.log(
        `TST-013 skipped — ${DIST_INDEX} does not exist. Run "npm run build" before this suite to execute the emitted-origin scan.`,
      )
      context.skip()
      return
    }

    expect(source(DIST_INDEX)).not.toMatch(/https?:\/\//)
  })
})

describe('TST-015 the built app is served from the repository subpath', () => {
  // REQ-003 AC2. This criterion had a trace edge to TST-015 since sprint 1 and no test
  // behind it (sprint-1 review.md:189 recorded that it was "evidenced by npm run build, not
  // encoded"; RVW-178). It is the one precondition the Pages publish depends on: a build
  // with `base: '/'` emits `/assets/…` and would 404 on enchi-ko.github.io/miniproject/,
  // while every other test — including TST-013 and TST-037 — still passes.
  const hasBuild = existsSync(DIST_INDEX)

  it('TST-015 emits no root-absolute /assets/ reference in dist/index.html', (context) => {
    if (!hasBuild) {
      console.log(
        `TST-015 skipped — ${DIST_INDEX} does not exist. Run "npm run build" before this suite to execute the subpath scan.`,
      )
      context.skip()
      return
    }

    // Both attributes matter: `src` for the module script, `href` for any stylesheet Vite
    // emits. A root-absolute reference is what breaks on a project Pages URL.
    expect(source(DIST_INDEX)).not.toMatch(/(?:src|href)="\/assets\//)
  })

  it('TST-015 prefixes emitted asset URLs with the /miniproject/ base path', (context) => {
    if (!hasBuild) {
      context.skip()
      return
    }

    const html = source(DIST_INDEX)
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
  // reason, never silently reported as passing.
  const hasBuild = existsSync(DIST_INDEX)
  const skipWithoutBuild = (context: { skip: () => void }): boolean => {
    if (hasBuild) return false
    console.log(
      `TST-037 skipped — ${DIST_INDEX} does not exist. Run "npm run build" before this suite to execute the CSP assertion.`,
    )
    context.skip()
    return true
  }

  it('TST-037 emits the exact DEC-010 directive set', (context) => {
    if (skipWithoutBuild(context)) return

    const meta = cspMetaTag(source(DIST_INDEX))

    expect(meta).not.toBeNull()
    // Sorted, order-insensitive comparison of the whole set: an added, removed or
    // widened directive all fail here, which is what "exactly" has to mean.
    expect(directivesOf(meta!.content)).toEqual([...EXPECTED_CSP_DIRECTIVES].sort())
  })

  it('TST-037 needs no unsafe-inline in style-src', (context) => {
    if (skipWithoutBuild(context)) return

    const meta = cspMetaTag(source(DIST_INDEX))
    const styleSrc = directivesOf(meta?.content ?? '').find((directive) =>
      directive.startsWith('style-src'),
    )

    expect(styleSrc).toBe("style-src 'self'")
    expect(styleSrc).not.toContain("'unsafe-inline'")
  })

  it('TST-037 places the policy before the first script', (context) => {
    if (skipWithoutBuild(context)) return

    const html = source(DIST_INDEX)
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
