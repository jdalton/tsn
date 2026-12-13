// lunr: build a full-text index over generated documents (stemming, stop words, field boosts), then run generated queries:
// plain terms, field-scoped, wildcards, fuzzy matches, boosts, required / prohibited terms and the programmatic query API.
import lunr from "lunr";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const vocab = ["search", "index", "running", "runner", "quickly", "database", "engines", "tokenizer", "pipelines", "stemming", "relevance", "scoring", "documents", "queries", "matching", "fuzzy", "wildcard", "boosting", "fields", "inverted", "vector", "similarity", "ranking", "retrieval", "parsing", "lexer", "builder", "the", "and", "of", "performance", "javascript", "library", "browser", "client", "server", "network", "cached", "compression", "analysis"];
function text(n: number): string { let s = ""; for (let i = 0; i < n; i++) s += vocab[rnd(vocab.length)] + (rnd(10) == 0 ? ". " : " "); return s; }
const docs: any[] = []; for (let i = 0; i < 1000; i++) docs.push({ id: "d" + i, title: text(3 + rnd(5)), body: text(30 + rnd(120)), tags: vocab[rnd(vocab.length)] + " " + word() });
const idx = lunr(function (this: any) { this.ref("id"); this.field("title", { boost: 5 }); this.field("body"); this.field("tags", { boost: 2 }); this.metadataWhitelist = ["position"]; for (const d of docs) this.add(d, d.id == "d7" ? { boost: 3 } : undefined); });
let h = 88, hits = 0, qs = 0;
function q(): string {
  const a = vocab[rnd(vocab.length)], b = vocab[rnd(vocab.length)], c = vocab[rnd(vocab.length)];
  switch (rnd(8)) { case 0: return a; case 1: return a + " " + b; case 2: return "title:" + a + " " + b; case 3: return a.slice(0, 4) + "*"; case 4: return a + "~1"; case 5: return "+" + a + " -" + b + " " + c; case 6: return a + "^10 " + b + " tags:" + c; default: return "*" + a.slice(2) + " body:" + b + "~2"; }
}
for (let i = 0; i < 250; i++) {
  const s = q(), r = idx.search(s); qs++; hits += r.length;
  h = hash(h, s + ":" + r.length + (r.length ? r[0].ref + r[0].score.toFixed(6) + Object.keys(r[0].matchData.metadata).sort().join(",") : ""));
  for (let k = 1; k < r.length && k < 5; k++) h = hash(h, r[k].ref + r[k].score.toFixed(5));
  if (i % 5 == 0) { const t = vocab[rnd(vocab.length)], r2 = idx.query((qq: any) => { qq.term(lunr.tokenizer(t), { fields: ["title"], boost: 10 }); qq.term(t, { wildcard: lunr.Query.wildcard.TRAILING, usePipeline: false }); qq.term(t, { editDistance: 1, presence: lunr.Query.presence.OPTIONAL }); }); hits += r2.length; h = hash(h, String(r2.length) + (r2.length ? r2[0].ref : "")); }
}
const ser = JSON.stringify(idx), again = lunr.Index.load(JSON.parse(ser));
console.log("queries", qs, "hits", hits, "hash", h, ser.length, again.search("ranking retrieval").length, lunr.stemmer(new lunr.Token("relational", {})).toString(), lunr.tokenizer("Foo-bar BAZ").map((t: any) => t.toString()).join("|"));
