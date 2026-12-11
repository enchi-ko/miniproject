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

/**
 * The quarantine key (sprint 3, DES-011 / DEC-015). Written as a literal for the same
 * reason as `STORAGE_KEY`: the test pins the contract's key value instead of echoing the
 * implementation's constant.
 */
export const QUARANTINE_KEY = 'jobtrack.v1.applications.unreadable'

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

/** The raw quarantined value, or `null` when nothing has been quarantined. */
export function storedQuarantine(): string | null {
  return window.localStorage.getItem(QUARANTINE_KEY)
}

/** Write the sprint-3 envelope to the app key (DES-010): `{ v, applications }`. */
export function seedEnvelope(applications: unknown[], version = 2): void {
  seed({ v: version, applications })
}

/**
 * Replace the store with one whose `setItem` throws `error` (the quota / generic-failure
 * stub from the Test Data section), delegating reads to the real store. Returns the
 * restore function.
 *
 * The whole `window.localStorage` value is swapped rather than the method on the object:
 * jsdom's `Storage` is a proxy that resolves named members through its own map, so an own
 * `setItem` property defined on it is not observed by later calls. Swapping the property
 * is both effective and closer to the scenario (a store that refuses writes).
 */
export function failSetItem(error: unknown): () => void {
  const real = window.localStorage
  const original = Object.getOwnPropertyDescriptor(window, 'localStorage')

  const stub = {
    get length() {
      return real.length
    },
    key: (index: number) => real.key(index),
    getItem: (key: string) => real.getItem(key),
    setItem: () => {
      throw error
    },
    removeItem: (key: string) => real.removeItem(key),
    clear: () => {
      // Never provided: REQ-005 AC10 forbids clearing the shared origin.
      throw new Error('clear() is not part of the storage contract')
    },
  }

  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: stub,
  })

  return () => {
    if (original) {
      Object.defineProperty(window, 'localStorage', original)
    } else {
      delete (window as unknown as { localStorage?: unknown }).localStorage
    }
  }
}

/**
 * Replace the store with one whose `setItem` throws **only for `blockedKey`** (DES-011's
 * failed-quarantine case, TST-044). Reads and every other write delegate to the real store,
 * so the test can prove that the primary payload is untouched while the quarantine copy
 * fails. Same property-swap mechanism as `failSetItem`, and for the same reason.
 */
export function failSetItemFor(blockedKey: string, error: unknown): () => void {
  const real = window.localStorage
  const original = Object.getOwnPropertyDescriptor(window, 'localStorage')

  const stub = {
    get length() {
      return real.length
    },
    key: (index: number) => real.key(index),
    getItem: (key: string) => real.getItem(key),
    setItem: (key: string, value: string) => {
      if (key === blockedKey) throw error
      real.setItem(key, value)
    },
    removeItem: (key: string) => real.removeItem(key),
    clear: () => {
      throw new Error('clear() is not part of the storage contract')
    },
  }

  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: stub,
  })

  return () => {
    if (original) {
      Object.defineProperty(window, 'localStorage', original)
    } else {
      delete (window as unknown as { localStorage?: unknown }).localStorage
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
