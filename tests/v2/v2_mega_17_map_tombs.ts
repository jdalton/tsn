// Map / Set index slots that become empty on delete when no probe went past them (rt/tsn2_coll.h TSN2_CPASS): churn of
// small integer keys (lru-cache), keys whose hashes collide (equal low bits: multiples of the index size), strings, -0 / NaN /
// doubles / negative integers, iteration order and iterators that live across deletes, clear, and WeakMap entries whose
// keys die.
let seed = 7;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed; };
function churn(m: Map<number, number>, range: number, max: number, n: number) {
  let hit = 0, miss = 0, sum = 0;
  const order: number[] = [];
  for (let i = 0; i < n; i++) {
    const r = rnd(), k = r % range;
    const v = m.get(k);
    if (v === undefined) {
      miss++;
      m.set(k, i);
      order.push(k);
      if (m.size > max) { const old = m.keys().next().value as number; m.delete(old); }
    } else { hit++; sum = (sum + v) % 1000003; if (r & 1) { m.delete(k); m.set(k, v + 1); } }
  }
  let check = 0;
  for (const [k, v] of m) check = (check * 31 + k * 7 + v) % 1000000007;
  return [hit, miss, sum, m.size, check].join(" ");
}
console.log(churn(new Map(), 3000, 1000, 200000));
console.log(churn(new Map(), 64, 40, 50000));
// collisions: keys equal modulo the index sizes
const c = new Map<number, string>();
for (let round = 0; round < 6; round++) {
  for (let i = 0; i < 300; i++) c.set(i * 4096 + round, "v" + i);
  for (let i = 0; i < 300; i += 2) c.delete(i * 4096 + round);
  let found = 0, absent = 0;
  for (let i = 0; i < 300; i++) { if (c.has(i * 4096 + round)) found++; if (!c.has(i * 4096 + round + 100000)) absent++; }
  console.log(round, c.size, found, absent);
}
// strings, odd numbers and set
const s = new Set<any>();
const vals: any[] = [0, -0, NaN, 1.5, -1, -2147483648, 2147483647, 4294967296, "0", "a", "b", "", true, null, undefined];
for (let r = 0; r < 50; r++) {
  for (const v of vals) s.add(v);
  for (let i = 0; i < 40; i++) s.add("k" + ((r * 7 + i) % 90));
  for (let i = 0; i < 40; i += 3) s.delete("k" + ((r * 5 + i) % 90));
  if (r % 7 === 0) { s.delete(-0); s.delete(NaN); s.delete("b"); }
}
console.log(s.size, s.has(0), s.has(-0), s.has(NaN), s.has("b"), [...s].slice(0, 12).map(String).join(","));
// an iterator across deletes and adds
const it = new Map<number, number>();
for (let i = 0; i < 50; i++) it.set(i, i);
const walk: number[] = [];
for (const [k] of it) { if (k % 3 === 0) it.delete(k + 1); if (k < 20) it.set(100 + k, k); walk.push(k); }
console.log(walk.length, walk.slice(-8).join(","), it.size);
it.clear();
for (let i = 0; i < 10; i++) it.set(i * 1024, i);
for (let i = 0; i < 10; i += 2) it.delete(i * 1024);
console.log([...it.keys()].join(","), it.get(1024), it.get(0));
// WeakMap keys that die
const wm = new WeakMap<object, number>();
let keep: object[] = [];
for (let r = 0; r < 20; r++) {
  for (let i = 0; i < 500; i++) { const o = {}; wm.set(o, i); if (i % 10 === 0) keep.push(o); }
  if (r % 5 === 4) keep = keep.slice(keep.length / 2);
}
let wsum = 0; for (const o of keep) wsum += wm.get(o) ?? -1;
console.log(keep.length, wsum, wm.has({}));
