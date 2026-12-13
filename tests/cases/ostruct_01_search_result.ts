// An object type with declared fields plus an index signature (minisearch's SearchResult): the declared fields are a struct, the other
// keys (stored fields merged in with Object.assign) live next to it, in insertion order after the declared ones.
type SearchResult = { id: number; score: number; terms: string[]; [key: string]: any };
const stored: Record<string, unknown>[] = [{ title: "a", year: 1999 }, { title: "b" }];
const results: SearchResult[] = [];
for (let i = 0; i < 2; i++) {
  const result = { id: i, score: i * 1.5, terms: ["t" + i] };
  Object.assign(result, stored[i]);
  results.push(result);
}
results.sort((a, b) => b.score - a.score);
for (const r of results) {
  console.log(r.id, r.score, r.terms.join(","), r.title, r["year"], Object.keys(r).join(","), JSON.stringify(r));
}
const k = "score";
console.log(results[0][k], results[1].missing === undefined);
results[0].extra = true;
console.log(JSON.stringify(results[0]));
