// tsn-env: TSN2_GC_OLD_MIN=1M TSN2_GC_NURSERY=96K
// The major sweep finds free runs from the start bits and a bitmap of the blocks the major marking reached (REPORT-v2bun
// round 7): young blocks bumped since the last minor collection (no start bits) that survive or die in a major one, a dead
// block right after a live one, free blocks of one granule (the rests of holes), blocks of their own (> 32 KiB) dying at the
// top of the heap and in the middle, weak entries. A small old space and nursery: a major collection every few allocations.
class Node2 {
  k: number; s: string; next: Node2 | null; tag: number[];
  constructor(k: number, s: string, next: Node2 | null, tag: number[]) { this.k = k; this.s = s; this.next = next; this.tag = tag; }
}
const keep: Node2[] = [];
const bufs: Uint8Array[] = [];
const wm = new WeakMap<object, number>();
const wkeys: object[] = [];
let sum = 0;
function chain(n: number, seed: number): Node2 {
  let h: Node2 | null = null;
  for (let i = 0; i < n; i++) h = new Node2(seed + i, "s" + ((seed * 31 + i) % 997), h, i % 3 === 0 ? [i, seed] : []);
  return h as Node2;
}
for (let round = 0; round < 400; round++) {
  // sizes 2..40 words, mixed with garbage of other sizes between the survivors
  const c = chain(5 + (round % 23), round);
  if (round % 2 === 0) keep.push(c);
  for (let g = 0; g < 30; g++) { const t = new Array((g * 7 + round) % 37).fill(g); sum += t.length; }
  // a large block (its own) that dies soon, one that lives a while; the last one allocated is often dead at the top
  const big = new Uint8Array(40000 + (round % 5) * 9000);
  big[0] = round & 255; big[big.length - 1] = 3;
  sum += big[0] + big[big.length - 1];
  if (round % 7 === 0) bufs.push(new Uint8Array(70000 + round));
  if (bufs.length > 6) bufs.splice(round % bufs.length, 1);
  // weak entries whose keys die
  const k = { r: round };
  wm.set(k, round);
  if (round % 5 === 0) wkeys.push(k);
  // drop old survivors in the middle of the old space
  if (keep.length > 60) keep.splice((round * 13) % keep.length, 3);
}
let chk = 0;
for (const c of keep) for (let n: Node2 | null = c; n; n = n.next) chk = (chk * 31 + n.k + n.s.length + n.tag.length) % 1000000007;
for (const b of bufs) chk = (chk + b.length + b[0]) % 1000000007;
for (const k of wkeys) chk = (chk + (wm.get(k) ?? -1)) % 1000000007;
console.log(keep.length, bufs.length, wkeys.length, sum, chk);
