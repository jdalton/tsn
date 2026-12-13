// murmurhash: MurmurHash v2 and v3 of generated keys with several seeds, used for a bloom-style bit table, consistent
// bucket assignment and a bucket-spread check.
import murmurhash from "murmurhash";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const buckets = new Int32Array(64); const bits = new Uint8Array(1 << 16);
let h = 31, coll = 0, moved = 0;
for (let i = 0; i < 150000; i++) {
  const key = i % 3 == 0 ? word() + ":" + rnd(1000000) : i % 3 == 1 ? "user/" + i + "/" + word() + "/" + word() : "é中" + word() + i;
  const a = murmurhash.v3(key), b = murmurhash.v2(key, 97), c = murmurhash.v3(key, i & 0xff), d = murmurhash(key);
  buckets[a & 63]++;
  const p1 = a & 0xffff, p2 = b & 0xffff;
  if (bits[p1] && bits[p2]) coll++; bits[p1] = 1; bits[p2] = 1;
  if (a % 10 !== a % 11) moved++;
  h = (Math.imul(h, 31) + a + b + c + d) | 0;
}
let min = 1e9, max = 0; for (const n of buckets) { if (n < min) min = n; if (n > max) max = n; }
console.log("coll", coll, "moved", moved, "spread", min, max, "hash", h, murmurhash.v3("hello"), murmurhash.v2("hello", 1));
