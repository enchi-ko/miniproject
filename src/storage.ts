import {
  STATUS_ORDER,
  validateDraft,
  type Application,
  type Status,
} from './domain/applications'

/**
 * Browser storage for the application list (sprint 2 TASK-005; contract v2 in sprint 3
 * TASK-014).
 *
 * Provider of the `storage` interface contract (sprint-3 design.md — DES-010..DES-012,
 * DEC-015); consumer is `App`. The stored value is an **envelope**, `{ v, applications }`,
 * in the same key a bare array used to occupy: one version home, one migration branch.
 *
 * Security invariants enforced here, and by TST-038/TST-040..TST-044:
 *   - **No module-level `localStorage` reference.** The store is obtained inside the
 *     `try` of each operation, because browsers can throw from the property getter
 *     (SecurityError in blocked or partitioned contexts). A module-level read would kill
 *     the app at import time and render a blank page (RVW-117).
 *   - **The envelope is a trust input.** `v` and `applications` are read as **own**
 *     properties; `v` must be a number, an integer and `>= 1`; `applications` must be an
 *     array. No coercion (`"2"`, `2.5`, `-1`, `null` are unreadable, not "close enough")
 *     and no `Object.assign`/spread of the parsed envelope into defaults — that is the
 *     `__proto__` pollution shape (DEC-008, RVW-001/RVW-134, DES-010 security pass).
 *   - **Every parsed entry is rebuilt field by field.** Parsed data is never merged with
 *     `Object.assign` or spread into a default (DEC-008, RVW-001).
 *   - **Validate, then drop, then cap.** The cap applies to the *retained valid* entries,
 *     never to the raw list: a payload whose first 500 entries are junk (one ~90 KB write
 *     from a sibling project on the shared Pages origin) must not shadow the user's real
 *     data and blank the list (RVW-110).
 *   - **An unreadable payload is never silently discarded.** It is classified as
 *     unreadable (not "empty"), copied once to a quarantine key, and — if the copy cannot
 *     be made — a write is refused rather than allowed to overwrite the only copy
 *     (REQ-005 AC12, DES-011).
 */

/** Versioned, app-specific key. `localStorage` is per origin, not per path (RVW-002). */
export const STORAGE_KEY = 'jobtrack.v1.applications'

/**
 * The payload schema version (DES-010). It lives **in the payload**; the key name is not
 * bumped alongside it, because two version homes drift and a key bump strands every
 * existing user's data in a key the new build never reads (REQ-005 AC11).
 */
export const CURRENT_VERSION = 2

/**
 * Where an unreadable payload is preserved before the first write of the session
 * (DES-011). Written **only if empty — first copy wins**: the earliest recoverable bytes
 * are the ones a human is most likely to want, so a later unreadable payload must not
 * replace them. Cleared only by `?reset=all`.
 */
export const QUARANTINE_KEY = `${STORAGE_KEY}.unreadable`

/** How many valid entries are retained (reconciled with REQ-101's 500-entry fixture). */
export const ENTRY_LIMIT = 500

/**
 * How many raw entries are inspected at most, before validation. Greater than
 * `ENTRY_LIMIT` on purpose: the scan bound exists to keep cost independent of an
 * attacker-chosen payload size, not to cap the result — capping raw entries first is
 * the defect RVW-110 caught.
 */
export const RAW_SCAN_LIMIT = 1000

/** The `id` bound from the contract (RVW-116); rows are keyed by `id`. */
export const MAX_ID_LENGTH = 64

/**
 * What a read could not do, or `null` when it did everything (DES-012).
 *
 * `over-cap` keeps its `discarded` count: the read-side loss is announced, never silent
 * (REQ-005 AC13, RVW-183).
 */
export type LoadNotice = 'unreadable' | 'over-cap'

/** A read either carries a list plus its notice, or an empty list and the unreadable one. */
export type LoadResult = {
  applications: Application[]
  notice: LoadNotice | null
  /** Entries dropped by the cap on this read (present only with `notice: 'over-cap'`). */
  discarded?: number
  /**
   * Whether the quarantine key holds a preserved copy after this read. Needed by the
   * notice copy (DES-011): "a copy is kept" must only be said when one is, and a failed
   * copy is exactly the case where writes are blocked.
   */
  quarantined: boolean
}

/**
 * Why a write could not complete (REQ-005 AC9): one cause, one fixed message.
 *
 * `cap` (RVW-140): the read path retains the **first** `ENTRY_LIMIT` entries, so a longer
 * array written whole would lose the newest entry on the next load — refusing keeps
 * storage and `load()` in agreement and makes the loss audible.
 *
 * `unreadable` (sprint 3 — DES-012 security pass, DEC-015): the session loaded a payload
 * that could not be quarantined, so any write would destroy the only copy; or the payload
 * is newer than this build and must never be overwritten (DES-010's downgrade rule).
 */
export type SaveFailureReason = 'quota' | 'unavailable' | 'cap' | 'unreadable'

/** A write either succeeded or carries the reason it did not. Never throws. */
export type SaveResult = { ok: true } | { ok: false; reason: SaveFailureReason }

/**
 * Session write guard, armed by the last `load()` and read by `save()`.
 *
 * - A failed quarantine copy blocks writes: destroying bytes a human might recover is the
 *   behaviour AC12 forbids (DES-011).
 * - A payload **newer** than `CURRENT_VERSION` blocks writes even when its copy succeeded:
 *   "never overwritten" is absolute (DES-010); the remedy is `?reset=all`, which the user
 *   performs deliberately.
 *
 * `load()` recomputes it on every read, so the next read retries a failed copy and unblocks
 * on success. `save()` before any `load()` in a session sees `false`; `App` always loads
 * first.
 */
let writeBlocked = false
/** Why writes are refused this session; the reason the banner must state (RVW-190). */
let blockedReason: SaveFailureReason = 'unreadable'

/**
 * Control characters are unusable in an id and invisible in a message.
 *
 * Written as a code-point check rather than a regex: `no-control-regex` (eslint
 * recommended) rejects the escaped range in either form, and a disable comment would
 * hide a real rule for one line of arithmetic.
 */
function hasControlCharacter(value: string): boolean {
  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0
    if (codePoint <= 0x1f || (codePoint >= 0x7f && codePoint <= 0x9f)) return true
  }
  return false
}

/** The store, or `null` where there is no window (SSR, tests without jsdom). */
function getStore(): Storage | null {
  if (typeof window === 'undefined') return null
  return window.localStorage
}

/** An own-property read: an inherited value is never an application field. */
function ownField(entry: Record<string, unknown>, name: string): unknown {
  return Object.hasOwn(entry, name) ? entry[name] : undefined
}

/** The contract's `id` rule: non-empty, at most 64 characters, no control characters. */
function isValidId(id: string): boolean {
  return id.length > 0 && id.length <= MAX_ID_LENGTH && !hasControlCharacter(id)
}

/** The four allowed statuses, read from the domain's single source of truth. */
function isStatus(value: string): value is Status {
  return (STATUS_ORDER as readonly string[]).includes(value)
}

/**
 * Turn one parsed value into a fresh `Application`, or `null` when any rule fails.
 *
 * The object returned is built here from the validated fields — nothing from the parsed
 * value is carried over by reference or merged. Field bounds and trimming are re-applied
 * through `validateDraft`, the same predicate the form uses (REQ-005 AC5, REQ-001 AC5) —
 * which is also what makes the bidi/`Cf` rule (RVW-170) apply to a tampered blob.
 */
function normalizeEntry(value: unknown): Application | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null

  const entry = value as Record<string, unknown>

  const id = ownField(entry, 'id')
  if (typeof id !== 'string' || !isValidId(id)) return null

  const status = ownField(entry, 'status')
  if (typeof status !== 'string' || !isStatus(status)) return null

  const company = ownField(entry, 'company')
  const role = ownField(entry, 'role')
  if (typeof company !== 'string' || typeof role !== 'string') return null

  const validated = validateDraft({ company, role })
  if (!validated.ok) return null

  return {
    id,
    company: validated.value.company,
    role: validated.value.role,
    status,
  }
}

/**
 * The classified payload (DES-010). A bare array is sprint 2's shape and reads as `v: 1`.
 *
 * Classification is deliberately closed: any object that is not a well-formed envelope is
 * `unreadable`. An unknown **extra** key inside a known version is not inspected at all —
 * that is what makes an optional field additive later.
 */
type PayloadShape =
  | { kind: 'readable'; entries: readonly unknown[] }
  | { kind: 'unreadable'; newerVersion: boolean }

function classifyPayload(parsed: unknown): PayloadShape {
  // v1: the bare array sprint 2 wrote (DES-010's migration branch).
  if (Array.isArray(parsed)) return { kind: 'readable', entries: parsed }

  // `null`, a primitive or a function-shaped value: nothing an envelope can be.
  if (typeof parsed !== 'object' || parsed === null) {
    return { kind: 'unreadable', newerVersion: false }
  }

  const envelope = parsed as Record<string, unknown>

  // Own-property, number, integer, >= 1. `"2"`, `2.5`, `-1` and `null` die here; no
  // coercion reaches a branch (DES-010's security pass).
  const version = ownField(envelope, 'v')
  if (
    typeof version !== 'number' ||
    !Number.isInteger(version) ||
    version < 1
  ) {
    return { kind: 'unreadable', newerVersion: false }
  }

  // The downgrade case, checked before the entry array: a newer payload whose shape this
  // build cannot read is still newer, and must never be overwritten (DES-010).
  if (version > CURRENT_VERSION) return { kind: 'unreadable', newerVersion: true }

  const applications = ownField(envelope, 'applications')
  if (!Array.isArray(applications)) return { kind: 'unreadable', newerVersion: false }

  return { kind: 'readable', entries: applications }
}

/**
 * Validate first, drop the invalid and the duplicated, then keep the first ENTRY_LIMIT
 * valid entries. The scan itself is bounded by RAW_SCAN_LIMIT raw entries.
 *
 * `validTotal` continues counting after the cap on purpose: the difference from the
 * retained length is exactly the read-side loss AC13 requires to be announced (RVW-183).
 */
function retainValidEntries(entries: readonly unknown[]): {
  retained: Application[]
  validTotal: number
  truncated: number
} {
  const retained: Application[] = []
  const seenIds = new Set<string>()
  const scanLength = Math.min(entries.length, RAW_SCAN_LIMIT)
  let validTotal = 0

  for (let index = 0; index < scanLength; index += 1) {
    const application = normalizeEntry(entries[index])
    if (application === null || seenIds.has(application.id)) continue

    seenIds.add(application.id)
    validTotal += 1

    if (retained.length < ENTRY_LIMIT) retained.push(application)
  }

  // Entries past RAW_SCAN_LIMIT are never inspected, so their loss cannot be counted exactly.
  // They are reported as discarded rather than omitted: a count that understates the loss is
  // the defect AC13/RVW-196 names.
  return { retained, validTotal, truncated: entries.length - scanLength }
}

/** The empty result, freshly allocated so no caller can share a mutable list. */
function emptyResult(): LoadResult {
  return { applications: [], notice: null, quarantined: false }
}

/**
 * Preserve an unreadable payload, then classify the read (DES-011/DES-012).
 *
 * The quarantine copy is attempted **only when the key is empty** — first copy wins, so a
 * later unreadable payload never replaces the earliest recoverable bytes. A copy that
 * cannot be made (quota, blocked store) blocks writes this session; `load()` retries on
 * the next read. `newerVersion` blocks writes regardless of the copy, because overwriting
 * a newer payload is the one loss the format exists to prevent.
 */
function quarantine(
  store: Storage,
  raw: string,
  newerVersion: boolean,
): LoadResult {
  let quarantined = false
  try {
    const existing = store.getItem(QUARANTINE_KEY)
    if (existing === null || existing === '') {
      store.setItem(QUARANTINE_KEY, raw)
      quarantined = true
    } else {
      // A copy already exists — but it may be a **different** payload's bytes. Reporting
      // "quarantined" for it would invite copying the wrong data and would let the next save
      // overwrite bytes this notice claims are kept (RVW-194). Only an identical copy counts.
      quarantined = existing === raw
    }
  } catch {
    quarantined = false
  }

  writeBlocked = newerVersion || !quarantined
  blockedReason = 'unreadable'

  return { applications: [], notice: 'unreadable', quarantined }
}

/**
 * Read the stored list and classify what the read could not do (REQ-005 AC11–AC13,
 * DES-010..DES-012).
 *
 * Unreadable means **the payload cannot be trusted as a whole**: unparseable JSON, a
 * malformed envelope, or a version newer than this build. An envelope that is valid but
 * whose entries are invalid is the partial-invalid class (REQ-005 AC3–AC5): invalid
 * entries are dropped, the rest render, and **no notice is emitted** (AC4). The two classes
 * were contradictory in the first draft of the requirement; AC4 is the one that stands.
 *
 * This never throws into render, and it arms the session write guard before any `save()`.
 */
export function load(): LoadResult {
  writeBlocked = false
  blockedReason = 'unreadable'

  try {
    const store = getStore()
    if (store === null) return emptyResult()

    const raw = store.getItem(STORAGE_KEY)
    if (raw === null) return emptyResult()

    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      return quarantine(store, raw, false)
    }

    const payload = classifyPayload(parsed)
    if (payload.kind === 'unreadable') {
      return quarantine(store, raw, payload.newerVersion)
    }

    const { retained, validTotal, truncated } = retainValidEntries(payload.entries)
    // Both causes of read-side loss: valid entries beyond the cap, and raw entries never
    // scanned (RVW-196). Under-reporting either one defeats AC13.
    const discarded = validTotal - retained.length + truncated

    if (discarded > 0) {
      // RVW-190: once this read has dropped entries, ANY write would persist the truncated
      // array and erase the rest — including an advance, which `save()`'s length guard does
      // not catch because 500 is under the cap. Block the session and carry the truthful
      // reason, so the banner and the notice agree.
      writeBlocked = true
      blockedReason = 'cap'
      return { applications: retained, notice: 'over-cap', discarded, quarantined: false }
    }

    return { applications: retained, notice: null, quarantined: false }
  } catch {
    // A blocked store (the getter throws) is not an unreadable payload: there is nothing
    // to classify, and `save()` will report `unavailable` when a write is attempted.
    return emptyResult()
  }
}

/** A `QuotaExceededError`, whatever object carries the name. */
function isQuotaFailure(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false
  return (error as { name?: unknown }).name === 'QuotaExceededError'
}

/**
 * The one place the stored shape is produced (DES-010). `save()` writes it and `App` uses
 * it to recognise the value this tab last wrote (DES-013) — two homes for the envelope
 * would drift exactly like two homes for the version.
 */
export function serialize(list: readonly Application[]): string {
  return JSON.stringify({ v: CURRENT_VERSION, applications: list })
}

/**
 * The preserved bytes, for the notice's copy affordance (DES-011), or `null`.
 *
 * Read-only by design: there is no automatic restore — a wrong restore is worse than a
 * read (DES-011), and the human decides what the bytes mean.
 */
export function readQuarantine(): string | null {
  try {
    const store = getStore()
    if (store === null) return null
    return store.getItem(QUARANTINE_KEY)
  } catch {
    return null
  }
}

/**
 * Write the list, reporting failure instead of throwing it into a React event handler
 * (REQ-005 AC9). With DEC-005's append-only growth, an unreported failure is silent data
 * loss — which is why the cap is checked here as well as on read (RVW-140), and why the
 * caller must treat a non-`ok` result as "this change will not survive a reload".
 *
 * A guarded session (unquarantinable or newer payload) refuses before touching the store:
 * that refusal is the reason, not an accident (DES-012, DEC-015).
 */
export function save(list: readonly Application[]): SaveResult {
  if (writeBlocked) return { ok: false, reason: blockedReason }

  try {
    const store = getStore()
    if (store === null) return { ok: false, reason: 'unavailable' }

    // The write-side half of the cap (RVW-140). `load()` retains the FIRST ENTRY_LIMIT valid
    // entries and the app appends to the END, so persisting a longer array would guarantee that
    // the newest entry is the one discarded on reload — with `{ok:true}` reporting success.
    // Refusing here is the only outcome that is both safe and audible.
    if (list.length > ENTRY_LIMIT) return { ok: false, reason: 'cap' }

    store.setItem(STORAGE_KEY, serialize(list))
    return { ok: true }
  } catch (error) {
    return { ok: false, reason: isQuotaFailure(error) ? 'quota' : 'unavailable' }
  }
}

/**
 * The single home for the `?reset` escape hatch (REQ-005 AC10, AC12, RVW-118/RVW-133).
 *
 * Matches the parameter exactly, removes **only this app's keys** — `clear()` is forbidden
 * because the Pages origin is shared with every sibling project — and strips the parameter
 * with `history.replaceState` so a reload, bookmark or shared link cannot wipe again.
 * `App` calls this once before its first `load()`; no component reads the query string.
 *
 * Reset is split (sprint-3 security pass, HIGH — DES-011): `?reset` clears the primary key
 * and **keeps** the quarantine copy; only `?reset=all` clears both, because the backup is
 * the one thing an ordinary reset must not destroy. Any other `reset` value behaves as
 * `?reset`; the parameter's permissive value is RVW-156 and belongs to TASK-015.
 *
 * Without the hatch, DEC-005's no-delete rule plus a poisoned payload would leave the page
 * permanently unusable. Any refusal (blocked store, history API) is swallowed: reset must
 * not be able to break the first render.
 */
export function applyReset(): void {
  try {
    if (typeof window === 'undefined') return

    const url = new URL(window.location.href)
    if (!url.searchParams.has('reset')) return

    const store = getStore()
    if (store !== null) {
      store.removeItem(STORAGE_KEY)
      if (url.searchParams.get('reset') === 'all') store.removeItem(QUARANTINE_KEY)
    }

    url.searchParams.delete('reset')
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
  } catch {
    // A blocked store or a refused history call must not stop the app from loading.
  }
}
