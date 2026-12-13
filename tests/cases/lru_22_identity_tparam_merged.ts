// The generic class's type parameter is compared by identity (x !== this.v), and in the instance it is SetOpts: when an Entry is used as SetOpts it must not be copied into a new object (identity would not match).
// Two types merge into the same struct (see codegen/pi2.rs), the value is passed through as-is and identity is preserved. Before the w-pi2 merge this was explicitly rejected (formerly lru_r03).
interface SetOpts { ttl?: number; size?: number }
interface Entry { value: number; ttl?: number; size?: number; start?: number }
class Box<V extends {}> {
  v?: V
  n = 0
  put(x: V) { if (x !== this.v) this.n++; this.v = x; return this.n }
}
const take = (o: SetOpts) => o
const e: Entry = { value: 3, ttl: 9 }
const o = take(e)
const b = new Box<SetOpts>()
console.log(b.put(o), b.put(take(e)))
