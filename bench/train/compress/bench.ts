// lz4js + snappyjs + tiny-inflate (with pako's deflate as the producer): compress and decompress generated buffers of
// different entropy with three pure-JavaScript codecs, checking the round trips.
import * as lz4Ns from "lz4js";
import * as snappyNs from "snappyjs";
import inflateNs from "tiny-inflate";
import * as pakoNs from "pako";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const lz4: any = (lz4Ns as any).compress ? lz4Ns : (lz4Ns as any).default, snappy: any = (snappyNs as any).compress ? snappyNs : (snappyNs as any).default, inflate: any = (inflateNs as any).default ?? inflateNs, pako: any = (pakoNs as any).deflateRaw ? pakoNs : (pakoNs as any).default;
function data(n: number, kind: number): Uint8Array { const u = new Uint8Array(n); if (kind == 0) { let p = 0; while (p < n) { const w = word() + (rnd(4) == 0 ? "\n" : " "); for (let i = 0; i < w.length && p < n; i++) u[p++] = w.charCodeAt(i); } } else if (kind == 1) { for (let i = 0; i < n; i++) u[i] = rnd(256); } else if (kind == 2) { for (let i = 0; i < n; i++) u[i] = (i >> 6) & 255; } else { for (let i = 0; i < n; i++) u[i] = i % 97 < 60 ? 65 + (i % 7) : rnd(256); } return u; }
const sum = (u: ArrayLike<number>) => { let s = 0; for (let i = 0; i < u.length; i++) s = (Math.imul(s, 31) + u[i]) | 0; return s; };
const same = (a: ArrayLike<number>, b: ArrayLike<number>) => { if (a.length != b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] != b[i]) return false; return true; };
let h = 219, inB = 0, outB = 0, ok = 0, total = 0;
for (let i = 0; i < 90; i++) {
  const src = data(2000 + rnd(60000), i % 4);
  const l = lz4.compress(src), lb = lz4.decompress(l), s = new Uint8Array(snappy.compress(src.buffer.slice(0))), sb = new Uint8Array(snappy.uncompress(s.buffer)), d = pako.deflateRaw(src, { level: 1 + i % 9 }), ib = new Uint8Array(src.length); inflate(d, ib);
  total += 3; if (same(src, lb)) ok++; if (same(src, sb)) ok++; if (same(src, ib)) ok++;
  inB += src.length * 3; outB += l.length + s.length + d.length; h = hash(h, l.length + ":" + sum(l) + ":" + s.length + ":" + sum(s) + ":" + d.length + ":" + sum(ib));
}
console.log("in", inB, "out", outB, "ok", ok, "of", total, "hash", h);
