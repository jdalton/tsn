// qs: stringify generated nested objects (arrays in the bracket / index / comma / repeat formats, dots, dates, nulls,
// encoding on and off) and parse the strings back; parse hand-shaped query strings (depth, limits, charset, delimiters).
import qs from "qs";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function obj(d: number): any {
  const o: any = {}; const n = 2 + rnd(5);
  for (let i = 0; i < n; i++) {
    const k = word() + (rnd(3) == 0 ? " " + i : i);
    switch (rnd(d <= 0 ? 4 : 7)) {
      case 0: o[k] = word() + " & " + word() + "=ü/?"; break;
      case 1: o[k] = rnd(100000); break;
      case 2: o[k] = rnd(2) == 0 ? null : ""; break;
      case 3: o[k] = rnd(2) == 0; break;
      case 4: { const a: any[] = []; const m = 1 + rnd(4); for (let j = 0; j < m; j++) a.push(rnd(3) == 0 ? obj(0) : word()); o[k] = a; break; }
      default: o[k] = obj(d - 1);
    }
  }
  return o;
}
const fmts: any[] = ["indices", "brackets", "repeat", "comma"];
let h = 8, bytes = 0, keys = 0;
function count(v: any): number { if (v === null || typeof v !== "object") return 1; let n = 0; for (const k in v) n += count(v[k]); return n; }
for (let i = 0; i < 2500; i++) {
  const o = obj(3);
  const s = qs.stringify(o, { arrayFormat: fmts[i % 4], allowDots: (i & 8) != 0, skipNulls: (i & 16) != 0, encode: (i & 32) == 0, addQueryPrefix: (i & 2) != 0, strictNullHandling: (i & 4) != 0,
    sort: (i & 64) != 0 ? (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0) : undefined });
  bytes += s.length; h = hash(h, s);
  const back = qs.parse(s, { allowDots: (i & 8) != 0, ignoreQueryPrefix: true, comma: i % 4 == 3, strictNullHandling: (i & 4) != 0, depth: 6 });
  keys += count(back); h = hash(h, JSON.stringify(back));
}
for (let i = 0; i < 6000; i++) {
  const s = "a[b][c][d][e][f][g][h]=" + i + "&list[]=" + word() + "&list[]=" + word() + "&idx[" + (i % 30) + "]=x&idx[1]=y&enc=%E4%B8%AD%E6%96%87+" + word() + "&utf8=%E2%9C%93&dup=1&dup=2&n=" + i + ";semi=" + word() + "&empty=&novalue";
  const p: any = qs.parse(s, i % 3 == 0 ? { depth: 3, arrayLimit: 10 } : i % 3 == 1 ? { delimiter: /[;&]/, parameterLimit: 8, duplicates: "last" } : { charsetSentinel: true, parseArrays: false, plainObjects: true });
  keys += count(p); h = hash(h, JSON.stringify(p));
}
console.log("bytes", bytes, "keys", keys, "hash", h);
