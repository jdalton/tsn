// lodash.get: string and array paths (dots, brackets, quoted keys, indexes) into generated nested objects, with defaults.
import get from "lodash.get";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function tree(d: number): any { if (d > 4 || rnd(5) == 0) return rnd(3) == 0 ? word() : rnd(1000); if (rnd(3) == 0) { const a = []; for (let i = 0; i < 1 + rnd(4); i++) a.push(tree(d + 1)); return a; } const o: any = {}; for (let i = 0; i < 1 + rnd(4); i++) o[rnd(6) == 0 ? word() + "." + word() : word()] = tree(d + 1); return o; }
const roots: any[] = []; for (let i = 0; i < 300; i++) roots.push(tree(0));
function path(v: any, asArr: boolean): any { const parts: (string | number)[] = []; let s = ""; for (let d = 0; d < 6 && v && typeof v == "object"; d++) { const keys = Object.keys(v); if (!keys.length) break; const k = rnd(8) == 0 ? word() : keys[rnd(keys.length)]; const isIdx = Array.isArray(v); parts.push(isIdx ? Number(k) : k); s += isIdx ? "[" + k + "]" : k.includes(".") ? '["' + k + '"]' : (s ? "." : "") + k; v = v[k]; } return asArr ? parts : s; }
let h = 5, hits = 0;
for (let i = 0; i < 400000; i++) {
  const r = roots[rnd(roots.length)], p = path(r, rnd(3) == 0);
  const v = get(r, p, "dflt");
  if (v !== "dflt") hits++;
  h = hash(h, typeof v == "object" ? "obj" + Object.keys(v).length : String(v));
  if (i % 40000 == 0) console.log(JSON.stringify(p), "->", typeof v == "object" ? "object" : v);
}
console.log("hits", hits, "hash", h);
