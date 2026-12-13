// tsn-env: TSN2_GC_OLD_MIN=1M TSN2_GC_NURSERY=64K
// Objects with a hidden word (generators, async generators, timers, iterators over yield*) have one inline slot: own
// properties added to them go to the slot, then to the overflow array; their hidden word must stay where it is through
// collections.
function* g(n: number) { for (let i = 0; i < n; i++) yield i; }
async function* ag(n: number) { for (let i = 0; i < n; i++) yield i; }
function* del(a: number[]) { yield* a; }
type Bag = { [k: string]: unknown };
const keep: Bag[] = [];
let s = 0;
for (let r = 0; r < 3000; r++) {
  const it = g(4) as unknown as Bag & Generator<number>;
  it.a = r;
  if (r % 2) { it.b = "b" + r; it.c = [r]; }
  if (r % 5 === 0) { it.d = { r }; it.e = r * 2; it.f = "f"; }
  s += (it as Generator<number>).next().value as number;
  if (r % 7 === 0) keep.push(it);
  const d = del([r, r + 1, r + 2]) as unknown as Bag & Generator<number>;
  d.x = r; d.y = "y";
  for (const v of d as Generator<number>) s += v;
  const junk: number[][] = [];
  for (let k = 0; k < 30; k++) junk.push([k, r]);
}
let ks = 0;
for (const it of keep) {
  ks += it.a as number;
  if (it.b) ks += (it.b as string).length;
  if (it.d) ks += (it.d as { r: number }).r + (it.e as number);
  for (const v of it as unknown as Generator<number>) ks += v;
}
console.log(s, keep.length, ks, Object.keys(keep[1]).join(","), Object.keys(keep[3]).join(","));
(async () => {
  let t = 0;
  for (let r = 0; r < 300; r++) {
    const a = ag(3) as unknown as Bag & AsyncGenerator<number>;
    a.p = r; a.q = "q"; a.z = [r];
    for await (const v of a as AsyncGenerator<number>) t += v;
    t += (a.p as number) + (a.z as number[])[0];
  }
  const tm = setTimeout(() => {}, 1) as unknown as Bag;
  tm.k1 = 1; tm.k2 = "two"; tm.k3 = [3];
  const junk: string[] = [];
  for (let k = 0; k < 20000; k++) junk.push("j" + k);
  console.log(t, tm.k1, tm.k2, (tm.k3 as number[])[0], junk.length);
})();
