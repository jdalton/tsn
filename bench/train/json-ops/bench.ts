// deep-diff + rfc6902 + json-pointer: structural diffs of generated documents and their application / reversal, JSON
// Patch creation and application, JSON Pointer get / set / walk. (With json-stable-stringify for the canonical text
// instead of the local `stable`: ../_fail/json-stable-stringify.)
import deepDiffNs from "deep-diff";
import * as rfc6902Ns from "rfc6902";
import pointerNs from "json-pointer";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const DD: any = (deepDiffNs as any).diff ? deepDiffNs : (deepDiffNs as any).default, rfc: any = (rfc6902Ns as any).createPatch ? rfc6902Ns : (rfc6902Ns as any).default, pointer: any = (pointerNs as any).get ? pointerNs : (pointerNs as any).default;
const stable = (v: any, _o?: any): string => v === null || typeof v != "object" ? JSON.stringify(v) : Array.isArray(v) ? "[" + v.map(x => stable(x === undefined ? null : x)).join(",") + "]" : "{" + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ":" + stable(v[k])).join(",") + "}";
function doc(d: number): any { const o: any = {}; const n = 2 + rnd(5); for (let i = 0; i < n; i++) { const k = word() + (rnd(3) ? "" : "/" + rnd(9)), t = rnd(d > 2 ? 4 : 7); o[k] = t == 0 ? rnd(1000) : t == 1 ? word() : t == 2 ? rnd(2) == 0 : t == 3 ? null : t == 4 ? Array.from({ length: rnd(5) }, () => rnd(3) ? rnd(100) : { id: rnd(9), w: word() }) : doc(d + 1); } return o; }
function mutate(o: any, d: number): any { if (Array.isArray(o)) { const a = o.map(x => typeof x == "object" && x ? mutate(x, d + 1) : x); if (rnd(3) == 0) a.push(rnd(100)); if (rnd(4) == 0 && a.length) a.splice(rnd(a.length), 1); return a; } const r: any = {}; for (const k of Object.keys(o)) { const c = rnd(8); if (c == 0) continue; r[k] = c == 1 ? word() : typeof o[k] == "object" && o[k] ? mutate(o[k], d + 1) : c == 2 ? rnd(1000) : o[k]; } if (rnd(3) == 0) r[word() + "_new"] = d < 2 ? doc(3) : rnd(9); return r; }
let h = 259, ops = 0, okc = 0;
for (let i = 0; i < 2200; i++) {
  const a = doc(0), b = mutate(a, 0), ca = JSON.parse(JSON.stringify(a)), sb = stable(b);
  const dd = DD.diff(a, b) || []; ops += dd.length; const t1 = JSON.parse(JSON.stringify(a)); for (const c of dd) DD.applyChange(t1, b, c); if (stable(t1) === sb) okc++; const t2 = JSON.parse(JSON.stringify(b)); for (const c of dd) DD.revertChange(t2, a, c);
  const patch = rfc.createPatch(a, b); ops += patch.length; const t3 = JSON.parse(JSON.stringify(a)), res = rfc.applyPatch(t3, patch); if (stable(t3) === sb) okc++; const tests = rfc.createTests(a, patch.filter((p: any) => p.op != "add").slice(0, 3)), bad = rfc.applyPatch(JSON.parse(JSON.stringify(a)), [{ op: "test", path: "/nope", value: 1 }, { op: "remove", path: "/missing/x" }]);
  const dict = pointer.dict(b), paths = Object.keys(dict); let ps = ""; pointer.walk(b, (v: any, p: string) => { if (typeof v == "number") ps += p.length; }); const p0 = paths[rnd(paths.length)] ?? ""; const got = p0 ? pointer.get(b, p0) : null; pointer.set(ca, "/x/y/0/z~1w", i); const has = pointer.has(ca, "/x/y/0") && !pointer.has(ca, "/x/q"); pointer.remove(ca, "/x/y/0/z~1w");
  h = hash(h, dd.length + ":" + dd.map((c: any) => c.kind + (c.path || []).length).join("") + ":" + stable(t2).length + ":" + patch.map((p: any) => p.op[0] + p.path.length).join("") + ":" + res.filter((r: any) => r === null).length + ":" + tests.length + ":" + bad.map((e: any) => e ? e.name : "ok").join(",") + ":" + paths.length + ":" + ps.length + ":" + JSON.stringify(got ?? null).length + ":" + has + ":" + pointer.compile(pointer.parse(p0 || "/a~1b/c~0d")) + ":" + sb.length + ":" + stable(b, { space: 1, cmp: (x: any, y: any) => (x.key < y.key ? 1 : -1) }).length);
}
console.log("ops", ops, "ok", okc, "hash", h);
