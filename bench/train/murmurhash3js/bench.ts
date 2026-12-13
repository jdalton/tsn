// murmurhash3js: x86 32-bit and 128-bit and x64 128-bit MurmurHash3 of generated keys with seeds; bucket histogram.
import murmur from "murmurhash3js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
const buckets = new Array(16).fill(0); let h = 73;
for (let i = 0; i < 150000; i++) {
  const key = word() + ":" + rnd(100000) + (rnd(4) == 0 ? word() : ""), seed = rnd(3) == 0 ? rnd(1 << 30) : 0;
  const a = murmur.x86.hash32(key, seed); buckets[a & 15]++;
  const b = rnd(4) == 0 ? murmur.x86.hash128(key, seed) : rnd(3) == 0 ? murmur.x64.hash128(key, seed) : "";
  h = (Math.imul(h, 31) + a) | 0; h = hash(h, b);
  if (i % 15000 == 0) console.log(key, seed, a, b);
}
console.log(buckets.join(" "));
console.log("hash", h);
