// Members not supported yet ([Symbol.toStringTag]) are simply not generated; generator methods, [Symbol.iterator]() and the remaining members work as usual
class Bag {
  #items: number[] = []
  add(x: number) { this.#items.push(x); return this }
  *#each() { for (const x of this.#items) yield x }
  *values() { yield* this.#each() }
  sum() { let s = 0; for (const x of this.#each()) s += x; return s }
  get size() { return this.#items.length }
  [Symbol.iterator]() { return this.values() }
  get [Symbol.toStringTag]() { return 'Bag' }
}
const b = new Bag().add(1).add(2)
console.log(b.size, b.sum(), [...b].join(','))
for (const x of b) console.log(x)
