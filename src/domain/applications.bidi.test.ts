import { describe, expect, it } from 'vitest'

import { validateDraft } from './applications'
import { load } from '../storage'
import { seedEnvelope } from '../test/storage-fixtures'

/**
 * RVW-170 — Bidi and other Unicode formatting characters are refused
 *
 * TASK-014 acceptance criterion: "Bidi formatting characters are refused by the same
 * predicate the form uses." A `Cf` (format) character is invisible in the rendered string,
 * so a stored `company` can render as one name while its announcement (and any later copy
 * of the text) reads as another — a display-spoofing vector that survives every length and
 * emptiness check. The read path and the form both call `validateDraft`, so one predicate
 * closes both doors (DES-010's own rule; DEC-008's untrusted-boundary stance).
 *
 * The characters below are the U+202A–202E bidi overrides/embeddings, the U+2066–2069
 * isolates, and representative other `Cf` characters (zero-width space, BOM, soft hyphen).
 */

/** A representative set of `Cf` characters, each with a label for the failure message. */
const FORMAT_CHARACTERS: ReadonlyArray<readonly [string, string]> = [
  ['U+202A LRE', '\u202a'],
  ['U+202B RLE', '\u202b'],
  ['U+202C PDF', '\u202c'],
  ['U+202D LRO', '\u202d'],
  ['U+202E RLO', '\u202e'],
  ['U+2066 LRI', '\u2066'],
  ['U+2067 RLI', '\u2067'],
  ['U+2068 FSI', '\u2068'],
  ['U+2069 PDI', '\u2069'],
  ['U+200B zero-width space', '\u200b'],
  ['U+FEFF BOM', '\ufeff'],
  ['U+00AD soft hyphen', '\u00ad'],
]

describe('RVW-170 the form predicate refuses Unicode format characters', () => {
  for (const [label, character] of FORMAT_CHARACTERS) {
    it(`RVW-170 refuses ${label} in the company`, () => {
      const result = validateDraft({ company: `Acme${character}Corp`, role: 'Trainer' })

      expect(result.ok).toBe(false)
      if (result.ok) throw new Error('expected the draft to be refused')
      expect(result.errors.company).toBe('Company must not contain invisible formatting characters')
      expect(result.errors.role).toBeUndefined()
    })

    it(`RVW-170 refuses ${label} in the role`, () => {
      // Mid-string, for every character: the fields are trimmed before validation
      // (REQ-001 AC4), so a *trailing* U+FEFF is legitimately removed by `trim()` before
      // the rule sees it and refusing it would assert a sequence the contract never
      // produces.
      const result = validateDraft({ company: 'Acme', role: `Train${character}er` })

      expect(result.ok).toBe(false)
      if (result.ok) throw new Error('expected the draft to be refused')
      expect(result.errors.role).toBe('Role must not contain invisible formatting characters')
      expect(result.errors.company).toBeUndefined()
    })
  }

  it('RVW-170 still accepts ordinary text, accents and emoji', () => {
    // A plain emoji (U+1F642) is `So`, not `Cf`, and passes. Emoji ZWJ sequences such as
    // 👩‍💻 carry U+200D — a `Cf` character — so they are refused by the same rule; that is
    // recorded in the PRODUCE report because it is a real UX consequence of "all Cf".
    const result = validateDraft({ company: 'Kovács & Fils', role: 'Ingénieure 🙂' })

    expect(result.ok).toBe(true)
  })
})

describe('RVW-170 the same predicate drops a stored entry carrying a format character', () => {
  it('RVW-170 drops the bidi entry and keeps the others, with no unreadable notice', () => {
    // The envelope is valid: the defect is inside one entry, so this is the partial-invalid
    // class (REQ-005 AC3–AC5), not AC12's unreadable class — no notice, no quarantine.
    seedEnvelope([
      { id: 'ok', company: 'Acme', role: 'Trainer', status: 'pending' },
      { id: 'spoof', company: 'Acme\u202e', role: 'Trainer', status: 'pending' },
    ])

    const loaded = load()

    expect(loaded.notice).toBeNull()
    expect(loaded.applications.map((application) => application.id)).toEqual(['ok'])
  })
})
