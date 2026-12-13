// js-search: build prefix / exact-word indexes with TF-IDF ranking over generated documents and query them.
import * as JsSearchNs from "js-search";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const JsSearch: any = (JsSearchNs as any).Search ? JsSearchNs : (JsSearchNs as any).default;
const eng = ["running", "runner", "jumps", "jumping", "quickly", "database", "databases", "searching", "searched", "indexes", "indexing", "connection", "connected", "national", "nationality", "happiness", "happy", "argued", "arguing", "relational", "conditional", "generously", "organization", "organizer"];
const docs: any[] = []; for (let i = 0; i < 1500; i++) docs.push({ id: i, title: Array.from({ length: 2 + rnd(3) }, () => word()).join(" ") + " " + eng[rnd(eng.length)], body: Array.from({ length: 20 + rnd(40) }, () => rnd(3) == 0 ? eng[rnd(eng.length)] : word()).join(" "), tag: word() });
const js = new JsSearch.Search("id"); js.indexStrategy = new JsSearch.PrefixIndexStrategy(); js.searchIndex = new JsSearch.TfIdfSearchIndex("id"); js.addIndex("title"); js.addIndex("body"); js.addDocuments(docs);
const js2 = new JsSearch.Search("id"); js2.tokenizer = new JsSearch.StopWordsTokenizer(new JsSearch.SimpleTokenizer()); js2.indexStrategy = new JsSearch.ExactWordIndexStrategy(); js2.searchIndex = new JsSearch.UnorderedSearchIndex(); js2.addIndex("tag"); js2.addIndex("title"); js2.addDocuments(docs);
const titles = docs.map(d => d.title);
let h = 225, hits = 0;
for (let i = 0; i < 700; i++) {
  const q = (rnd(2) ? eng[rnd(eng.length)] : word()) + (rnd(3) == 0 ? " " + word() : "");
  const r2 = js.search(q), r3 = js2.search(q.split(" ")[0]);
  let s = "" + r2.length + ":" + r2.slice(0, 5).map((d: any) => d.id).join(",") + "|" + r3.length;
  hits += r2.length + r3.length; h = hash(h, s);
}
console.log("hits", hits, "hash", h);
