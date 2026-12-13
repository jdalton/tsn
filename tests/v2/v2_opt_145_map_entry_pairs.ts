// `for (const [k, v] of m)` over a Map / Set without making the [k, v] pairs (lir_iter.rs kv_pairs, rt/tsn2_iter_lib.h
// tsn2_iter_step_kv): the same results for Maps, Sets, .entries(), entries added / deleted while iterating, defaults,
// fewer / more names, holes, break and throw, and for iterables that are not Maps (arrays of pairs, generators), which
// take the old path in the same loop.
function sum(m: Map<string, number>): number {
  let s = 0;
  for (const [k, v] of m) s += k.length * 100 + v;
  return s;
}
function pairsOf(it: Iterable<[string, number]>): string {
  const out: string[] = [];
  for (const [k, v] of it) out.push(k + "=" + v);
  return out.join(",");
}
function* gen(): Generator<[string, number]> {
  yield ["g1", 1];
  yield ["g2", 2];
}
function shapes(m: Map<string, number>): string {
  const out: string[] = [];
  for (const [k] of m) out.push(k);
  for (const [, v] of m) out.push(String(v));
  for (const [k, v, extra] of m as unknown as Iterable<[string, number, unknown]>) out.push(k + v + String(extra));
  for (const [k, v = 7] of new Map<string, number | undefined>([["d", undefined], ["e", 5]])) out.push(k + v);
  return out.join(" ");
}
function live(): string {
  const m = new Map<number, string>([[1, "a"], [2, "b"], [3, "c"]]);
  const seen: string[] = [];
  for (const [k, v] of m) {
    seen.push(k + v);
    if (k === 1) { m.delete(2); m.set(4, "d"); }
  }
  return seen.join(",");
}
function early(m: Map<string, number>): string {
  let r = "";
  for (const [k, v] of m) {
    if (v > 1) break;
    r += k;
  }
  try {
    for (const [k, v] of m) {
      if (v === 2) throw new Error("at " + k);
    }
  } catch (e) {
    r += "|" + (e as Error).message;
  }
  try {
    for (const [k, v = (() => { throw new Error("dflt " + k); })()] of new Map<string, number | undefined>([["u", undefined]])) r += k + v;
  } catch (e) {
    r += "|" + (e as Error).message;
  }
  return r;
}
function sets(): string {
  const s = new Set(["x", "y"]);
  const out: string[] = [];
  for (const [a, b] of s.entries()) out.push(a + b);
  for (const [c] of new Set(["pq", "rs"])) out.push(c);   // a Set's values are strings: their characters
  return out.join(",");
}
function nested(): number {
  const idx = new Map<string, Map<number, number[]>>();
  for (let i = 0; i < 50; i++) {
    const t = "t" + (i % 7);
    let f = idx.get(t);
    if (!f) idx.set(t, (f = new Map()));
    f.set(i % 3, [i, i * 2]);
  }
  let s = 0;
  for (const [t, f] of idx) for (const [fid, xs] of f.entries()) s += t.length + fid + xs[0] + xs[1];
  return s;
}
function keepPair(m: Map<string, number>): [string, number][] {
  const kept: [string, number][] = [];
  for (const p of m) kept.push(p);   // the pair itself: made as before
  return kept;
}
function rest(m: Map<string, number>): number {
  let n = 0;
  for (const [k, ...r] of m) n += k.length + r.length;
  return n;
}
async function asyncWalk(m: Map<string, number>): Promise<number> {
  let s = 0;
  for (const [k, v] of m) {
    await null;
    s += k.length + v;
  }
  return s;
}
class MyMap extends Map<string, number> {}
const m = new Map<string, number>([["a", 1], ["bb", 2], ["ccc", 3]]);
let total = 0;
for (let r = 0; r < 300; r++) total += sum(m);
console.log(total, sum(new MyMap([["q", 9]])));
console.log(pairsOf(m), pairsOf([["arr", 5], ["ay", 6]]), pairsOf(gen()), pairsOf(m.entries()));
console.log(shapes(m));
console.log(live(), early(m), sets(), nested());
console.log(JSON.stringify(keepPair(m)), rest(m));
asyncWalk(m).then((x) => console.log("async", x));
