// minisearch's QueryCombination = SearchOptions & { queries: Query[] }: recursively through an object-type intersection
type Opts = { prefix?: boolean, combineWith?: string }
type Comb = Opts & { queries: Q[] }
type Q = Comb | string
function run(q: Q, depth: number): string {
  if (typeof q === "string") return "  ".repeat(depth) + q
  const parts = q.queries.map(s => run(s, depth + 1))
  return "  ".repeat(depth) + (q.combineWith ?? "OR") + (q.prefix ? "*" : "") + "\n" + parts.join("\n")
}
console.log(run({ combineWith: "AND", queries: ["a", { prefix: true, queries: ["b", "c"] }] }, 0))
console.log(run("x", 0))
