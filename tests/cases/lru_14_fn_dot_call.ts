// A function value's .call(thisArg, ...): the function value does not use this, so it is just a direct call
class Bag {
  items: [string, number][] = [['a', 1], ['b', 2]]
  forEach(fn: (v: number, k: string, self: Bag) => void, thisp: unknown = this) {
    for (const [k, v] of this.items) fn.call(thisp, v, k, this)
  }
}
const b = new Bag()
let sum = 0
b.forEach((v, k, self) => { sum += v; console.log(k, v, self.items.length) })
const g = (x: number, y = 10) => x + y
console.log(sum, g.call(null, 1), g.call(undefined, 1, 2))
