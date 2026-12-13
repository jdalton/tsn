// Bug: when an object returned by a callback passes through methods written in TypeScript in lib/js (reduceRight, at) or find and is returned out, it stays in the already-returned region.
interface Row { rank: number; name: string; count: number; errors: number; avg: number; }
function makeRow(n: number): Row {
  return { rank: n, name: "row" + n, count: n * 2, errors: 0, avg: n * 10 };
}
function junk(n: number): number { const t = [n, n + 1, n + 2].map((x: number) => ({ a: x, b: x, c: x, d: x, e: x })); return t.length; }
// The TypeScript-written reduceRight in lib/js: the object returned by the callback must survive to the caller.
function fold(ns: number[]): Row {
  const r = ns.reduceRight((acc: Row, n: number): Row => makeRow(acc.rank + n), makeRow(0));
  junk(5);
  return r;
}
const f1 = fold([1, 2, 3]);
junk(7);
console.log(f1.rank, f1.name, f1.avg);
function fold2(ns: number[]): string {
  const r = ns.reduceRight((acc: Row, n: number): Row => ({ rank: acc.rank + n, name: acc.name + n, count: 1, errors: 2, avg: 3 }), makeRow(0));
  junk(9);
  return r.name + r.rank;
}
console.log(fold2([4, 5, 6]));
// Objects taken out by at / find.
function pick(ns: number[]): Row | undefined {
  const rs = ns.map((n: number) => makeRow(n));
  return rs.at(-1);
}
const p = pick([7, 8, 9]);
junk(1);
console.log(p !== undefined ? p.name + p.avg : "none");
function pick2(ns: number[]): Row | undefined {
  return ns.map((n: number) => makeRow(n)).find((r: Row) => r.rank === 8);
}
const p2 = pick2([7, 8, 9]);
junk(2);
console.log(p2 !== undefined ? p2.name + p2.avg : "none");
// A self-written higher-order function.
function mapRows(ns: number[], f: (n: number) => Row): Row[] {
  const out: Row[] = [];
  for (const n of ns) out.push(f(n));
  return out;
}
const mr = mapRows([1, 2, 3], (n: number) => makeRow(n));
junk(3);
console.log(mr.map((r: Row) => r.name).join(","));
function first(ns: number[], f: (n: number) => Row): Row { return f(ns[0]); }
const fr = first([5], (n: number) => makeRow(n));
junk(4);
console.log(fr.name, fr.avg);
