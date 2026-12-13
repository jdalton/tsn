// (fast-sort is given javascript-natural-sort as its comparer; an Intl.Collator with numeric: true is not supported by v2 yet.)
// timsort + fast-sort + quickselect + javascript-natural-sort + heap: sort generated records (numbers with runs, strings,
// multi-key), select the k-th element, natural-order sort of version-like names, and heap operations (nlargest, heapify, replace).
import * as TimSortNs from "timsort";
import { sort, createNewSortInstance } from "fast-sort";
import quickselect from "quickselect";
import naturalSortNs from "javascript-natural-sort";
import HeapNs from "heap";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const TimSort: any = (TimSortNs as any).default ?? TimSortNs, naturalSort: any = naturalSortNs, Heap: any = HeapNs;
type R = { id: number; name: string; score: number; group: string; tags: string[] };
const recs: R[] = []; for (let i = 0; i < 20000; i++) recs.push({ id: i, name: word() + (rnd(3) ? "" : rnd(100)), score: rnd(10000) / 10, group: words[rnd(8)], tags: [word()] });
let h = 166, acc = 0;
for (let round = 0; round < 8; round++) {
  const nums: number[] = []; let v = 0; for (let i = 0; i < 60000; i++) { if (i % 500 < 300) v += rnd(5); else v = rnd(100000); nums.push(v); }
  const a = nums.slice(); TimSort.sort(a, (x: number, y: number) => x - y); const b = nums.slice(0, 20000); TimSort.sort(b, (x: number, y: number) => y - x, 100, 15000);
  const q = nums.slice(); quickselect(q, 30000, 0, q.length - 1, (x: number, y: number) => x - y);
  const s1 = sort(recs).asc(r => r.score), s2 = sort(recs).by([{ asc: r => r.group }, { desc: r => r.score }, { asc: r => r.name }]), s3 = sort(recs).desc([r => r.name.length, r => r.id]);
  const nat = createNewSortInstance({ comparer: (a: any, b: any) => naturalSort(String(a), String(b)), inPlaceSorting: true }); const s4 = nat(recs.slice(0, 3000)).asc(r => r.name);
  const names = recs.slice(round * 100, round * 100 + 2000).map(r => "v" + (r.id % 12) + "." + r.name + "-" + (r.id % 7) + ".txt"); naturalSort.insensitive = round % 2 == 0; names.sort(naturalSort);
  const hp = new Heap((x: R, y: R) => x.score - y.score); for (let i = 0; i < 5000; i++) hp.push(recs[(i * 7 + round) % recs.length]); let hs = 0; for (let i = 0; i < 2500; i++) hs += hp.pop().id; hs += hp.replace(recs[round]).id + hp.pushpop(recs[round + 1]).id + hp.size();
  const top = Heap.nlargest(nums.slice(0, 20000), 10), low = Heap.nsmallest(nums.slice(0, 20000), 10); const arr = nums.slice(0, 5000); Heap.heapify(arr); hs += Heap.pop(arr) + arr.length;
  acc += a[100] + b[100] + q[30000] + hs;
  h = hash(h, a[30000] + ":" + q[30000] + ":" + s1[10].id + ":" + s2[10].id + ":" + s3[10].id + ":" + s4[10].name + ":" + names.slice(0, 5).join(",") + ":" + top.join(",") + ":" + low.join(","));
}
console.log("acc", acc, "hash", h);
