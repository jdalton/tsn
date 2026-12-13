// pako: deflate / inflate, gzip / ungzip and raw streams of generated buffers (text-like, binary, repetitive, random) at
// several levels and strategies, in one shot and chunked through the streaming classes, with dictionaries.
import * as pako from "pako";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function data(kind: number, n: number): Uint8Array {
  const b = new Uint8Array(n);
  if (kind == 0) { let p = 0; while (p < n) { const w = word() + (rnd(5) == 0 ? "\n" : " "); for (let i = 0; i < w.length && p < n; i++) b[p++] = w.charCodeAt(i); } }
  else if (kind == 1) for (let i = 0; i < n; i++) b[i] = rnd(256);
  else if (kind == 2) for (let i = 0; i < n; i++) b[i] = (i % 251) ^ ((i >> 8) & 3);
  else for (let i = 0; i < n; i++) b[i] = rnd(10) == 0 ? rnd(256) : 65 + (i % 7);
  return b;
}
function sum(b: Uint8Array): number { let s = 0; for (let i = 0; i < b.length; i += 3) s = (Math.imul(s, 33) + b[i]) | 0; return s; }
let h = 46, inBytes = 0, outBytes = 0, same = 0;
const dict = new TextEncoder().encode(words.join(" "));
for (let i = 0; i < 25; i++) {
  const src = data(i % 4, 20000 + rnd(120000)); inBytes += src.length;
  const z = pako.deflate(src, { level: (i % 9) + 1 as any, strategy: i % 5 == 4 ? 1 : 0 });
  const g = pako.gzip(src, { level: 6, header: { name: "f" + i + ".bin", time: 1700000000, os: 3 } as any }), raw = pako.deflateRaw(src, { level: 1, windowBits: 12 + (i % 4), memLevel: 5 + (i % 4) as any });
  outBytes += z.length + g.length + raw.length; h = (h ^ sum(z) ^ sum(raw)) | 0;
  if (sum(pako.inflate(z)) === sum(src) && sum(pako.ungzip(g)) === sum(src) && pako.inflateRaw(raw).length === src.length) same++;
  const def = new pako.Deflate(i % 2 == 0 ? { level: 5, dictionary: dict } : { level: 5 });
  for (let p = 0; p < src.length; p += 8191) def.push(src.subarray(p, p + 8191), p + 8191 >= src.length);
  const packed = def.result as Uint8Array; outBytes += packed.length;
  const inf = new pako.Inflate(i % 2 == 0 ? { dictionary: dict, chunkSize: 4096 } : { chunkSize: 4096 }); let chunks = 0; const onData = inf.onData.bind(inf); inf.onData = (c: any) => { chunks++; onData(c); };
  for (let p = 0; p < packed.length; p += 1000) inf.push(packed.subarray(p, p + 1000), p + 1000 >= packed.length);
  if (!inf.err && sum(inf.result as Uint8Array) === sum(src)) same++; h = (h + chunks) | 0;
  if (i % 6 == 0) { const text = new TextDecoder().decode(pako.inflate(pako.deflate("text " + word() + " é中😀 ".repeat(50)))); h = hash(h, text.slice(0, 60)); }
}
let errs = 0;
try { pako.inflate(data(1, 500)); } catch (e: any) { errs++; h = hash(h, String(e.message || e)); }
console.log("in", inBytes, "out", outBytes, "same", same, "errs", errs, "hash", h);
