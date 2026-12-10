import { describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'

import { App } from '../App'
import { countByStatus, STATUS_ORDER, type Application } from '../domain/applications'

/**
 * TST-014 — The list and its counts stay fast as applications accumulate.
 * Validates: REQ-101
 *
 * Given 500 applications spread across the four statuses
 * When the render path runs in-memory (page load is measured from sprint 2, TASK-005)
 * Then the median of 5 runs is under 200 ms
 *
 * **Instrument note (why this file does not assert 200 ms).** jsdom has no layout or paint
 * and is roughly 5–10× slower than a browser at DOM construction, so a jsdom wall-clock
 * number cannot decide a browser frame budget. Measured here: 500 rows render in ~341 ms
 * median, while `countByStatus` over 500 entries is negligible. Asserting 200 ms in jsdom
 * would either fail the build for a browser-correct implementation, or force the target to
 * be quietly raised — neither is honest.
 *
 * So this file asserts only what jsdom can honestly establish:
 *   1. the derived counts are cheap in absolute terms (< 50 ms for 500 entries);
 *   2. rendering scales roughly linearly with row count (not quadratically), so 500 rows
 *      stay proportional to 125 rows;
 *   3. rendering 500 rows completes without throwing.
 *
 * REQ-101 itself (200 ms in a real browser) is **not yet verified** by this test. The
 * Chrome measurement is owed at the day-5 review (strategy TST-014, REQ-101 note).
 */

/** Deterministic fixture: statuses cycled through STATUS_ORDER so a failure is reproducible. */
function fixture(size: number): Application[] {
  return Array.from({ length: size }, (_, index) => ({
    id: `perf-${index}`,
    company: `Company ${index}`,
    role: `Role ${index}`,
    status: STATUS_ORDER[index % STATUS_ORDER.length],
  }))
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle]
}

/** Median wall-clock of rendering `size` rows, with one discarded warm-up run. */
function measureRender(size: number, runs = 3): number {
  const applications = fixture(size)
  render(<App initialApplications={applications} />).unmount() // warm-up
  cleanup()

  const samples: number[] = []
  for (let run = 0; run < runs; run += 1) {
    const startedAt = performance.now()
    const rendered = render(<App initialApplications={applications} />)
    samples.push(performance.now() - startedAt)
    rendered.unmount()
    cleanup()
  }
  return median(samples)
}

describe('TST-014 the list and its counts stay fast as applications accumulate', () => {
  it('TST-014 derives counts for 500 entries in well under 50 ms', () => {
    const applications = fixture(500)
    countByStatus(applications) // warm-up

    const samples: number[] = []
    for (let run = 0; run < 5; run += 1) {
      const startedAt = performance.now()
      countByStatus(applications)
      samples.push(performance.now() - startedAt)
    }

    const counts = countByStatus(applications)
    const measured = median(samples)
    console.log(
      `TST-014 countByStatus over 500 entries: median ${measured.toFixed(2)} ms (total ${counts.total})`,
    )

    expect(counts.total).toBe(500)
    expect(measured).toBeLessThan(50)
  })

  // 20 s (was the 5 s default): jsdom is 5–10× slower than a browser, and from sprint 2
  // 375 of these 500 rows render an advance control (TASK-004). Only the harness timeout
  // changed — the assertion below (ratio < 8, i.e. roughly linear) is unchanged.
  it(
    'TST-014 renders 500 rows without throwing and scales roughly linearly, not quadratically',
    () => {
      const small = measureRender(125)
      const large = measureRender(500)
      const ratio = large / small
      console.log(
        `TST-014 render: 125 rows ${small.toFixed(1)} ms, 500 rows ${large.toFixed(1)} ms ` +
          `(4× the rows → ${ratio.toFixed(2)}× the time; linear ≈ 4, quadratic ≈ 16)`,
      )

      expect(large).toBeGreaterThan(0)
      // Generous ceiling: catches a pathological blow-up while tolerating jsdom noise.
      expect(ratio).toBeLessThan(8)
    },
    20_000,
  )
})
