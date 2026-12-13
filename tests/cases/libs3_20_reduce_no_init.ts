// reduce without an initial value (minisearch's combineResults: results.reduce(combinator))
const xs = [3, 1, 4, 1, 5]
console.log(xs.reduce((a, b) => a + b), xs.reduce((a, b, i) => a * 10 + b + i))
type M = Map<string, number>
const ms: M[] = [new Map([["a", 1]]), new Map([["b", 2]]), new Map([["a", 3]])]
const merge = (a: M, b: M): M => { for (const [k, v] of b) a.set(k, (a.get(k) ?? 0) + v); return a }
const r = ms.reduce(merge) || new Map()
console.log([...r.entries()].map(([k, v]) => k + "=" + v).join(";"))
console.log(["x"].reduce((a, b) => a + b))
