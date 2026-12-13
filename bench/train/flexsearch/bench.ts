// flexsearch: index generated sentences in an Index (forward tokenizer, context) and a Document index with several fields,
// then search with limits, suggestions, per-field queries and enrichment; update and remove entries in between.
import FlexSearch from "flexsearch";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const vocab = ["search", "index", "running", "runner", "quickly", "database", "engines", "tokenizer", "pipelines", "stemming", "relevance", "scoring", "documents", "queries", "matching", "fuzzy", "wildcard", "boosting", "fields", "inverted", "vector", "similarity", "ranking", "retrieval", "parsing", "lexer", "builder", "performance", "javascript", "library", "browser", "client", "server", "network", "cached", "compression", "analysis"];
function text(n: number): string { let s = ""; for (let i = 0; i < n; i++) s += vocab[rnd(vocab.length)] + " "; return s; }
const fwd = new FlexSearch.Index({ tokenize: "forward", resolution: 9 }), strict = new FlexSearch.Index({ tokenize: "strict", context: { depth: 2, resolution: 5, bidirectional: true } }), full = new FlexSearch.Index({ tokenize: "full", cache: 100 });
const doc = new FlexSearch.Document({ document: { id: "id", index: ["title", "body"], tag: "kind", store: ["title"] }, tokenize: "forward" } as any);
const N = 4000;
for (let i = 0; i < N; i++) { const t = text(4 + rnd(20)); fwd.add(i, t); strict.add(i, t); if (i < 600) full.add(i, t); doc.add({ id: i, title: text(3), body: t, kind: vocab[i % 5] }); }
let h = 89, hits = 0;
for (let i = 0; i < 3000; i++) {
  const a = vocab[rnd(vocab.length)], b = vocab[rnd(vocab.length)];
  const r1 = fwd.search(a.slice(0, 2 + rnd(5)) + " " + b, { limit: 10 + rnd(20), suggest: i % 2 == 0 }) as number[];
  const r2 = strict.search(a + " " + b, 15) as number[], r3 = full.search(a.slice(1, 5), { limit: 8, offset: i % 3 }) as number[];
  hits += r1.length + r2.length + r3.length; h = hash(h, r1.slice(0, 6).join(",") + "|" + r2.slice(0, 6).join(",") + "|" + r3.join(","));
  if (i % 4 == 0) { const rd: any[] = doc.search(a, { index: i % 8 == 0 ? ["title"] : undefined, limit: 5, enrich: true, tag: i % 12 == 0 ? vocab[i % 5] : undefined } as any) as any; for (const f of rd) { hits += f.result.length; h = hash(h, f.field + ":" + f.result.map((x: any) => x.id + (x.doc ? x.doc.title.length : 0)).join(",")); } }
  if (i % 10 == 0) { const id = rnd(N); fwd.update(id, text(6)); strict.remove(id); doc.remove(id); if (i % 20 == 0) doc.add({ id, title: text(2), body: text(9), kind: "new" }); }
}
console.log("hits", hits, "hash", h, fwd.contain(1), strict.contain(1));
