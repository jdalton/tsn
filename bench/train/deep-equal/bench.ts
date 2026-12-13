// deep-equal: strict and loose comparison of generated nested values (objects, arrays, Dates, RegExps, Maps, Sets,
// typed arrays, boxed primitives) against copies with small mutations.
import deepEqual from "deep-equal";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function gen(d: number): any {
  switch (rnd(d > 3 ? 4 : 12)) {
    case 0: return rnd(100);
    case 1: return word();
    case 2: return rnd(2) == 0;
    case 3: return rnd(3) == 0 ? null : String(rnd(10));
    case 4: case 5: { const a: any[] = []; const n = rnd(5); for (let i = 0; i < n; i++) a.push(gen(d + 1)); return a; }
    case 6: case 7: { const o: any = {}; const n = rnd(5); for (let i = 0; i < n; i++) o[word()] = gen(d + 1); return o; }
    case 8: return new Date(Date.UTC(2020, rnd(12), 1 + rnd(28)));
    case 9: { const m = new Map(); for (let i = 0; i < rnd(4); i++) m.set(word(), gen(d + 1)); return m; }
    case 10: { const s = new Set(); for (let i = 0; i < rnd(4); i++) s.add(rnd(10)); return s; }
    default: return rnd(2) == 0 ? new Uint8Array([rnd(9), rnd(9)]) : /a+b/g;
  }
}
function copy(v: any, mut: boolean): any {
  if (Array.isArray(v)) return v.map((x) => copy(x, mut && rnd(3) == 0));
  if (v instanceof Date) return new Date(v.getTime() + (mut && rnd(4) == 0 ? 1 : 0));
  if (v instanceof Map) { const m = new Map(); for (const [k, x] of v) m.set(k, copy(x, mut)); return m; }
  if (v instanceof Set) return new Set(v);
  if (v instanceof Uint8Array) return new Uint8Array(v);
  if (v instanceof RegExp) return new RegExp(v.source, mut && rnd(3) == 0 ? "i" : v.flags);
  if (v && typeof v == "object") { const o: any = {}; for (const k of Object.keys(v)) o[k] = copy(v[k], mut && rnd(3) == 0); if (mut && rnd(5) == 0) o.extra = 1; return o; }
  if (mut && rnd(4) == 0) return typeof v == "number" ? String(v) : v === null ? undefined : v;
  return v;
}
let st = 0, lo = 0, h = 0;
for (let i = 0; i < 6000; i++) {
  const a = gen(0), b = copy(a, rnd(2) == 0);
  const s = deepEqual(a, b, { strict: true }), l = deepEqual(a, b);
  if (s) st++; if (l) lo++; h = (h * 3 + (s ? 1 : 0) + (l ? 2 : 0)) | 0;
  if (i % 600 == 0) console.log(i, s, l);
}
console.log("strict", st, "loose", lo, "hash", h);
