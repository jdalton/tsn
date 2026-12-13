// find / findLast on an array of dynamic values (a union of interfaces with methods, yaml's Array<ScalarTag | CollectionTag>): undefined when not found.
interface ScalarTag {
  tag: string
  format?: string
  resolve(s: string): unknown
}
interface CollTag {
  tag: string
  collection: "map" | "seq"
  format?: string
  make(): unknown[]
}
const tags: (ScalarTag | CollTag)[] = [
  { tag: "int", resolve: s => Number(s) },
  { tag: "int", format: "HEX", resolve: s => parseInt(s, 16) },
  { tag: "seq", collection: "seq", make: () => [] }
]
const match = tags.filter(t => t.tag === "int")
const a = match.find(t => !t.format) ?? match[0]
const b = tags.find(t => t.format === "OCT")
const c = tags.findLast(t => t.tag === "int")
console.log(a.tag, a.format, b === undefined, c?.format, tags.findLastIndex(t => t.tag === "seq"))
