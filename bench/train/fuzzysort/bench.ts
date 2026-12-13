// fuzzysort: fuzzy search of generated file paths and records: prepared targets, single and multi-key searches, thresholds,
// limits and highlighting of the matches.
import fuzzysort from "fuzzysort";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const dirs = ["src", "lib", "test", "docs", "components", "utils", "core", "api", "models", "views", "services"], exts = ["ts", "tsx", "js", "json", "md", "css", "test.ts"];
function path(): string { let p = ""; const d = 1 + rnd(4); for (let i = 0; i < d; i++) p += dirs[rnd(dirs.length)] + "/"; return p + word() + (rnd(2) == 0 ? word()[0].toUpperCase() + word().slice(1) : "") + "." + exts[rnd(exts.length)]; }
const paths: string[] = []; for (let i = 0; i < 6000; i++) paths.push(path());
const prepared = paths.map((p) => fuzzysort.prepare(p));
const recs: { title: string; desc: string; id: number }[] = []; for (let i = 0; i < 3000; i++) recs.push({ id: i, title: word() + " " + word(), desc: word() + " " + word() + " " + word() + " " + path() });
function query(): string { const w = word(); const k = rnd(5); return k == 0 ? w.slice(0, 3) : k == 1 ? w[0] + w.slice(2, 4) + rnd(9) % 2 : k == 2 ? dirs[rnd(dirs.length)].slice(0, 2) + w.slice(0, 2) : k == 3 ? w.slice(1) + "ts" : w.slice(0, 2) + " " + word().slice(0, 2); }
let h = 58, hits = 0, scoreSum = 0;
for (let i = 0; i < 400; i++) {
  const q = query();
  const r = fuzzysort.go(q, prepared, { limit: 25, threshold: i % 3 == 0 ? 0.3 : 0 });
  hits += r.length + r.total; for (const x of r) scoreSum += x.score;
  if (r.length) h = hash(h, r[0].target + "|" + r[0].highlight("<b>", "</b>") + "|" + r[r.length - 1].indexes.length);
  const k = fuzzysort.go(q, recs, { keys: ["title", "desc"], limit: 10, scoreFn: i % 2 == 0 ? undefined : (a: any) => Math.max(a[0].score, a[1].score * 0.8) });
  hits += k.length; if (k.length) h = hash(h, k[0].obj.id + ":" + (k[0][0].target || k[0][1].target).length + ":" + Math.round(k[0].score * 1000));
  const one = fuzzysort.single(q, paths[i]); if (one) { hits++; scoreSum += one.score; }
  if (i % 50 == 0) h = hash(h, String(fuzzysort.go("", recs, { key: "title", all: true, limit: 3 }).length));
}
console.log("hits", hits, "score", Math.round(scoreSum * 1000) / 1000, "hash", h);
