// minisearch's search: a result built from a literal, Object.assign adding stored fields, put into an evolved array, returned as SearchResult[]; sort's comparison function parameter is a different object type
type R = { id: any, score: number, terms: string[], [key: string]: any }
const stored = new Map<number, Record<string, unknown>>()
stored.set(1, { title: "Moby", year: 1851 })
function search(filter?: (r: R) => boolean): R[] {
  const results = []
  for (const k of [1, 2]) {
    const result = { id: k, score: k * 1.5, terms: ["a", "b"] }
    Object.assign(result, stored.get(k))
    if (filter == null || filter(result)) results.push(result)
  }
  results.sort(byScore)
  return results
}
for (const r of search()) console.log(r.id, r.score, r.terms.length, r.title, r["year"])
console.log(search(r => r.id === 1).length)
console.log(JSON.stringify(search()))
function byScore(a: R, b: R): number { return b.score - a.score }
type Scored = { score: number }
const byScore2 = ({ score: a }: Scored, { score: b }: Scored) => a - b
function s2(): R[] {
  const results = []
  for (const k of [2, 1, 3]) {
    const result = { id: k, score: k, terms: [] as string[] }
    Object.assign(result, stored.get(k))
    results.push(result)
  }
  results.sort(byScore2)
  return results
}
console.log(s2().map(r => r.id).join(","))
