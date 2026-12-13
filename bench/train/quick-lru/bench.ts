// tiny-lru + quick-lru: cache generated keys with a skewed distribution: get / set / has / delete / peek, eviction order,
// iteration, resize, a memoised recursive function. (The tiny-lru half alone is bench/train/tiny-lru.)
import { lru } from "tiny-lru";
import QuickLRU from "quick-lru";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function key(): string { const r = rnd(100); return "k" + (r < 60 ? rnd(200) : r < 90 ? rnd(2000) : rnd(50000)); }
let evicted = 0;
const t = lru<number>(1000), q = new QuickLRU<string, number>({ maxSize: 1000, onEviction: () => { evicted++; } }), small = lru<string>(16);
let h = 117, hits = 0, miss = 0, acc = 0;
for (let i = 0; i < 1200000; i++) {
  const k = key();
  const a = t.get(k); if (a === undefined) { miss++; t.set(k, i); } else { hits++; acc += a & 7; }
  const b = q.get(k); if (b === undefined) { miss++; q.set(k, i); } else { hits++; acc += b & 3; }
  if (i % 7 == 0) { if (t.has(k)) acc++; if (q.has(k)) acc++; if (q.peek(k) !== undefined) acc++; }
  if (i % 31 == 0) { t.delete(key()); q.delete(key()); small.set(k, word()); }
  if (i % 150000 == 0) { h = hash(h, t.keys().slice(0, 40).join(",") + "|" + [...q.keys()].slice(0, 40).join(",") + "|" + t.size + "," + q.size + "|" + small.values().join("") + "|" + [...q.entriesDescending()].slice(0, 5).join(";") + [...q.entriesAscending()].slice(0, 3).join(";")); if (i == 600000) { q.resize(300); t.evict(); } }
}
const memo = lru<number>(64); function fib(n: number): number { if (n < 2) return n; const c = memo.get("f" + n); if (c !== undefined) return c; const v = (fib(n - 1) + fib(n - 2)) % 1000000007; memo.set("f" + n, v); return v; }
for (let i = 0; i < 3000; i++) acc += fib(40 + (i % 50)) & 15;
console.log("hits", hits, "miss", miss, "evicted", evicted, "acc", acc, "hash", h, t.first !== null, q.maxSize);
