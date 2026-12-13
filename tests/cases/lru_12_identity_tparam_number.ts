// The generic class's type parameter is compared by identity, but in the instance it is number: elsewhere the object is copied into a narrower options type, which is fine
interface SetOpts { ttl?: number; size?: number }
interface Entry { value: number; ttl?: number; size?: number; start?: number }
class Box<V extends {}> {
  v?: V
  n = 0
  put(x: V, o: SetOpts = {}) { if (x !== this.v) this.n++; this.v = x; return `${this.n} ${o.ttl} ${o.size}` }
}
const b = new Box<number>()
const e: Entry = { value: 3, ttl: 9 }
e.start = 1
console.log(b.put(e.value, e), b.put(3), b.put(4, { size: 2 }))
