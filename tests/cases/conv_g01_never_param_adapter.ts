type Ctx = { path: any[]; branch: any[]; n: number }
type Validator = (value: unknown, context: Ctx) => unknown
type Refiner<T> = (value: T, context: Ctx) => unknown
class S<T = unknown, Sc = unknown> {
  type: string
  schema: Sc
  refiner: (value: T, context: Ctx) => unknown
  validator: (value: unknown, context: Ctx) => unknown
  constructor(props: { type: string; schema: Sc; refiner?: Refiner<T>; validator?: Validator }) {
    const { type, schema, validator, refiner } = props
    this.type = type
    this.schema = schema
    if (refiner) { this.refiner = (v, c) => refiner(v, c) } else { this.refiner = () => [] }
    this.validator = validator ?? (() => [])
  }
  check(v: unknown, c: Ctx): string { return String(this.validator(v, c)) + '/' + String(this.refiner(v as T, c)) }
}
function define<T>(name: string, validator: Validator): S<T, null> {
  return new S({ type: name, schema: null, validator })
}
function never(): S<never, null> { return define('never', () => false) }
function num(): S<number, null> {
  return new S({ type: 'number', schema: null, validator: (v) => typeof v === 'number', refiner: (v, c) => v > c.n })
}
const nv = never(); console.log(nv.type, nv.schema, nv.check(1, { path: [], branch: [], n: 0 }))
const xs: S<any, any>[] = [num(), define<string>('s', (v) => typeof v === 'string')]
const c: Ctx = { path: [], branch: [], n: 2 }
for (const s of xs) console.log(s.type, s.schema, s.check(3, c))
