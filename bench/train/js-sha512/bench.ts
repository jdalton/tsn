// js-sha512: SHA-512 / 384 / 512-256 / 512-224 digests and HMACs of generated strings and byte arrays, incremental update().
import { sha512, sha384 } from "js-sha512";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
let h = 59;
for (let i = 0; i < 12000; i++) {
  const n = rnd(300); let s = ""; for (let j = 0; j < n; j++) s += String.fromCharCode(rnd(5) == 0 ? 0x400 + rnd(200) : 32 + rnd(90));
  const bytes = new Uint8Array(rnd(200)); for (let j = 0; j < bytes.length; j++) bytes[j] = rnd(256);
  let d: string;
  switch (rnd(6)) { case 0: d = sha512(s); break; case 1: d = sha384(bytes); break; case 2: d = sha512.sha512_256(s); break; case 3: d = sha512.sha512_224(bytes); break; case 4: d = sha512.hmac(word(), s); break; default: { const x = sha512.create(); x.update(s); x.update(bytes); d = x.hex(); } }
  h = hash(h, d);
  if (i % 1200 == 0) console.log(n, bytes.length, d);
}
console.log(sha512(""), sha384.hmac("key", "The quick brown fox jumps over the lazy dog"));
console.log("hash", h);
