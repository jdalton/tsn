// expect-error: error[TSN2002]: member tag of class Bag uses this[Symbol.toStringTag], while class Bag member [Symbol.toStringTag]: computed member names ([expression]) are not supported yet (only fields keyed by symbol constants are supported)
// A member not supported yet (here get [Symbol.toStringTag]): the class's other members are generated as usual, and places using it (directly or indirectly) report the reason explicitly.
class Bag {
  #items: number[] = []
  add(x: number) { this.#items.push(x); return this }
  get [Symbol.toStringTag]() { return 'Bag' }
  tag() { return this[Symbol.toStringTag] }
}
const b = new Bag().add(1).add(2)
console.log(b.tag())
