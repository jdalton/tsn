// dot-prop + object-path + flat + dset + dlv + klona + rfdc + deep-object-diff: read / write / delete deep paths in generated
// objects, flatten and unflatten them, deep-clone with several cloners and diff the clones after edits.
import { getProperty, setProperty, hasProperty, deleteProperty, deepKeys, escapePath } from "dot-prop";
import objectPath from "object-path";
import { flatten, unflatten } from "flat";
import { dset } from "dset";
import dlv from "dlv";
import { klona } from "klona/full";
import rfdc from "rfdc";
import { diff, addedDiff, deletedDiff, updatedDiff, detailedDiff } from "deep-object-diff";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const clone = rfdc({ proto: false, circles: false });
function val(d: number): any { switch (rnd(d > 3 ? 5 : 8)) { case 0: return rnd(100000); case 1: return word(); case 2: return rnd(2) == 0; case 3: return null; case 4: return new Date(Date.UTC(2020, rnd(12), 1 + rnd(28))); case 5: { const a: any[] = []; const n = rnd(5); for (let i = 0; i < n; i++) a.push(val(d + 1)); return a; } default: { const o: any = {}; const n = 1 + rnd(5); for (let i = 0; i < n; i++) o[word()] = val(d + 1); return o; } } }
function paths(o: any, pre: string, out: string[]): void { if (o && typeof o === "object" && !(o instanceof Date)) for (const k of Object.keys(o)) { const p = pre ? pre + "." + k : k; out.push(p); paths(o[k], p, out); } }
let h = 155, acc = 0, same = 0;
for (let i = 0; i < 2500; i++) {
  const o: any = { id: i, cfg: val(0), list: [val(1), val(1), val(2)], meta: { tags: [word(), word()], "dotted.key": rnd(9), deep: { a: { b: { c: val(2) } } } } };
  const ps: string[] = []; paths(o, "", ps); const p = ps[rnd(ps.length)], q = ps[rnd(ps.length)];
  const a = getProperty(o, p), b = objectPath.get(o, p), c = dlv(o, p, "dflt"); if (JSON.stringify(a) === JSON.stringify(b)) same++; if (c !== "dflt" || a === undefined) same++;
  const k1 = klona(o), k2 = clone(o), k3 = structuredClone(o);
  setProperty(k1, "meta.deep.added" + (i % 4) + ".x", q); objectPath.set(k2, ["meta", "deep", "added" + (i % 4), "x", 0], q); dset(k3, "meta.deep.a.b.new" + (i % 3), [i]); objectPath.push(k2, "list", word()); objectPath.insert(k2, "meta.tags", "first", 0); deleteProperty(k1, p); objectPath.del(k2, "meta.deep.a"); objectPath.empty(k3, "list");
  acc += (hasProperty(k1, p) ? 1 : 0) + (objectPath.has(k2, "meta.deep.a.b") ? 1 : 0) + deepKeys(o).length + (objectPath.coalesce(k3, ["nope", "meta.tags.1", "id"], "none") ? 1 : 0) + (objectPath.ensureExists(k3, "meta.count", 5) ?? 0);
  const f = flatten(o, { safe: i % 2 == 0, maxDepth: i % 5 == 0 ? 2 : undefined, delimiter: i % 3 == 0 ? "/" : "." } as any) as any, u = unflatten(f, { delimiter: i % 3 == 0 ? "/" : ".", object: i % 4 == 0 } as any);
  const d1 = diff(o, k1) as any, d2 = detailedDiff(o, k2) as any;
  h = hash(h, p + "|" + JSON.stringify(a ?? null).slice(0, 80) + "|" + Object.keys(f).length + "|" + JSON.stringify(u).length + "|" + JSON.stringify(d1).slice(0, 200) + "|" + Object.keys(d2.added).length + Object.keys(d2.deleted).length + Object.keys(d2.updated).length + "|" + Object.keys(addedDiff(o, k3)).join() + Object.keys(deletedDiff(o, k1)).join() + Object.keys(updatedDiff(k1, k2)).length + escapePath("a.b[0]") + (k1.cfg instanceof Object) + (k2.list.length));
}
console.log("acc", acc, "same", same, "hash", h);
