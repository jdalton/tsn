// FAILS on v2: run: "ReferenceError: eval is not defined" (seroval/dist/read-*.js:480: `deserialize` evaluates the JavaScript source that `serialize` wrote with `(0, eval)(source)`).
// seroval + @ungap/structured-clone: serialise generated object graphs (cycles, Maps, Sets, Dates,
// typed arrays, BigInts, sparse arrays) to JavaScript source and JSON-safe records, and restore them.
import { serialize, deserialize, toJSON, fromJSON } from "seroval";
import structuredCloneP, { serialize as ucSerialize, deserialize as ucDeserialize } from "@ungap/structured-clone";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function value(d: number): any { const k = rnd(d > 3 ? 6 : 13); switch (k) { case 0: return rnd(1e6) / 8; case 1: return word(); case 2: return rnd(2) == 0; case 3: return null; case 4: return new Date(Date.UTC(2000 + rnd(30), rnd(12), 1 + rnd(28), rnd(24))); case 5: return BigInt(rnd(1e9)) * 1000003n; case 6: case 7: { const o: any = {}; for (let i = 0; i < 2 + rnd(5); i++) o[word()] = value(d + 1); return o; } case 8: { const a: any[] = []; for (let i = 0; i < rnd(7); i++) a.push(value(d + 1)); return a; } case 9: { const m = new Map<any, any>(); for (let i = 0; i < 1 + rnd(4); i++) m.set(rnd(2) ? word() : rnd(99), value(d + 1)); return m; } case 10: { const s = new Set<any>(); for (let i = 0; i < 1 + rnd(5); i++) s.add(rnd(2) ? word() : rnd(999)); return s; } case 11: return Uint8Array.from({ length: rnd(12) }, () => rnd(256)); default: return [undefined, NaN, -0, Infinity, /a+b/gi, new Float64Array([1.5, rnd(9)])][rnd(6)]; } }
function sig(v: any, seen: Set<any> = new Set(), d = 0): string { if (v === null || typeof v != "object") return typeof v == "bigint" ? v + "n" : Object.is(v, -0) ? "-0" : String(v); if (seen.has(v)) return "<cycle>"; seen.add(v); if (v instanceof Date) return "D" + v.toISOString(); if (v instanceof RegExp) return String(v); if (v instanceof Map) return "M{" + [...v].map(([a, b]) => sig(a, seen) + "=>" + sig(b, seen)).join(",") + "}"; if (v instanceof Set) return "S{" + [...v].map(x => sig(x, seen)).join(",") + "}"; if (ArrayBuffer.isView(v)) return v.constructor.name + "[" + Array.from(v as any).join(",") + "]"; if (Array.isArray(v)) return "[" + v.map(x => sig(x, seen)).join(",") + "]"; return "{" + Object.keys(v).map(k => k + ":" + sig(v[k], seen)).join(",") + "}"; }
let h = 229, acc = 0, ok = 0, total = 0;
for (let i = 0; i < 1600; i++) {
  const root: any = { id: i, a: value(0), b: value(0), list: [value(1), value(1)] }; root.self = root; root.list.push(root.a); const want = sig(root);
  const src = serialize(root), j = toJSON(root), back = fromJSON(j) as any, text = JSON.stringify(j), back2 = deserialize(src) as any;
  const rec = ucSerialize(root), u = ucDeserialize(JSON.parse(JSON.stringify(rec))), sc = structuredCloneP(root);
  total += 4; for (const c of [back, back2, u, sc]) if (sig(c) === want && c !== root && c.self === c) ok++;
  acc += src.length + text.length + rec.length; h = hash(h, src.length + ":" + text.length + ":" + rec.length + ":" + want.length + ":" + src.slice(0, 60));
}
console.log("acc", acc, "ok", ok, "of", total, "hash", h);
