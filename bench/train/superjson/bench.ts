// superjson: serialize generated values with types JSON cannot carry (Date, Map, Set, BigInt, RegExp, undefined, NaN / Infinity,
// Error, URL, nested and shared references, class instances registered by name), stringify / parse them and check round trips.
import SuperJSON from "superjson";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
class Money { amount: number; cur: string; constructor(amount: number, cur: string) { this.amount = amount; this.cur = cur; } total(): string { return this.amount.toFixed(2) + this.cur; } }
SuperJSON.registerClass(Money, { identifier: "Money" });
SuperJSON.registerCustom<{ re: number; im: number; __c: true }, string>({ isApplicable: (v: any): v is any => v && v.__c === true, serialize: (v) => v.re + "," + v.im, deserialize: (s) => ({ re: Number(String(s).split(",")[0]), im: Number(String(s).split(",")[1]), __c: true }) }, "complex");
function gen(d: number): any {
  switch (rnd(d <= 0 ? 10 : 14)) {
    case 0: return rnd(1000); case 1: return word(); case 2: return undefined; case 3: return null;
    case 4: return new Date(1700000000000 + rnd(100000) * 1000);
    case 5: return BigInt(rnd(1000000)) * 1000000007n;
    case 6: return new RegExp(word() + "\\d+", rnd(2) == 0 ? "gi" : "");
    case 7: return [NaN, Infinity, -Infinity, -0][rnd(4)];
    case 8: return new Money(rnd(100000) / 100, "EUR");
    case 9: return rnd(2) == 0 ? new URL("https://example.com/" + word() + "?q=" + rnd(9)) : { re: rnd(9), im: rnd(9), __c: true };
    case 10: { const a: any[] = []; const n = rnd(5); for (let i = 0; i < n; i++) a.push(gen(d - 1)); return a; }
    case 11: { const m = new Map<any, any>(); const n = rnd(4); for (let i = 0; i < n; i++) m.set(rnd(2) == 0 ? word() : rnd(99), gen(d - 1)); return m; }
    case 12: { const s = new Set<any>(); const n = rnd(4); for (let i = 0; i < n; i++) s.add(rnd(2) == 0 ? word() : gen(0)); return s; }
    default: { const o: any = {}; const n = 1 + rnd(5); for (let i = 0; i < n; i++) o[word() + (rnd(6) == 0 ? "." + i : "")] = gen(d - 1); return o; }
  }
}
function shape(v: any): string { if (v === null) return "n"; if (v === undefined) return "u"; if (typeof v === "bigint") return "B" + v; if (typeof v === "number") return Object.is(v, -0) ? "-0" : String(v); if (typeof v !== "object") return String(v);
  if (v instanceof Date) return "D" + v.getTime(); if (v instanceof RegExp) return "R" + v.source + v.flags; if (v instanceof Money) return "$" + v.total(); if (v instanceof URL) return "U" + v.href;
  if (v instanceof Map) return "M{" + [...v].map(([k, x]) => shape(k) + ":" + shape(x)).join() + "}"; if (v instanceof Set) return "S{" + [...v].map(shape).join() + "}"; if (Array.isArray(v)) return "[" + v.map(shape).join() + "]";
  return "{" + Object.keys(v).map((k) => k + ":" + shape(v[k])).join() + "}"; }
let h = 64, bytes = 0, same = 0, metas = 0;
for (let i = 0; i < 12000; i++) {
  const shared = { tag: word(), when: new Date(1700000000000 + i) };
  const v = { id: i, data: gen(3), a: shared, b: [shared, shared], err: i % 9 == 0 ? new Error("boom " + i) : undefined };
  const { json, meta } = SuperJSON.serialize(v); if (meta) metas += Object.keys(meta).length;
  const text = SuperJSON.stringify(v); bytes += text.length; h = hash(h, text.slice(0, 400));
  const back: any = SuperJSON.parse(text), back2: any = SuperJSON.deserialize({ json, meta } as any);
  if (shape(back.data) === shape(v.data) && shape(back2.data) === shape(v.data)) same++; if (back.a === back.b[0] && back.b[0] === back.b[1]) same++; if (i % 9 == 0 && back.err instanceof Error && back.err.message === v.err!.message) same++;
}
console.log("bytes", bytes, "same", same, "metas", metas, "hash", h);
