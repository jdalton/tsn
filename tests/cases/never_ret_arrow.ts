// A freshly written arrow function that only throws, placed into an optional function field returning string (yaml Collection.ts's onAnchor), see codegen/neverret.rs
interface Opts { keep: boolean; onAnchor?: (source: unknown) => string; name: string }
function run(o: Opts, x: unknown): string {
  if (o.keep) return o.name
  try { return o.onAnchor ? o.onAnchor(x) : "none" } catch (e) { return 'caught: ' + (e as Error).message }
}
function make(keep: boolean): string {
  return run({ keep, onAnchor: () => { throw new Error('This should not happen') }, name: 'n' }, 5)
}
console.log(make(true)); console.log(make(false))
