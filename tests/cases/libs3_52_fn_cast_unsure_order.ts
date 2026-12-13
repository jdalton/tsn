// A comparison function written for one object type is used, via `as unknown as`, as a comparison function for another object type (fuse.js's sortFn -> Comparator):
// The argument is converted to another struct via a dynamic value; the optional field score of the original type is added only later, so the key order is not known at compile time.
// As long as the converted object is not later output as JSON, it should not stop.
interface Internal { item: any; idx: number; score?: number; matches: string[] }
type Arg = { idx: number; item: any; score: number; matches?: string[] }
type Cmp = (a: Internal, b: Internal) => number
const sortFn = (a: Arg, b: Arg): number => (a.score === b.score ? a.idx - b.idx : a.score - b.score)
const cmp = sortFn as unknown as Cmp
const rs: Internal[] = []
const words = ["pear", "fig", "apple", "kiwi"]
for (let i = 0; i < words.length; i++) {
  const r: Internal = { item: words[i], idx: i, matches: [words[i]] }
  r.score = words[i].length % 3
  rs.push(r)
}
rs.sort(cmp)
console.log(rs.map((r) => r.item + ":" + r.score).join(" "))
const d: any = { a: 1, b: [2, 3] }
console.log(JSON.stringify(d))
const one: Arg = { idx: 9, item: "z", score: 0.5 }
const z: any = one
console.log(JSON.stringify(z))
