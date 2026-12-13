// ??= on a dictionary key (hono's parseQuery: `results[name] ??= value`)
const results: Record<string, string | string[]> = {};
const pairs: [string, string][] = [["a", "1"], ["b", "2"], ["a", "3"]];
for (const [name, value] of pairs) {
  results[name] ??= value;
}
console.log(JSON.stringify(results));
const d: Record<string, unknown> = { x: undefined, y: null, z: 0 };
for (const k of ["x", "y", "z", "w"]) d[k] ??= k + "!";
console.log(JSON.stringify(d));
const n: Record<string, number> = {};
const r = (n["q"] ??= 5) + (n["q"] ??= 7);
console.log(r, n.q);
