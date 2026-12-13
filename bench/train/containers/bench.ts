// denque + js-sdsl: container workloads on generated data: a double-ended queue (sliding window, work stealing), ordered
// map / set (red-black tree) with range queries and iterators, priority queue, deque, linked list and vector.
// (js-sdsl's HashMap is in ../_slow/js-sdsl-hashmap: hundreds of times slower than Node on v2.)
import Denque from "denque";
import { OrderedMap, OrderedSet, PriorityQueue, Deque, LinkList, Vector, Stack, Queue } from "js-sdsl";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 65, acc = 0;
const dq = new Denque<number>(); let wsum = 0, wmax = 0;
for (let i = 0; i < 400000; i++) { const v = rnd(1000); dq.push(v); wsum += v; if (dq.length > 256) wsum -= dq.shift()!; if (i % 5 == 0) { dq.unshift(v); wsum += v; } if (i % 7 == 0 && dq.length > 2) wsum -= dq.pop()!; if (wsum > wmax) wmax = wsum; if (i % 1000 == 0) acc += dq.peekAt(dq.length >> 1)! + dq.peekFront()! + dq.peekBack()!; }
const cap = new Denque<string>([], { capacity: 100 }); for (let i = 0; i < 5000; i++) cap.push(word()); acc += cap.length + dq.toArray().length + (dq.remove(3, 5) ?? []).length + (dq.splice(10, 2, 7, 8, 9) ?? []).length; dq.clear();
h = hash(h, wmax + ":" + cap.toArray().slice(0, 5).join());
const om = new OrderedMap<number, string>(); const os = new OrderedSet<string>([], (a, b) => (a < b ? -1 : a > b ? 1 : 0));
for (let i = 0; i < 120000; i++) { const k = rnd(50000); if (i % 4 == 3) om.eraseElementByKey(k); else om.setElement(k, word()); if (i % 3 == 0) os.insert(word() + (k % 300)); }
for (let q = 0; q < 3000; q++) { const lo = rnd(50000); const it = om.lowerBound(lo), end = om.upperBound(lo + 200); let n = 0; while (!it.equals(end) && n < 50) { acc += it.pointer[0] & 3; it.next(); n++; } acc += n; const f = om.find(lo); if (!f.equals(om.end())) acc += f.pointer[1].length; }
acc += om.size() + os.size() + om.front()![0] + om.back()![0] + om.getElementByPos(om.size() >> 1)[0] + (os.find("alpha1").equals(os.end()) ? 0 : 1);
let first = ""; os.forEach((v, i) => { if (i < 5) first += v; }); h = hash(h, first + ":" + om.getHeight());
const pq = new PriorityQueue<{ p: number; id: number }>([], (a, b) => a.p - b.p || a.id - b.id);
for (let i = 0; i < 150000; i++) { pq.push({ p: rnd(100000), id: i }); if (i % 3 == 0) acc += pq.pop()!.p & 7; } acc += pq.size() + pq.top()!.p;
const de = new Deque<number>(), ll = new LinkList<number>(), vec = new Vector<number>(), st = new Stack<number>(), qu = new Queue<number>();
for (let i = 0; i < 100000; i++) { const v = rnd(1000); if (i & 1) de.pushBack(v); else de.pushFront(v); if (i % 3 == 0) acc += de.popFront()! & 1; ll.pushBack(v); if (i % 4 == 0) acc += ll.popFront()! & 1; vec.pushBack(v); st.push(v); qu.push(v); if (i % 2 == 0) { acc += (st.pop()! + qu.pop()!) & 1; } }
vec.sort((a, b) => a - b); vec.unique(); ll.reverse(); ll.sort((a, b) => b - a); de.cut(999);
acc += de.size() + ll.size() + ll.front()! + vec.size() + vec.getElementByPos(10) + st.size() + qu.size() + de.getElementByPos(5);
console.log("acc", acc, "hash", h);
