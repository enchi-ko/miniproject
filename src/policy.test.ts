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
