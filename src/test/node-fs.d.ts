/**
 * Minimal ambient declaration for the slice of `node:fs` the policy test uses (RVW-090).
 *
 * The project does not install `@types/node`: the only Node API reached from `src/` is
 * this read-only source scan, so the two functions it needs are declared here instead of
 * adding a type dependency for the whole Node surface.
 */
declare module 'node:fs' {
  export function readFileSync(path: string, encoding: 'utf8'): string
  export function existsSync(path: string): boolean
  export function readdirSync(
    path: string,
    options: { withFileTypes: true },
  ): Array<{ name: string; isDirectory(): boolean; isFile(): boolean }>
}
