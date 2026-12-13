// sha1: SHA-1 of generated strings and Buffers (hex and raw bytes output).
import sha1 from "sha1";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
let h = 61;
for (let i = 0; i < 12000; i++) {
  const n = rnd(400); let s = ""; for (let j = 0; j < n; j++) s += String.fromCharCode(rnd(6) == 0 ? 0xe0 + rnd(30) : 32 + rnd(90));
  const d = rnd(3) == 0 ? sha1(Buffer.from(s, "latin1")) : rnd(4) == 0 ? Buffer.from(sha1(s, { asBytes: true })).toString("base64") : sha1(s);
  h = hash(h, d);
  if (i % 1200 == 0) console.log(n, d);
}
console.log(sha1("abc"), sha1(""));
console.log("hash", h);
