// dequal + fast-equals + deep-eql + react-fast-compare: deep comparison of generated structures (nested objects, arrays,
// dates, regexps, maps, sets, typed arrays, circular references) in four libraries that must agree.
import { dequal } from "dequal";
import { dequal as dequalLite } from "dequal/lite";
import { deepEqual, shallowEqual, circularDeepEqual, createCustomEqual, strictDeepEqual } from "fast-equals";
import deepEqlNs from "deep-eql";
import rfcNs from "react-fast-compare";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const deepEql: any = (deepEqlNs as any).default ?? deepEqlNs, rfc: any = (rfcNs as any).default ?? rfcNs;
function val(d: number): any { switch (rnd(d > 3 ? 6 : 12)) { case 0: return rnd(1000) / 8; case 1: return word(); case 2: return rnd(2) == 0; case 3: return null; case 4: return NaN; case 5: return new Date(86400000 * rnd(20000)); case 6: return /ab+c/gi; case 7: { const a = []; const n = rnd(6); for (let i = 0; i < n; i++) a.push(val(d + 1)); return a; } case 8: return new Map<any, any>([[word(), val(d + 1)], [rnd(9), val(d + 1)]]); case 9: return new Set([rnd(5), word(), rnd(5)]); case 10: return new Uint8Array([rnd(256), rnd(256), 3]); default: { const o: any = {}; const n = 1 + rnd(5); for (let i = 0; i < n; i++) o[word()] = val(d + 1); return o; } } }
function copy(v: any): any { if (v === null || typeof v != "object") return v; if (v instanceof Date) return new Date(v.getTime()); if (v instanceof RegExp) return new RegExp(v.source, v.flags); if (v instanceof Map) return new Map([...v].map(([k, x]) => [k, copy(x)])); if (v instanceof Set) return new Set(v); if (v instanceof Uint8Array) return new Uint8Array(v); if (Array.isArray(v)) return v.map(copy); const o: any = {}; for (const k of Object.keys(v).reverse()) o[k] = copy(v[k]); return o; }
function mutate(v: any): boolean { if (v === null || typeof v != "object") return false; if (Array.isArray(v)) { if (v.length && rnd(2) && mutate(v[rnd(v.length)])) return true; v.push("extra"); return true; } if (v instanceof Date) { v.setTime(v.getTime() + 1); return true; } if (v instanceof Map) { v.set("new", 1); return true; } if (v instanceof Set) { v.add("new"); return true; } if (v instanceof Uint8Array) { v[0] ^= 1; return true; } if (v instanceof RegExp) return false; const ks = Object.keys(v); if (ks.length && rnd(2) && mutate(v[ks[rnd(ks.length)]])) return true; v["k" + ks.length] = undefined; return true; }
const tolerant = createCustomEqual({ createCustomConfig: () => ({ areNumbersEqual: (a: number, b: number) => Math.abs(a - b) < 0.5 || (a !== a && b !== b) }) } as any);
let h = 212, eq = 0, ne = 0, agree = 0, total = 0;
for (let i = 0; i < 22000; i++) {
  const a = { root: val(0), list: [val(1), val(1)] }, b = copy(a), changed = i % 3 == 0 ? mutate(b) : false;
  const r = [dequal(a, b), deepEqual(a, b), deepEql(a, b), rfc(a, b)]; total++; if (r[0] === r[1] && r[1] === r[2] && r[2] === r[3]) agree++; if (r[0]) eq++; else ne++;
  let s = r.map(x => (x ? 1 : 0)).join("") + (changed ? "c" : "-") + (dequalLite(a.list, b.list) ? 1 : 0) + (shallowEqual(a, b) ? 1 : 0) + (strictDeepEqual(a, b) ? 1 : 0) + (tolerant({ x: 1.2, y: [a.list.length] }, { x: 1.4, y: [b.list.length] }) ? 1 : 0);
  if (i % 50 == 0) { const c1: any = { v: a.root, self: null }, c2: any = { v: copy(a.root), self: null }; c1.self = c1; c2.self = c2; s += circularDeepEqual(c1, c2) ? "C" : "c"; s += deepEql(c1, c2) ? "D" : "d"; }
  h = hash(h, s);
}
console.log("equal", eq, "different", ne, "agree", agree, "of", total, "hash", h);
