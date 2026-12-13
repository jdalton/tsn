// A generic class erased across the whole family (forEach's callback parameter is written as Store without a type argument, i.e. Store<any>): the iterator class uses the literal type argument
// Producing different things (`Its<T>[K]`, minisearch's TreeIterator), after erasure next() yields a dynamic value, and for...of destructuring must read by that representation
// (previously it read by the externally-visible array and segfaulted); an array of objects handed to an erased class's read-only method (addAll(docs)) is copied into an array of dynamic values
type Entry<T> = [string, T]
type Its<T> = { K: string, E: Entry<T> }
type Kind = 'K' | 'E'
class Iter<T, K extends Kind> implements Iterator<Its<T>[K]> {
  i = 0
  m: Store<T>
  kind: K
  constructor(m: Store<T>, kind: K) { this.m = m; this.kind = kind }
  next(): IteratorResult<Its<T>[K]> {
    if (this.i >= this.m.keys.length) return { done: true, value: undefined }
    const k = this.m.keys[this.i++]
    const v = (this.kind === 'K' ? k : [k, this.m.vals[k]]) as Its<T>[K]
    return { done: false, value: v }
  }
  [Symbol.iterator]() { return this }
}
class Store<T = any> {
  keys: string[] = []
  vals: { [k: string]: T } = {}
  set(k: string, v: T) { this.keys.push(k); this.vals[k] = v; return this }
  entries() { return new Iter(this, 'E' as const) }
  names() { return new Iter(this, 'K' as const) }
  [Symbol.iterator]() { return this.entries() }
  forEach(fn: (k: string, v: T, s: Store) => void) { for (const [k, v] of this) fn(k, v, this) }
  addAll(xs: readonly T[]) { for (const x of xs) this.set(String(this.keys.length), x) }
}
type Doc = { id: number, title: string }
const a = new Store<number>().set("x", 1).set("y", 2)
for (const [k, v] of a) console.log(k, v + 1)
console.log([...a.names()].join(","))
const b = new Store<Doc>()
const docs: Doc[] = [{ id: 1, title: "one" }, { id: 2, title: "two" }]
b.addAll(docs)
b.forEach((k, v) => console.log(k, v.id, v.title))
docs[0].title = "uno"
for (const [k, v] of b) console.log(k, v.title)
