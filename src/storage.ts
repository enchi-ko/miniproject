import {
  STATUS_ORDER,
  validateDraft,
  type Application,
  type Status,
} from './domain/applications'

/**
 * Browser storage for the application list (sprint 2, TASK-005).
 *
 * Provider of the `storage` interface contract in docs/sprints/sprint-02/design.md
 * (DES-007, DEC-011); consumer is `App`. Three exported functions, one shared key:
 * `load()` (a validation boundary), `save()` (a write that reports failure instead of
 * throwing) and `applyReset()` (the one destructive path, deliberately narrow).
 *
 * Security invariants enforced here, and by TST-022/TST-038:
 *   - **No module-level `localStorage` reference.** The store is obtained inside the
 *     `try` of each operation, because browsers can throw from the property getter
 *     (SecurityError in blocked or partitioned contexts). A module-level read would kill
 *     the app at import time and render a blank page (RVW-117).
 *   - **Every parsed entry is rebuilt field by field.** Parsed data is never merged with
 *     `Object.assign` or spread into a default: that is the `__proto__` pollution shape,
 *     and JSON is the untrusted input (DEC-008, RVW-001/RVW-134).
 *   - **Validate, then drop, then cap.** The cap applies to the *retained valid* entries,
 *     never to the raw list: a payload whose first 500 entries are junk (one ~90 KB write
 *     from a sibling project on the shared Pages origin) must not shadow the user's real
 *     data and blank the list (RVW-110).
 */

/** Versioned, app-specific key. `localStorage` is per origin, not per path (RVW-002). */
export const STORAGE_KEY = 'jobtrack.v1.applications'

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
 * Why a write could not complete (REQ-005 AC9): three causes, three fixed messages.
 *
 * `cap` is the third (RVW-140). The read path retains the **first** `ENTRY_LIMIT` entries, so
 * a longer array would be written whole and then truncated on the next load — silently losing
 * the newest application. Refusing the write keeps storage and `load()` in agreement and turns
 * the loss into something the banner can say out loud.
 */
export type SaveFailureReason = 'quota' | 'unavailable' | 'cap'

/** A write either succeeded or carries the reason it did not. Never throws. */
export type SaveResult = { ok: true } | { ok: false; reason: SaveFailureReason }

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
 * through `validateDraft`, the same predicate the form uses (REQ-005 AC5, REQ-001 AC5),
 * so an entry can never hold a value the app would refuse to accept.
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
 * Validate first, drop the invalid and the duplicated, then keep the first ENTRY_LIMIT
 * valid entries. The scan itself is bounded by RAW_SCAN_LIMIT raw entries.
 */
function retainValidEntries(entries: readonly unknown[]): Application[] {
  const retained: Application[] = []
  const seenIds = new Set<string>()
  const scanLength = Math.min(entries.length, RAW_SCAN_LIMIT)

  for (let index = 0; index < scanLength; index += 1) {
    const application = normalizeEntry(entries[index])
    if (application === null || seenIds.has(application.id)) continue

    seenIds.add(application.id)
    retained.push(application)

    if (retained.length === ENTRY_LIMIT) break
  }

  return retained
}

/**
 * Read the stored list, or `[]` when nothing is stored, the JSON is unreadable, the value
 * is not an array, or the store cannot be obtained.
 *
 * A validation boundary, not a parse boundary: every entry is checked field by field and
 * an invalid one is dropped rather than defaulted. This never throws into render.
 */
export function load(): Application[] {
  try {
    const store = getStore()
    if (store === null) return []

    const raw = store.getItem(STORAGE_KEY)
    if (raw === null) return []

    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    return retainValidEntries(parsed)
  } catch {
    return []
  }
}

/** A `QuotaExceededError`, whatever object carries the name. */
function isQuotaFailure(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false
  return (error as { name?: unknown }).name === 'QuotaExceededError'
}

/**
 * Write the list, reporting failure instead of throwing it into a React event handler
 * (REQ-005 AC9). With DEC-005's append-only growth, an unreported failure is silent data
 * loss — which is why the cap is checked here as well as on read (RVW-140), and why the
 * caller must treat a non-`ok` result as "this change will not survive a reload".
 */
export function save(list: readonly Application[]): SaveResult {
  try {
    const store = getStore()
    if (store === null) return { ok: false, reason: 'unavailable' }

    // The write-side half of the cap (RVW-140). `load()` retains the FIRST ENTRY_LIMIT valid
    // entries and the app appends to the END, so persisting a longer array would guarantee that
    // the newest entry is the one discarded on reload — with `{ok:true}` reporting success.
    // Refusing here is the only outcome that is both safe and audible.
    if (list.length > ENTRY_LIMIT) return { ok: false, reason: 'cap' }

    store.setItem(STORAGE_KEY, JSON.stringify(list))
    return { ok: true }
  } catch (error) {
    return { ok: false, reason: isQuotaFailure(error) ? 'quota' : 'unavailable' }
  }
}

/**
 * The single home for the `?reset` escape hatch (REQ-005 AC10, RVW-118/RVW-133).
 *
 * Matches the parameter exactly, removes **only this app's key** — `clear()` is forbidden
 * because the Pages origin is shared with every sibling project — and strips the parameter
 * with `history.replaceState` so a reload, bookmark or shared link cannot wipe again.
 * `App` calls this once before its first `load()`; no component reads the query string.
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
    if (store !== null) store.removeItem(STORAGE_KEY)

    url.searchParams.delete('reset')
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
  } catch {
    // A blocked store or a refused history call must not stop the app from loading.
  }
}
