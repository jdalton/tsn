// ripemd160: RIPEMD-160 of generated strings and Buffers through the hash-base stream interface (update / digest, write /
// end / read).
import RIPEMD160 from "ripemd160";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
let h = 71;
for (let i = 0; i < 15000; i++) {
  const n = rnd(300); const b = Buffer.alloc(n); for (let j = 0; j < n; j++) b[j] = rnd(256);
  let d: string;
  if (rnd(3) == 0) { const x = new RIPEMD160(); x.write(b.subarray(0, n >> 1)); x.end(b.subarray(n >> 1)); d = x.read().toString("hex"); }
  else { const x = new RIPEMD160(); x.update(b); if (rnd(2)) x.update(word(), "utf8"); d = x.digest(rnd(2) ? "hex" : "base64"); }
  h = hash(h, d);
  if (i % 1500 == 0) console.log(n, d);
}
console.log(new RIPEMD160().update("").digest("hex"), new RIPEMD160().update("abc").digest("hex"));
console.log("hash", h);
