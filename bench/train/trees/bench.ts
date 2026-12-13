// sorted-btree + heap-js: an ordered map under generated inserts / deletes / range scans (nextHigher / nextLower, min / max,
// forRange, editRange, clone) and binary heaps (min, max, custom comparators, top-N, heapify, replace, k-way merge).
import BTreePkg from "sorted-btree";
import HeapPkg from "heap-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Heap: any = (HeapPkg as any).Heap ?? HeapPkg;
const BTree: any = (BTreePkg as any).default ?? BTreePkg;
const t = new BTree(undefined, (a: number, b: number) => a - b, 32);
let h = 119, acc = 0;
for (let i = 0; i < 250000; i++) {
  const k = rnd(60000);
  switch (rnd(8)) {
    case 0: case 1: case 2: t.set(k, i); break;
    case 3: if (t.delete(k)) acc++; break;
    case 4: { const v = t.get(k); if (v !== undefined) acc += v & 7; break; }
    case 5: { const p = t.nextHigherPair(k), q = t.nextLowerKey(k); if (p) acc += p[0] & 3; if (q !== undefined) acc += q & 1; break; }
    case 6: if (i % 40 == 0) { let n = 0; t.forRange(k, k + 300, false, (_k: number, v: number) => { n += v & 1; }); acc += n; } break;
    default: if (t.has(k)) acc++;
  }
  if (i % 50000 == 49999) { const snap = t.clone(); const removed = t.deleteRange(k, k + 2000, true); t.editRange(0, 500, true, (kk: number, v: number) => (kk % 7 == 0 ? { delete: true } : kk % 5 == 0 ? { value: -v } : undefined)); let onlySnap = 0; snap.forEachPair((kk: number) => { if (!t.has(kk)) onlySnap++; });
    h = hash(h, t.size + ":" + removed + ":" + onlySnap + ":" + t.minKey() + ":" + t.maxKey() + ":" + t.height + ":" + t.keysArray().slice(0, 12).join(",") + ":" + [...t.entries(k)].slice(0, 3).join(";") + ":" + [...t.entriesReversed()].slice(0, 2).join(";")); }
}
const mn = new Heap(Heap.minComparator), mx = new Heap(Heap.maxComparator), jobs = new Heap((a: any, b: any) => a.p - b.p || a.id - b.id); jobs.limit = 0;
for (let i = 0; i < 200000; i++) { const v = rnd(1000000); mn.push(v); mx.push(v); if (i % 3 == 0) { acc += (mn.pop()! & 7) + (mx.pop()! & 7); } if (i % 5 == 0) jobs.push({ p: rnd(100), id: i }); if (i % 20 == 0 && jobs.size() > 3) { const j = jobs.replace({ p: rnd(100), id: -i }); acc += j.id & 3; } if (i % 40000 == 0) h = hash(h, mn.peek() + ":" + mx.peek() + ":" + mn.size() + ":" + Heap.nsmallest(5, [9, 3, rnd(50), 7, 1, 8, 2]).join(",") + Heap.nlargest(3, [9, 3, 7, 1, 8, 2]).join(",")); }
const lists: number[][] = []; for (let i = 0; i < 20; i++) { const l: number[] = []; let v = 0; for (let k = 0; k < 2000; k++) { v += rnd(50); l.push(v); } lists.push(l); }
const merge = new Heap((a: any, b: any) => a[0] - b[0] || a[1] - b[1]); merge.init(lists.map((l, i) => [l[0], i, 0] as any)); let last = -1, sorted = 0, cnt = 0;
while (merge.size()) { const [v, li, idx] = merge.pop()!; if (v >= last) sorted++; last = v; cnt++; if (idx + 1 < lists[li].length) merge.push([lists[li][idx + 1], li, idx + 1]); }
let top = ""; for (const j of jobs.top(5)) top += j.p + "/" + j.id + " ";
console.log("acc", acc, "size", t.size, "sorted", sorted == cnt, cnt, "hash", h, top.length > 0, mn.check() === undefined, (() => { const a = [5, 3, 8, 1]; Heap.heapify(a); return a.join(","); })());
