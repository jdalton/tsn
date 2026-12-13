// A class with toJSON, a subclass overrides toJSON, and the parent's toJSON is a generic method: JSON.stringify calls according to the actual class
type MapLike = Map<unknown, unknown> | Set<unknown> | Record<string | number | symbol, unknown>
class Coll {
  items: number[] = []
  toJSON<T extends MapLike = Map<unknown, unknown>>(_?: unknown, ctx?: { asMap: boolean }, Type?: { new (): T }): any {
    const m: Record<string, number> = {}
    for (const x of this.items) m["k" + x] = x
    return m
  }
}
class Sub extends Coll {
  toJSON(_?: unknown, ctx?: { asMap: boolean }): any {
    return this.items.map(x => x * 2)
  }
}
class Fwd extends Coll {
  toJSON(k?: unknown, ctx?: { asMap: boolean }): any {
    if (!ctx) return super.toJSON(k)
    return 0
  }
}
const a = new Coll()
a.items.push(1, 2)
const b = new Sub()
b.items.push(3)
const xs: Coll[] = [a, b]
console.log(JSON.stringify(xs))
console.log(JSON.stringify(a))
console.log(JSON.stringify(b))
console.log(JSON.stringify({ a, b }))
const f = new Fwd()
f.items.push(9)
console.log(JSON.stringify([f, { f }]))
