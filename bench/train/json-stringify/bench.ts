// fast-json-stable-stringify + safe-stable-stringify + json-bigint + lossless-json + devalue + flatted: serialise generated
// values deterministically (sorted keys, cycles, big integers, Maps / Sets / Dates / repeated references) and parse them back.
import stable from "fast-json-stable-stringify";
import safeStable, { configure } from "safe-stable-stringify";
import JSONbigPkg from "json-bigint";
import { parse as llParse, stringify as llStringify, LosslessNumber, isSafeNumber } from "lossless-json";
import * as devalue from "devalue";
import * as flatted from "flatted";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const JSONbig = (JSONbigPkg as any)({ useNativeBigInt: true }), JSONbn = (JSONbigPkg as any)({ storeAsString: true });
const strict = configure({ deterministic: true, circularValue: "[Circular]", maximumDepth: 6, maximumBreadth: 20, bigint: true });
function val(d: number): any { switch (rnd(d > 3 ? 5 : 8)) { case 0: return rnd(100000) - 5000; case 1: return word() + " \"" + word() + "\"\n"; case 2: return rnd(2) == 0; case 3: return null; case 4: return rnd(1000000) / 1024; case 5: { const a: any[] = []; const n = rnd(6); for (let i = 0; i < n; i++) a.push(val(d + 1)); return a; } default: { const o: any = {}; const n = 1 + rnd(6); for (let i = 0; i < n; i++) o[word() + rnd(9)] = val(d + 1); return o; } } }
let h = 156, bytes = 0, same = 0;
for (let i = 0; i < 4000; i++) {
  const v = { id: i, body: val(0), list: [val(1), val(1)] };
  const a = stable(v), b = safeStable(v)!, c = stable(v, { cmp: (x: any, y: any) => (x.key < y.key ? 1 : -1) }); if (a === b) same++; bytes += a.length + c.length; h = hash(hash(h, a), c.slice(0, 200));
  const cyc: any = { name: word(), child: { v: val(2) }, when: new Date(Date.UTC(2020, i % 12, 1 + (i % 28))) }; cyc.child.parent = cyc; cyc.self = cyc; cyc.twice = cyc.child;
  const s1 = strict({ wrap: cyc, big: BigInt(i) * BigInt("123456789012345678") })!, fl = flatted.stringify(cyc), back = flatted.parse(fl); if (back.child.parent === back && back.twice === back.child) same++;
  const dv = devalue.stringify({ ...cyc, set: new Set([1, word(), cyc.child]), map: new Map<any, any>([[1, cyc], ["k", [undefined, NaN, -0]]]), re: /a+b/gi, nested: v }), dback = devalue.parse(dv); if (dback.self === dback && dback.map.get(1) === dback && dback.when.getTime() === cyc.when.getTime() && dback.set.has(dback.child)) same++;
  const un = devalue.uneval({ a: [1, cyc.when, new Set([i])], b: BigInt(i), c: v.list });
  bytes += s1.length + fl.length + dv.length + un.length; h = hash(hash(hash(hash(h, s1), fl), dv), un);
  const text = "{\"small\": " + i + ", \"huge\": " + (rnd(9) + 1) + "23456789012345678901234567890, \"dec\": 0." + rnd(9) + "25, \"exp\": 1.5e+" + rnd(200) + ", \"arr\": [9007199254740993, -9007199254740993, 1" + rnd(1e6) + "]}";
  const j1 = JSONbig.parse(text), j2 = JSONbn.parse(text), l = llParse(text) as any, l2 = llParse(text, null, (s: string) => (isSafeNumber(s) ? parseFloat(s) : BigInt(s.includes(".") || s.includes("e") ? "0" : s)));
  h = hash(h, JSONbig.stringify(j1) + "|" + typeof j1.huge + typeof j2.huge + j2.arr[0] + "|" + llStringify(l) + "|" + (l.huge instanceof LosslessNumber) + l.dec.toString() + "|" + typeof (l2 as any).arr[0] + llStringify({ n: new LosslessNumber("1e999"), d: new Date(Date.UTC(2021, 0, 1)), b: BigInt(i) }, null, 1));
}
console.log("bytes", bytes, "same", same, "hash", h);
