// minisearch's search: results built from a literal whose type is not the open SearchResult type (id: number vs any), stored fields
// merged in with Object.assign, the array sorted and returned as SearchResult[]; then keys added and enumerated.
type SearchResult = { id: any; score: number; terms: string[]; [key: string]: any };
const stored = new Map<number, Record<string, unknown>>([[1, { title: "Moby", year: 1851 }], [2, { title: "Odyssey" }]]);
function search(q: string): SearchResult[] {
  const results = [];
  for (const id of [1, 2, 3]) {
    const result = { id, score: id * (q.length % 3 + 1) * 1.5, terms: [q, "t" + id], match: { [q]: ["title"] } };
    Object.assign(result, stored.get(id));
    results.push(result);
  }
  results.sort((a, b) => b.score - a.score);
  return results;
}
const rs = search("whale");
for (const r of rs) console.log(r.id, r.score, r.terms.join("+"), r.title, r["year"], Object.keys(r).join(","), JSON.stringify(r));
rs[0].seen = true;
console.log(JSON.stringify(rs[0]), "seen" in rs[0], "seen" in rs[1]);
