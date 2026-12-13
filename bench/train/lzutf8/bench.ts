// lzutf8: LZ-UTF8 compression of generated text to bytes and Base64, and back.
import LZUTF8Ns from "lzutf8";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const LZUTF8: any = (LZUTF8Ns as any).compress ? LZUTF8Ns : (LZUTF8Ns as any).default;
const sum = (u: ArrayLike<number>) => { let s = 0; for (let i = 0; i < u.length; i++) s = (Math.imul(s, 31) + u[i]) | 0; return s; };
let h = 266, inB = 0, outB = 0;
for (let i = 0; i < 3000; i++) {
  let t = ""; for (let k = 0; k < 30 + rnd(220); k++) t += word() + (rnd(8) == 0 ? " é中文 " : " ");
  const c = LZUTF8.compress(t), d = LZUTF8.decompress(c), c64 = LZUTF8.compress(t, { outputEncoding: "Base64" }); inB += t.length; outB += c.length;
  h = hash(h, c.length + ":" + sum(c) + ":" + (d === t) + ":" + c64.length + ":" + LZUTF8.decompress(c64, { inputEncoding: "Base64" }).length + ":" + LZUTF8.encodeUTF8(t.slice(0, 20)).length);
}
console.log("in", inB, "out", outB, "hash", h);
