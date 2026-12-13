// expect-error: error[TSN2041]: not supported yet: using globalThis (g) as a value (only reading globals on it, such as g.Buffer, is supported)
// A const selected by environment detection as globalThis is not generated; you can only read globals on it (g.Buffer); passing the whole thing out as a value must be explicitly rejected
const g: typeof globalThis = (typeof globalThis === 'object' && globalThis) || (undefined as unknown as typeof globalThis);
function keys(o: object): number { return Object.keys(o).length; }
console.log(keys(g) > 0);
