// mnemonist: data structures on generated data: binary heap, LRU cache, trie and trie map, bloom filter, circular buffer,
// bit set, multi set, default map, bi map, BK tree, sparse set, stack and linked list. (FibonacciHeap and a long LRUCache run
// are in ../_slow: far slower than Node on v2.)
import { Heap, LRUCache, Trie, TrieMap, BloomFilter, CircularBuffer, BitSet, MultiSet, DefaultMap, BiMap, BKTree, SparseSet, Stack, LinkedList } from "mnemonist";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 20, acc = 0;
function w2(): string { return word() + word().slice(0, 1 + rnd(4)) + rnd(30); }
const heap = new Heap<{ p: number; s: string }>((a, b) => a.p - b.p || (a.s < b.s ? -1 : a.s > b.s ? 1 : 0));
for (let i = 0; i < 60000; i++) { heap.push({ p: rnd(100000), s: word() }); if (i % 3 == 0) acc += heap.pop()!.p; }
while (heap.size > 0) { const t = heap.pop()!; if (heap.size % 1000 == 0) h = hash(h, t.p + t.s); }
acc += Heap.nsmallest(10, Array.from({ length: 5000 }, () => rnd(100000))).reduce((a, b) => a + b, 0);
const lru = new LRUCache<string, number>(500);
for (let i = 0; i < 20000; i++) { const k = "k" + rnd(1500); const v = lru.get(k); if (v === undefined) lru.set(k, i); else acc += v & 7; }
h = hash(h, Array.from(lru.keys()).slice(0, 20).join());
const trie = new Trie<string>(); const tm = new TrieMap<string, number>();
for (let i = 0; i < 40000; i++) { const w = w2(); trie.add(w); tm.set(w, i); }
for (const pre of ["al", "be", "ga", "serv", "time", "x", "lambdae"]) { const f = trie.find(pre); acc += f.length + tm.find(pre).length; h = hash(h, f.slice().sort().slice(0, 5).join()); }
acc += trie.size + (trie.has("alphab1") ? 1 : 0);
const bloom = new BloomFilter({ capacity: 20000, errorRate: 0.01 }); let fp = 0;
for (let i = 0; i < 20000; i++) bloom.add("in" + i);
for (let i = 0; i < 20000; i++) { if (!bloom.test("in" + i)) acc += 1000000; if (bloom.test("out" + i)) fp++; }
const ring = new CircularBuffer<number>(Float64Array, 256); const bits = new BitSet(100000); const ms = new MultiSet<string>(); const dm = new DefaultMap<string, number[]>(() => []);
for (let i = 0; i < 100000; i++) {
  if (ring.size == ring.capacity) acc += ring.shift()! & 3; ring.push(rnd(1000));
  bits.set(rnd(100000)); if (i % 5 == 0) bits.flip(rnd(100000));
  const w = word(); ms.add(w, 1 + (i & 1)); if (i % 4 == 0) ms.remove(word()); dm.get(w).push(i);
}
acc += bits.size + bits.rank(50000) + bits.select(1000)! + ms.size + ms.dimension + ms.multiplicity("alpha") + dm.get("beta").length;
h = hash(h, ms.top(5).map((e) => e[0] + e[1]).join());
const bi = new BiMap<string, number>(); for (let i = 0; i < 30000; i++) bi.set("u" + rnd(5000), rnd(5000)); acc += bi.size + bi.inverse.size + (bi.inverse.get(42) ?? "").length;
function lev(a: string, b: string): number { const m = a.length, n = b.length; let prev: number[] = []; for (let j = 0; j <= n; j++) prev.push(j);
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))); prev = cur; } return prev[n]; }
const dict: string[] = []; for (let i = 0; i < 3000; i++) dict.push(word() + word().slice(0, rnd(5)));
const bk = BKTree.from(dict, lev);
for (let i = 0; i < 150; i++) { const r = bk.search(1 + (i & 1), word() + "x"); acc += r.length; if (r.length) h = hash(h, r.map((x) => x.item).sort()[0]); }
const sp = new SparseSet(50000); const st = new Stack<number>(); const ll = new LinkedList<number>();
for (let i = 0; i < 100000; i++) { const v = rnd(50000); if (sp.has(v)) sp.delete(v); else sp.add(v); st.push(v); if (i % 3 == 0) acc += st.pop()! & 1; if (i % 2 == 0) ll.push(v); else ll.unshift(v); if (i % 5 == 0) acc += ll.shift()! & 1; }
acc += sp.size + st.size + ll.size + ll.first()! + ll.last()!;
console.log("acc", acc, "fp", fp, "hash", h);
