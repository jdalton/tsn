// fast-json-patch + jsondiffpatch + microdiff: generate pairs of JSON documents (a document and an edited copy), compute
// RFC 6902 patches / deltas / diffs, apply them, verify the result, invert and unpatch, and validate broken patches.
import jsonpatch from "fast-json-patch";
import * as jdp from "jsondiffpatch";
import diff from "microdiff";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function val(d: number): any {
  switch (rnd(d > 3 ? 4 : 7)) {
    case 0: return rnd(100000);
    case 1: return word() + " " + word();
    case 2: return rnd(2) == 0;
    case 3: return null;
    case 4: { const a: any[] = []; const n = rnd(7); for (let i = 0; i < n; i++) a.push(val(d + 1)); return a; }
    default: { const o: any = {}; const n = 1 + rnd(6); for (let i = 0; i < n; i++) o[word() + (i % 3 ? "" : "/" + i)] = val(d + 1); return o; }
  }
}
function edit(x: any, d: number): any {
  if (Array.isArray(x)) { const a = x.map(v => rnd(4) == 0 ? edit(v, d + 1) : v); if (rnd(3) == 0 && a.length) a.splice(rnd(a.length), 1); if (rnd(3) == 0) a.splice(rnd(a.length + 1), 0, val(d + 1)); if (rnd(6) == 0 && a.length > 1) a.push(a.shift()); return a; }
  if (x && typeof x === "object") { const o: any = {}; for (const k of Object.keys(x)) { if (rnd(8) == 0) continue; o[k] = rnd(3) == 0 ? edit(x[k], d + 1) : x[k]; } if (rnd(4) == 0) o["new~" + word()] = val(d + 1); return o; }
  return rnd(2) == 0 ? val(4) : x;
}
function doc(): any { const o: any = { id: rnd(1e6), items: [] as any[] }; const n = 3 + rnd(10); for (let i = 0; i < n; i++) o.items.push({ id: i, name: word(), data: val(1) }); o.meta = val(0); return o; }
const differ = jdp.create({ objectHash: (o: any, i?: number) => (o && o.id !== undefined ? "id" + o.id : "$$" + i), arrays: { detectMove: true } });
let h = 90, ops = 0, ok = 0, errs = 0, changes = 0;
for (let i = 0; i < 2500; i++) {
  const a = doc(), b = edit(a, 0), sb = JSON.stringify(b);
  const patch = jsonpatch.compare(a, b); ops += patch.length;
  const res = jsonpatch.applyPatch(jsonpatch.deepClone(a), patch, true).newDocument; if (JSON.stringify(res) === sb) ok++;
  for (let k = 0; k < patch.length; k += 3) h = hash(h, patch[k].op + patch[k].path);
  const delta = differ.diff(a, b);
  if (delta) { const c = differ.patch(jdp.clone(a) as any, delta); if (JSON.stringify(c) === sb) ok++; const back = differ.unpatch(jdp.clone(b) as any, delta); if (JSON.stringify(back) === JSON.stringify(a)) ok++; h = hash(h, JSON.stringify(delta).length + ":" + JSON.stringify(differ.reverse(delta)).length); }
  const md = diff(a, b); changes += md.length; for (let k = 0; k < md.length; k += 2) h = hash(h, md[k].type + md[k].path.join("."));
  if (i % 4 == 0) { const obs = jsonpatch.observe<any>(a); a.items.push({ id: 99, name: "x" }); a.meta = i; delete a.id; const gen = jsonpatch.generate(obs); ops += gen.length; h = hash(h, JSON.stringify(gen).length + jsonpatch.getValueByPointer(a, "/items/0/name")); jsonpatch.unobserve(a, obs); }
  if (i % 7 == 0) { const e = jsonpatch.validate([{ op: "replace", path: "/nope/deeper", value: 1 }, { op: "bogus", path: "/id" } as any], b); if (e) { errs++; h = hash(h, e.name + e.index); } try { jsonpatch.applyOperation(b, { op: "test", path: "/id", value: -1 }); } catch (x: any) { errs++; h = hash(h, x.name); } }
}
console.log("ops", ops, "ok", ok, "errors", errs, "changes", changes, "hash", h, jsonpatch.escapePathComponent("a/b~c"));
