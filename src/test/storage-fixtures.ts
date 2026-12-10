/**
 * Storage fixtures shared by the sprint-2 persistence tests (test-strategy.md — Test Data).
 *
 * The key is written as a literal, not imported from `src/storage.ts`: the tests must pin
 * the contract's key value, not echo whatever the implementation happens to export.
 *
 * Not a spec file, so Vitest does not collect it; `src/test/**` is also excluded from the
 * coverage thresholds (vite.config.ts).
 */

/** The versioned, app-specific key from the storage contract (DES-005 / DES-007, DEC-011). */
export const STORAGE_KEY = 'jobtrack.v1.applications'

/** A sibling project's key on the same Pages origin: the narrow-reset test must spare it. */
export const SIBLING_KEY = 'otherproject.data'

/** Write a JSON payload to the app's key — the normal seeding path. */
export function seed(payload: unknown): void {
  seedRaw(JSON.stringify(payload))
}

/** Write a raw string to the app's key — for payloads that are not valid JSON. */
export function seedRaw(raw: string): void {
  window.localStorage.setItem(STORAGE_KEY, raw)
}

/** The raw stored value, or `null` when nothing is stored. */
export function storedRaw(): string | null {
  return window.localStorage.getItem(STORAGE_KEY)
}

/**
 * Replace `setItem` with a function that throws `error` (the quota / generic-failure stub
 * from the Test Data section). Returns the restore function.
 */
export function failSetItem(error: unknown): () => void {
  const store = window.localStorage
  const original = Object.getOwnPropertyDescriptor(store, 'setItem')

  Object.defineProperty(store, 'setItem', {
    configurable: true,
    value: () => {
      throw error
    },
  })

  return () => {
    if (original) {
      Object.defineProperty(store, 'setItem', original)
    } else {
      delete (store as { setItem?: unknown }).setItem
    }
  }
}

/**
 * Make obtaining `window.localStorage` itself throw (blocked / partitioned context,
 * RVW-117). Returns the restore function. The property is configurable in jsdom, so
 * deleting the own getter restores the prototype's.
 */
export function blockStorage(error: unknown): () => void {
  const original = Object.getOwnPropertyDescriptor(window, 'localStorage')

  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    get() {
      throw error
    },
  })

  return () => {
    if (original) {
      Object.defineProperty(window, 'localStorage', original)
    } else {
      delete (window as unknown as { localStorage?: unknown }).localStorage
    }
  }
}
