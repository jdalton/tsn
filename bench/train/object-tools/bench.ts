// object-hash + deepmerge + fast-deep-equal: content hashes, deep merges and structural comparison of generated
// configuration trees (nested objects, arrays, dates, sets, maps, typed arrays), as a config / cache layer would do.
import hash_ from "object-hash";
import deepmerge from "deepmerge";
import equal from "fast-deep-equal";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function gen(d: number): any {
  switch (rnd(d <= 0 ? 5 : 9)) {
    case 0: return rnd(1000);
    case 1: return word();
    case 2: return rnd(2) == 0;
    case 3: return rnd(3) == 0 ? null : rnd(1000) / 8;
    case 4: return new Date(1700000000000 + rnd(1000) * 86400000);
    case 5: { const a: any[] = []; const n = rnd(5); for (let i = 0; i < n; i++) a.push(gen(d - 1)); return a; }
    case 6: return rnd(2) == 0 ? new Set([word(), word(), rnd(5)]) : new Map<string, any>([[word(), rnd(9)], [word(), gen(0)]]);
    default: { const o: any = {}; const n = 1 + rnd(5); for (let i = 0; i < n; i++) o[word()] = gen(d - 1); return o; }
  }
}
function plain(d: number): any { const o: any = {}; const n = 2 + rnd(4); for (let i = 0; i < n; i++) { const k = word(); o[k] = d > 0 && rnd(2) == 0 ? plain(d - 1) : rnd(3) == 0 ? [word(), rnd(9), { [word()]: rnd(9) }] : rnd(2) == 0 ? word() : rnd(100); } return o; }
let h = 63, eq = 0, keys = 0;
const overwrite = (_d: any[], s: any[]) => s, byIndex = (t: any[], s: any[], o: any) => { const out = t.slice(); s.forEach((it, i) => { out[i] = typeof out[i] === "undefined" ? it : o.isMergeableObject(it) && o.isMergeableObject(out[i]) ? deepmerge(out[i], it, o) : it; }); return out; };
const seen = new Map<string, number>();
for (let i = 0; i < 3000; i++) {
  const a = gen(3), b = i % 3 == 0 ? a : gen(3);
  const ha = hash_(a), hb = hash_(b, { algorithm: i % 2 == 0 ? "md5" : "sha1", unorderedArrays: i % 4 == 0, unorderedSets: true, respectType: i % 8 != 0 });
  seen.set(ha, (seen.get(ha) ?? 0) + 1); h = hash(h, ha.slice(0, 8) + hb.slice(0, 8) + hash_.keys(a).slice(0, 4) + hash_.MD5({ i: i % 50, w: word() }).slice(0, 4));
  if (equal(a, b)) eq++; if (equal({ x: a, y: [b] }, { x: a, y: [b] })) eq++; if (equal(a, JSON.parse(JSON.stringify(a)))) eq += 4;
  const p = plain(3), q = plain(3), r = plain(2);
  const m1 = deepmerge(p, q), m2 = deepmerge.all([p, q, r], { arrayMerge: i % 2 == 0 ? overwrite : byIndex }), m3 = deepmerge(p, q, { clone: false, customMerge: (k: string) => (k === "alpha" ? (x: any, y: any) => [x, y] : undefined) });
  keys += Object.keys(m1).length + Object.keys(m2).length + Object.keys(m3).length; if (equal(deepmerge(p, {}), p)) eq++; if (equal(m1, deepmerge(m1, q))) eq += 8;
  if (i % 4 == 0) h = hash(h, JSON.stringify(m2).slice(0, 300));
}
console.log("eq", eq, "keys", keys, "distinct", seen.size, "hash", h);
