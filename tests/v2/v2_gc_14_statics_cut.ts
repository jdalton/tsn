// tsn-env: TSN2_GC_OLD_MIN=1M TSN2_GC_NURSERY=64K
// The statics scan leaves out the sections that hold no heap reference (inline caches, and in a split build the packed
// position tables, function symbols and source entries). Module variables holding young and old objects stay alive through
// collections while errors are symbolized (stack: the position tables and symbols) and functions' sources are read
// (toString: the source entries) between allocations.
let a: { k: number; s: string }[] = [];
let m = new Map<string, number[]>();
let last: object | null = null;
function work(i: number): number { if (i % 997 === 0) throw new Error("e" + i); return i * 2; }
let errs = 0, srcLen = 0, sum = 0;
for (let i = 0; i < 30000; i++) {
  a.push({ k: i, s: "v" + i });
  if (a.length > 500) a = a.slice(250);
  m.set("k" + (i % 300), [i, i + 1]);
  last = { i, tag: "t" + (i % 13) };
  try { sum += work(i); } catch (e) { errs++; srcLen += ((e as Error).stack ?? "").length > 0 ? 1 : 0; }
  if (i % 5000 === 0) srcLen += work.toString().length > 10 ? 1 : 0;
}
let ks = 0;
for (const x of a) ks += x.s.length;
let ms = 0;
for (const [, v] of m) ms += v[1] - v[0];
console.log(a.length, ks, ms, (last as { i: number }).i, errs, srcLen > 0, sum);
