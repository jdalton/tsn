type Ctx = { n: number }
class S<T = unknown, Sc = unknown> {
  readonly TYPE!: T
  type: string
  schema: Sc
  validator: (value: unknown, context: Ctx) => boolean
  #secret = 1
  constructor(props: { type: string; schema: Sc; validator?: (value: unknown, context: Ctx) => boolean }) {
    this.type = props.type
    this.schema = props.schema
    this.validator = props.validator ?? (() => true)
  }
  get kind(): string { return 'k' + this.#secret }
  check(v: unknown): boolean { return this.validator(v, { n: 0 }) }
}
function nullable<T, Sc>(s: S<T, Sc>): S<T | null, Sc> {
  return new S({ ...s, validator: (v, c) => v === null || s.validator(v, c) })
}
function described<T, Sc>(s: S<T, Sc>, name: string): S<T, Sc> {
  return new S({ ...s, type: name })
}
const num = new S<number, null>({ type: 'number', schema: null, validator: (v) => typeof v === 'number' })
const nn = nullable(num)
const d = described(nn, 'nnum')
console.log(nn.type, nn.check(null), nn.check(1), nn.check('x'), num.check(null))
console.log(d.type, d.check(null), d.schema, d.kind)
const sp = { ...num }
console.log(sp.type, sp.schema)
class P { a = 1; b = 'x'; m() { return 1 } }
class Q extends P { c = true }
const q = { ...new Q(), b: 'y' }
console.log(q.a, q.b, q.c)
