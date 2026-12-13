// bintrees (RBTree) and functional-red-black-tree (persistent): insert / remove / lower- and upper-bound / iterate over generated keys, with a reference check against a sorted array.
import bintrees from "bintrees";
import createRBTree from "functional-red-black-tree";
const { RBTree } = bintrees as any;
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const cmp = (a: number, b: number) => a - b;
const rb = new RBTree(cmp); let pt: any = createRBTree(cmp); const ref: number[] = [];
let h = 1, acc = 0, bad = 0;
for (let i = 0; i < 25000; i++) {
  const k = rnd(20000), r = rnd(10);
  if (r < 6) { const a = rb.insert(k); if (a) { pt = pt.insert(k, i); ref.push(k); ref.sort(cmp); } }
  else if (r < 9 && ref.length) { const d = ref[rnd(ref.length)]; rb.remove(d); pt = pt.find(d).remove(); ref.splice(ref.indexOf(d), 1); }
  else { const it = rb.lowerBound(k), it2 = pt.ge(k); const a = it.data(), b = it2.valid ? it2.key : null; if (a !== b) bad++; if (a != null) acc += a & 7; const u = rb.upperBound(k).data(); if (u != null) acc += u & 3; }
  if (i % 7000 == 0) { const arr: number[] = []; rb.each((x: number) => arr.push(x)); const pa: number[] = []; pt.forEach((x: number) => { pa.push(x); }); if (arr.join() !== ref.join() || pa.join() !== ref.join()) bad += 1000; h = hash(h, arr.slice(0, 20).join(",") + rb.size + pt.length + "," + (rb.min() ?? "") + (rb.max() ?? "")); }
}
console.log("acc", acc, "bad", bad, "hash", h, rb.size, pt.length);
