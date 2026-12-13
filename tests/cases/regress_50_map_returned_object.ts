// Bug: when a function returning an object returns it through an "expression-bodied arrow function" (a map callback), the object stays in the already-returned region, so the result array contains only the last value.
interface Row { rank: number; name: string; count: number; errors: number; avg: number; }
interface Small { a: number; b: number; }
interface Nested { id: number; tags: string[]; inner: Row; }
function makeRow(n: number): Row {
  return { rank: n, name: "row" + n, count: n * 2, errors: 0, avg: n * 10 };
}
function makeSmall(n: number): Small { return { a: n, b: n * n }; }
function makeNested(n: number): Nested { return { id: n, tags: ["t" + n, "u" + n], inner: makeRow(n + 100) }; }
function show(rows: Row[]): string { return rows.map((r: Row) => r.rank + ":" + r.name + ":" + r.avg).join(" "); }

// 1. Top level: expression-bodied callback.
const rows = [1, 2, 3].map((n: number) => makeRow(n));
console.log(show(rows));
// 2. Statement-bodied callback.
const rows2 = [4, 5, 6].map((n: number) => { return makeRow(n); });
console.log(show(rows2));
// 3. Writing an object literal directly in the callback.
const rows3 = [7, 8].map((n: number): Row => ({ rank: n, name: "lit" + n, count: 0, errors: 1, avg: n }));
console.log(show(rows3));
// 4. map inside a function and return.
function build(ns: number[]): Row[] { return ns.map((n: number) => makeRow(n)); }
function buildVia(ns: number[]): Row[] { const out = ns.map((n: number) => makeRow(n * 10)); return out; }
console.log(show(build([1, 2, 3])), show(buildVia([1, 2])));
// 5. Use and discard inside a function.
function total(ns: number[]): number {
  const rs = ns.map((n: number) => makeRow(n));
  let t = 0;
  for (const r of rs) t += r.avg + r.count;
  return t;
}
console.log(total([1, 2, 3, 4]));
// 6. Passing through multiple levels.
function wrap(n: number): Row { return makeRow(n + 1); }
const wrapArrow = (n: number): Row => wrap(n);
function build2(ns: number[]): Row[] { return ns.map((n: number) => wrapArrow(n)); }
console.log(show(build2([10, 20, 30])));
// 7. Multiple calls in a loop, with other allocations in between.
function churn(): string {
  const all: Row[][] = [];
  for (let i = 0; i < 3; i++) {
    const junk = [i, i + 1, i + 2].map((x: number) => "j" + x);
    all.push([i, i + 1].map((n: number) => makeRow(n)));
    if (junk.length !== 3) return "bad";
  }
  return all.map((rs: Row[]) => show(rs)).join(" | ");
}
console.log(churn());
// 8. Small objects (by value) and those with arrays or nested objects.
const smalls = [1, 2, 3].map((n: number) => makeSmall(n));
console.log(smalls.map((s: Small) => s.a + "/" + s.b).join(" "));
const nested = [1, 2, 3].map((n: number) => makeNested(n));
console.log(nested.map((x: Nested) => x.id + x.tags.join("") + x.inner.name).join(" "));
function buildNested(ns: number[]): Nested[] { return ns.map((n: number) => makeNested(n)); }
console.log(buildNested([5, 6]).map((x: Nested) => x.id + x.tags.join("") + x.inner.name).join(" "));
// 9. filter / find / reduce used next.
const found = build([3, 4, 5]).find((r: Row) => r.rank === 4);
console.log(found !== undefined ? found.name : "none");
const big = build([1, 2, 3, 4]).filter((r: Row) => r.avg > 15);
console.log(show(big));
const merged = [1, 2, 3].reduce((acc: Row, n: number): Row => ({ rank: acc.rank + n, name: acc.name + n, count: acc.count, errors: 0, avg: acc.avg * n }), makeRow(1));
console.log(merged.rank, merged.name, merged.avg);
// 10. Returning objects in try/finally.
function guarded(n: number): Row {
  try { return makeRow(n); } finally { if (n < 0) console.log("neg"); }
}
const g2 = [1, 2].map((n: number) => guarded(n));
console.log(show(g2));
// 11. Processing twice must give the same result.
function stable(): boolean {
  const a = build([1, 2, 3]);
  const b = [1, 2, 3].map((n: number) => makeRow(n));
  return show(a) === show(b);
}
console.log("stable " + stable());
