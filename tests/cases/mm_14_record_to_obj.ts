// Dictionary (Record<string, unknown>) -> fixed-field object: main.ts's case table is like this (each field looked up by key, missing ones are undefined)
type Opts = { dot?: boolean; nocase?: boolean; partial?: boolean }
function describe(opts: Opts = {}): string {
  return String(opts.dot) + '/' + String(opts.nocase) + '/' + String(opts.partial)
}
const cases: [string, string, Record<string, unknown>][] = [
  ['a', 'b', {}],
  ['a', 'b', { dot: true }],
  ['a', 'b', { nocase: true, partial: false }],
]
for (const [p, pat, opts] of cases) {
  console.log(JSON.stringify(opts), p, pat, describe(opts))
}
