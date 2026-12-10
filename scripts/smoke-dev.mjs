/**
 * `npm run smoke:dev` — the dev-server clause of REQ-003 AC1 (RVW-095).
 *
 * Starts the real `vite` dev server on a fixed port, requests the page it serves, asserts
 * HTTP 200 and that the served HTML carries the React mount point, then exits 0 or 1.
 * The child is killed in every exit path — a leaked dev server would hold the port and
 * make the second run fail for the wrong reason.
 *
 * Run once on the project's Node 20+/npm 9+ baseline and record the output as evidence.
 * Usage: node scripts/smoke-dev.mjs   (or npm run smoke:dev)
 */
import { spawn } from 'node:child_process'

const PORT = 5199
const BASE_PATH = '/miniproject/'
const URL = `http://127.0.0.1:${PORT}${BASE_PATH}`
const READY_TIMEOUT_MS = 30_000
const REQUEST_TIMEOUT_MS = 5_000

// Spawn the installed Vite entry point directly through the running Node binary — going
// through `npx` would leave the real server as an orphaned grandchild when we kill the
// wrapper. `detached` makes the child its own process-group leader so the whole group can
// be signalled, and the server cannot outlive this script.
const vite = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'],
  { cwd: process.cwd(), detached: true, stdio: ['ignore', 'pipe', 'pipe'] },
)

let settled = false

function stop() {
  if (settled) return
  settled = true
  try {
    // Negative pid signals the whole group (the server plus anything it started).
    process.kill(-vite.pid, 'SIGTERM')
  } catch {
    if (!vite.killed) vite.kill('SIGTERM')
  }
}

function fail(reason, detail = '') {
  console.error(`FAIL smoke:dev — ${reason}`)
  if (detail) console.error(detail)
  stop()
  process.exitCode = 1
  // Give the child a moment to die before the process exits.
  setTimeout(() => process.exit(1), 100)
}

function pass(detail) {
  console.log(`PASS smoke:dev — ${detail}`)
  stop()
  process.exitCode = 0
  setTimeout(() => process.exit(0), 100)
}

// Vite prints its banner on stdout; keep the tail so a startup failure can be reported.
let banner = ''
vite.stdout.on('data', (chunk) => {
  banner += chunk.toString()
})
vite.stderr.on('data', (chunk) => {
  banner += chunk.toString()
})

vite.on('error', (error) => {
  fail(`could not start vite: ${error.message}`)
})

vite.on('exit', (code, signal) => {
  if (!settled) fail(`vite exited early (code ${code}, signal ${signal})`, banner.slice(-2000))
})

const startedAt = Date.now()
async function waitForServer() {
  while (Date.now() - startedAt < READY_TIMEOUT_MS) {
    try {
      const response = await fetch(URL, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
      const body = await response.text()
      if (response.status !== 200) {
        fail(`served ${URL} with HTTP ${response.status}`, body.slice(0, 500))
        return
      }
      if (!body.includes('id="root"')) {
        fail(`HTTP 200 from ${URL} but the response has no id="root" mount point`, body.slice(0, 500))
        return
      }
      pass(`HTTP 200 from ${URL}, response contains id="root" (${body.length} bytes)`)
      return
    } catch {
      // Not listening yet — the dev server takes a moment to boot.
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
  }
  fail(`vite did not answer ${URL} within ${READY_TIMEOUT_MS} ms`, banner.slice(-2000))
}

waitForServer()
