// SLOW: 10.6x Node: the digest of every key goes through functions that read `arguments` and through megamorphic method calls (tsn2p_getm_o, 14 % of the instructions); the output is right.
// bloom-filters: BloomFilter, PartitionedBloomFilter, CountingBloomFilter, CuckooFilter, MinHash, TopK, HyperLogLog (hash-based sketches) over generated keys.
import { BloomFilter, PartitionedBloomFilter, CountingBloomFilter, CuckooFilter, HyperLogLog, TopK, CountMinSketch } from "bloom-filters";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const bf = BloomFilter.create(5000, 0.01), pb = PartitionedBloomFilter.create(5000, 0.01), cb = CountingBloomFilter.create(5000, 0.01), cf = new CuckooFilter(4000, 4, 4, 500), hll = new HyperLogLog(256), cm = new CountMinSketch(400, 5);
const topk = new TopK(5, 0.001, 0.99);
let fp = 0, acc = 0, h = 1;
for (let i = 0; i < 3000; i++) { const k = "key" + rnd(100000); bf.add(k); pb.add(k); cb.add(k); cf.add(k); hll.update(k); cm.update(k); topk.add(k.slice(0, 5 + rnd(2))); }
for (let i = 0; i < 6000; i++) { const k = "key" + (100000 + rnd(100000)); if (bf.has(k)) fp++; if (pb.has(k)) fp++; if (cb.has(k)) fp++; if (cf.has(k)) fp++; acc += cm.count(k); }
for (let i = 0; i < 500; i++) { const k = "key" + rnd(100000); cb.remove(k); acc += cb.has(k) ? 1 : 0; }
const exported = bf.saveAsJSON(); const bf2 = BloomFilter.fromJSON(exported); let eq = 0; for (let i = 0; i < 2000; i++) if (bf2.has("key" + i) === bf.has("key" + i)) eq++;
console.log("fp", fp, "acc", acc, "card", Math.round(hll.count()), "eq", eq, "topk", topk.values().map((v: any) => v.value).join(","), "rate", bf.rate().toFixed(6));
