// @orama/orama: an in-memory full-text search engine — build an index over generated documents (strings, numbers,
// booleans, enums), then run term, prefix, typo-tolerant, filtered, faceted, sorted and grouped searches, updates and
// removals. Ids are given, and the elapsed-time field of a result is not printed.
import { create, insert, insertMultiple, search, remove, update, count, getByID } from "@orama/orama";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const cats = ["tools", "garden", "kitchen", "audio", "books"], sentence = (n: number) => Array.from({ length: n }, word).join(" ");
let h = 302, hits = 0;
for (let round = 0; round < 2; round++) {
  const db: any = create({ schema: { title: "string", body: "string", price: "number", stock: "boolean", cat: "enum", kind: "string", tags: "string[]", meta: { rating: "number" } } as any });
  const docs = Array.from({ length: 1400 }, (_, i) => ({ id: "d" + round + "-" + i, title: sentence(3), body: sentence(18 + rnd(20)), price: rnd(50000) / 100, stock: rnd(2) == 0, cat: cats[rnd(cats.length)], kind: ["new", "used", "refurbished"][rnd(3)], tags: [word(), word()], meta: { rating: rnd(50) / 10 } }));
  insertMultiple(db, docs.slice(0, 1200)); for (const d of docs.slice(1200)) insert(db, d);
  for (let q = 0; q < 420; q++) {
    const k = q % 7, term = k == 3 ? word().slice(0, 3) : k == 4 ? word().replace(/[aeiou]/, "x") : word() + (k == 5 ? " " + word() : "");
    const r: any = search(db, { term, limit: 5 + q % 5, offset: q % 3, ...(k == 1 ? { properties: ["title"], boost: { title: 2 } } : {}), ...(k == 2 ? { where: { price: { between: [50, 300] }, stock: true, cat: { in: ["tools", "audio"] } } } : {}), ...(k == 4 ? { tolerance: 1 } : {}), ...(k == 5 ? { facets: { cat: {}, price: { ranges: [{ from: 0, to: 100 }, { from: 100, to: 500 }] }, stock: { true: true, false: true } } } : {}), ...(k == 6 ? { sortBy: { property: "price", order: q % 2 ? "ASC" : "DESC" } } : {}), ...(k == 0 ? { groupBy: { properties: ["kind"], maxResult: 2 }, threshold: 0.5 } : {}), ...(k == 3 ? { exact: false, where: { "meta.rating": { gte: 2.5 } } } : {}) } as any);
    hits += r.count; let s = term + ":" + r.count + ":" + r.hits.map((x: any) => x.id + "/" + x.score.toFixed(4)).join(",") + (r.facets ? ":" + JSON.stringify(r.facets) : "") + (r.groups ? ":" + r.groups.map((g: any) => g.values.join("") + g.result.length).join(",") : ""); h = hash(h, s);
    if (q % 20 == 0) { const id = docs[rnd(1200)].id; if (getByID(db, id)) { if (q % 40 == 0) remove(db, id); else update(db, id, { id, title: sentence(2), body: sentence(10), price: 1, stock: true, cat: "books", kind: "used", tags: [], meta: { rating: 5 } } as any); } }
  }
  h = hash(h, "count " + count(db));
}
console.log("hits", hits, "hash", h);
