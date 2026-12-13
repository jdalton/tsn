// A flatMap callback that doesn't necessarily return an array (minisearch's tokenize(q).flatMap(t => processTerm(t))): non-arrays are put in as-is
const proc = (t: string): string | string[] | null | undefined | false =>
  t === "skip" ? null : t === "two" ? ["t", "w"] : t === "no" ? false : t.toLowerCase()
const terms = "Hello skip two World no".split(" ").flatMap((term: string) => proc(term)).filter((t) => !!t) as string[]
console.log(terms.join(","), terms.length)
console.log([1, 2].flatMap(x => [x, x * 10]).join(","))
