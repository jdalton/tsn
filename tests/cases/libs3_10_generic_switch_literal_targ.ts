// A switch branch unreachable by the type argument in a generic instantiation
const KEYS = 'KEYS'
const VALUES = 'VALUES'
interface Its<T> { KEYS: string; VALUES: T; ENTRIES: [string, T] }
type Kind<T> = keyof Its<T>
type Result<T, K extends Kind<T>> = Its<T>[K]
class Cur<T, K extends Kind<T>> {
  _type: K
  k: string
  v: T
  constructor(k: string, v: T, type: K) { this.k = k; this.v = v; this._type = type }
  result(): Result<T, K> {
    switch (this._type) {
      case VALUES: return this.v as Result<T, K>
      case KEYS: return this.k as Result<T, K>
      default: return [this.k, this.v] as Result<T, K>
    }
  }
}
const a = new Cur('a', 1, KEYS)
const b = new Cur('b', 2, VALUES)
const c = new Cur('c', 3, 'ENTRIES')
console.log(a.result().toUpperCase(), b.result() + 1, c.result()[0], c.result()[1])
