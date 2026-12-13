// new Box()'s T is inferred from a.add({ id: 1 }) (an object literal): each generation pass must get the same type, otherwise the merge of the evolved arrays inside methods won't match
// (minisearch's second instance's autoSuggest)
type Suggestion = { suggestion: string, terms: string[], score: number }
type Scored = { score: number }
const byScore = ({ score: a }: Scored, { score: b }: Scored) => b - a
class Box<T = any> {
  items: T[] = []
  add(x: T) { this.items.push(x) }
  suggest(words: string[]): Suggestion[] {
    const m: Map<string, Omit<Suggestion, 'suggestion'> & { count: number }> = new Map()
    for (const w of words) {
      const s = m.get(w)
      if (s != null) { s.score += 1; s.count += 1 } else m.set(w, { score: 1, terms: [w], count: 1 })
    }
    const results = []
    for (const [suggestion, { score, terms, count }] of m) {
      results.push({ suggestion, terms, score: score / count })
    }
    results.sort(byScore)
    return results
  }
}
const a = new Box(); a.add({ id: 1 })
console.log(JSON.stringify(a.suggest(["x", "y", "x", "z", "z", "z"])), a.items.length)
