export {};
// Round 3 (w166): object literals of a known shape are allocated from their hidden class with the slots stored inline
// (IPred::NewLit, tsn2_alloc_obj). Same objects as the runtime's literal path: key order, index-like keys, methods, nested
// literals (allocations inside the values), more keys than the largest inline capacity (generic), and the shapes other code
// sees (guards / inline caches, Object.keys, JSON, spreading, freezing)
type R = { kind: number; start: number; end: number; value: number };
function mk(i: number): R {
  return { kind: i % 3, start: i, end: i + 1, value: i * 2 };
}
let t = 0;
for (let i = 0; i < 1000; i++) {
  const r = mk(i);
  t += r.kind + r.start + r.end + r.value;
}
console.log("sum", t);
// a method among data keys
const meth = { a: 1, m() { return this.a + 1; }, b: 2 };
console.log("meth", meth.m(), Object.keys(meth).join(","));
const idx = { 1: "one", x: "x", 0: "zero" } as Record<string, string>;
console.log("idx", Object.keys(idx).join(","), idx[0], idx["1"]);
function nest(i: number) {
  return { p: { q: { r: i } }, arr: [i, i + 1], s: "s" + i, f: () => i };
}
let ns = 0;
const keep: ReturnType<typeof nest>[] = [];
for (let i = 0; i < 2000; i++) {
  const n = nest(i);
  ns += n.p.q.r + n.arr[1] + n.f();
  if (i % 100 === 0) keep.push(n);
}
console.log("nest", ns, keep.length, keep[5].s, keep[19].p.q.r);
const big = { k0: 0, k1: 1, k2: 2, k3: 3, k4: 4, k5: 5, k6: 6, k7: 7, k8: 8, k9: 9, k10: 10, k11: 11, k12: 12, k13: 13, k14: 14, k15: 15, k16: 16, k17: 17, k18: 18, k19: 19, k20: 20, k21: 21, k22: 22, k23: 23, k24: 24, k25: 25, k26: 26, k27: 27, k28: 28, k29: 29, k30: 30, k31: 31, k32: 32, k33: 33 };
console.log("big", Object.keys(big).length, big.k0 + big.k31 + big.k33);
// the same shape from two sites, read through one function (guards / caches see one class)
function sumXY(o: { x: number; y: number }) {
  return o.x + o.y;
}
const a1 = { x: 1, y: 2 };
const a2 = { x: 10, y: 20 };
console.log("shape", sumXY(a1) + sumXY(a2), sumXY({ x: 100, y: 200 }));
// objects that change after allocation: added / deleted keys, frozen
const o = { u: 1, v: 2 } as { u: number; v?: number; w?: number };
o.w = 3;
delete o.v;
console.log("mut", JSON.stringify(o), JSON.stringify({ ...o, z: 9 }));
const fr = Object.freeze({ m: 1 });
try {
  (fr as { m: number }).m = 2;
} catch (e) {
  console.log("frozen", (e as Error).name);
}
console.log("frozen", fr.m, Object.isFrozen(fr), Object.isFrozen({ m: 1 }));
