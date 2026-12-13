// const createMap = () => new Map() is only passed where () => FieldData is expected (minisearch's _index.fetch(term, createMap)): built by that type, no longer copied into a read-only one
type Freqs = Map<number, number>
type FieldData = Map<number, Freqs>
class Store<T> {
  private m = new Map<string, T>()
  fetch(key: string, initial: () => T): T {
    let v = this.m.get(key)
    if (v === undefined) { v = initial(); this.m.set(key, v) }
    return v
  }
  get(key: string): T | undefined { return this.m.get(key) }
}
const createMap = () => new Map()
const idx = new Store<FieldData>()
function addTerm(field: number, doc: number, term: string) {
  const data = idx.fetch(term, createMap)
  let fi = data.get(field)
  if (fi == null) { fi = new Map(); fi.set(doc, 1); data.set(field, fi) }
  else fi.set(doc, (fi.get(doc) || 0) + 1)
}
addTerm(0, 1, "a"); addTerm(0, 1, "a"); addTerm(1, 2, "a"); addTerm(0, 3, "b")
for (const t of ["a", "b"]) {
  const d = idx.get(t)!
  console.log(t, [...d.entries()].map(([f, m]) => f + ":" + [...m.entries()].map(([k, v]) => k + "=" + v).join("/")).join(" "))
}
