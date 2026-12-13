// tsn-build-env: TSN_TS_BUILTINS=0
// Same as fuzz2_sort_undefined_last.ts, through the compiler's own C emitters (the TypeScript built-ins in lib/js/array.ts are off).
// Fuzz2 root cause 4 (3 repros): sort with a comparator passed undefined to the comparator, so its result decided where undefined
// went. ECMAScript SortCompare: undefined is never passed to the comparator and always sorts after every value; holes sort after the
// undefineds and stay holes. Also the default order (no comparator), strings, and arrays with holes left by `length = n`.
const a: (number | undefined)[] = [3, undefined, 1];
console.log(JSON.stringify(a.slice().sort((x, y) => (x ?? 0) - (y ?? 0))));
let calls = 0;
const b: (number | undefined)[] = [undefined, 5, undefined, -1, 4, undefined];
b.sort((x, y) => { calls++; if (x === undefined || y === undefined) throw new Error("undefined passed"); return x - y; });
console.log(JSON.stringify(b), b.length, calls > 0);
console.log(JSON.stringify([undefined, 10, 9, 1, undefined].sort()));
const s: (string | undefined)[] = ["zebra", undefined, "apple", "mango"];
console.log(JSON.stringify(s.sort()), JSON.stringify(s.sort((x, y) => (y ?? "").localeCompare(x ?? ""))));
// numbers spread from holey arrays (the repros): holes become undefined elements
const h: number[] = [];
h.length = 1;
console.log(JSON.stringify([...h, 0, ...h].filter((x) => !Number.isNaN(x)).sort((x, y) => y)));
const r: number[] = [-0];
r.length = 2;
console.log(JSON.stringify([...r, 0, ...r].filter((x) => !Number.isNaN(x)).sort((x, y) => y)));
// sorting a holey array in place: values, then undefineds, then holes (still holes)
const g: (number | undefined)[] = [5, undefined, 2];
g.length = 6;
g[4] = 1;
g.sort((x, y) => (x as number) - (y as number));
console.log(JSON.stringify(g), g.length, Object.keys(g).join(","));
const k: number[] = [3, 1, 2];
k.length = 5;
k.sort();
console.log(JSON.stringify(k), Object.keys(k).join(","));
k[3] = 0;
k.sort((x, y) => x - y);
console.log(JSON.stringify(k), Object.keys(k).join(","));
const all: (number | undefined)[] = [undefined, undefined];
console.log(JSON.stringify(all.sort((x, y) => 1)), JSON.stringify([7].sort((x, y) => y)));
