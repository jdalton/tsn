// The other side of libs_02: when the spread-out object is actually output as JSON (via a dynamic value), the extra keys are visible in Node -
// When the source has exactly the declared keys it outputs as usual; when there are extra keys it reports explicitly (it must not silently output fewer). Here only the former path runs (the latter is a runtime stop, verified by hand: replacing exact with {"gfm":false,"x":1} stops at tsn_lost_check).
interface Options { gfm?: boolean; breaks?: boolean }
function show(v: unknown): string { return JSON.stringify(v); }
function merge(a: Options, b: Options): Options { return { ...a, ...b }; }
const base: Options = { gfm: true, breaks: false };
const exact = JSON.parse('{"gfm":false}') as Options;
console.log(show(merge(base, exact)));
console.log(show(merge(base, { breaks: true })));
