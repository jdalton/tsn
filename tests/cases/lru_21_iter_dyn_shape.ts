// A class iterator yields tuples, and the instance is iterated through a dynamic value: the conversion function needs the shape table (registered too late means an undeclared tsn_shape_x...)
class Bag<T> {
  items: T[] = [];
  *[Symbol.iterator](): Generator<[number, T]> {
    let i = 0
    for (const x of this.items) yield [i++, x]
  }
}
const b = new Bag<number>()
b.items.push(5, 6)
const u: unknown = b
for (const e of u as Iterable<unknown>) console.log(Array.isArray(e), String(e))
