// structurae: BinaryHeap (min and max) as a priority queue, SortedArray set algebra, BitField packing, RankedBitArray
// rank / select and a Grid over a typed array. (The View / ObjectView part builds code with new Function: not used.)
import { BinaryHeap, SortedArray, BitFieldMixin, RankedBitArray, GridMixin } from "structurae";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
class MaxHeap extends BinaryHeap<number> { static compare(a: number, b: number) { return a > b; } }
let h = 17;
for (let r = 0; r < 20; r++) {
  const heap = new BinaryHeap<number>(), mx = new MaxHeap();
  for (let i = 0; i < 5000; i++) { const v = rnd(100000); heap.push(v); mx.push(v); if (rnd(4) == 0) h = (h * 31 + heap.shift()! + mx.shift()!) | 0; if (rnd(9) == 0) heap.replace(rnd(100000)); }
  h = (h * 7 + (heap.isHeap() ? 1 : 0) + heap.length + mx[0]) | 0;
  const a = SortedArray.from(Array.from({ length: 3000 }, () => rnd(5000))) as any, b = SortedArray.from(Array.from({ length: 3000 }, () => rnd(5000))) as any;
  a.push(rnd(5000), rnd(5000)); a.uniquify();
  const inter = SortedArray.getIntersection(a, b), uni = SortedArray.getUnion(a, b, true), diff = SortedArray.getDifference(a, b, true);
  h = (h * 13 + inter.length * 3 + uni.length * 5 + diff.length + a.rank(2500) + (a.includes(77) ? 1 : 0) + a.range(1000, 2000).length) | 0;
  if (r % 5 == 0) console.log(r, heap.length, heap[0], mx[0], a.length, inter.length, uni.length, diff.length, SortedArray.getIntersectionScore(a, b));
}
const Person = BitFieldMixin({ id: 10, age: 7, score: 8, flag: 1 });
let bf = 0;
for (let i = 0; i < 40000; i++) {
  const p = new Person({ id: rnd(1024), age: rnd(128), score: rnd(256), flag: rnd(2) });
  bf = (bf * 31 + p.valueOf() + p.get("age") + (p.has("flag") ? 1 : 0) + (p.match({ flag: 1 }) ? 2 : 0)) | 0;
  if (i % 8000 == 0) console.log(JSON.stringify(p.toObject()), p.toString(), Person.isValid({ id: 2000 }));
}
const bits = RankedBitArray.create(1 << 16);
for (let i = 0; i < 20000; i++) bits.setBit(rnd(1 << 16), rnd(3) == 0 ? 0 : 1);
let rk = 0; for (let i = 0; i < 20000; i++) rk = (rk * 3 + bits.rank(rnd(1 << 16)) + bits.select(1 + rnd(1000))) | 0;
const Grid = GridMixin(Int32Array); const g = Grid.create(200, 64);
for (let i = 0; i < 100000; i++) g.setValue(rnd(200), rnd(64), rnd(1000));
let gs = 0; for (let r = 0; r < 200; r++) for (let c = 0; c < 64; c++) gs = (gs * 3 + g.getValue(r, c)) | 0;
console.log("heap", h, "bitfield", bf, "ranked", rk, "grid", gs, g.rows, g.columns);
