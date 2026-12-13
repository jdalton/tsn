// js-sdsl HashMap alone: 150000 find / setElement / eraseElementByKey with string keys. v2 is ~300x slower than Node here
// (docs/REPORT-v2train.md).
import Denque from "denque";
import { OrderedMap, OrderedSet, PriorityQueue, HashMap, Deque, LinkList, Vector, Stack, Queue } from "js-sdsl";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 65, acc = 0;
const hm = new HashMap<string, number>(); for (let i = 0; i < 150000; i++) { const k = word() + rnd(2000); const it = hm.find(k); if (it.equals(hm.end())) hm.setElement(k, 1); else hm.setElement(k, it.pointer[1] + 1); if (i % 11 == 0) hm.eraseElementByKey(word() + rnd(2000)); } acc += hm.size();
console.log("acc", acc, "hash", h);
