// [Symbol.iterator]() returns an instance of a class with next() written
class Rng implements Iterator<number> {
  i: number
  hi: number
  constructor(lo: number, hi: number) { this.i = lo; this.hi = hi }
  next(): IteratorResult<number> {
    if (this.i >= this.hi) return { done: true, value: undefined }
    return { done: false, value: this.i++ }
  }
  [Symbol.iterator]() { return this }
}
class Bag<T> {
  items: T[] = []
  add(x: T): this { this.items.push(x); return this }
  entries(): Pairs<T> { return new Pairs(this.items) }
  [Symbol.iterator]() { return this.entries() }
}
class Pairs<T> implements Iterator<[number, T]> {
  k = 0
  xs: T[]
  constructor(xs: T[]) { this.xs = xs }
  next(): IteratorResult<[number, T]> {
    if (this.k >= this.xs.length) return { done: true, value: undefined }
    const i = this.k++
    return { done: false, value: [i, this.xs[i]] }
  }
  [Symbol.iterator]() { return this }
}
for (const x of new Rng(1, 4)) console.log(x)
console.log([...new Rng(0, 3)].join())
const r = new Rng(5, 8)
r.next()
console.log(Array.from(r).join())
const b = new Bag<string>().add("a").add("b")
for (const [i, s] of b) console.log(i, s)
const e = b.entries()
const nv = e.next()
if (!nv.done) console.log(nv.value[1])
console.log(new Rng(3, 9).next().value)
for (const [i, s] of e) console.log("rest", i, s)
