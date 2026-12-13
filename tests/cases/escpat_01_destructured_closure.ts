type V = (value: unknown) => boolean | string
type Props = { type: string; schema: unknown; coercer?: (v: unknown) => unknown; validator?: V; refiner?: V; entries?: (v: unknown) => string[] }
class St {
  TYPE!: unknown
  type: string
  schema: unknown
  coercer: (v: unknown) => unknown
  validator: (value: unknown) => string[]
  refiner: (value: unknown) => string[]
  entries: (v: unknown) => string[]
  constructor(props: Props) {
    const { type, schema, coercer = (v: unknown) => v, validator, refiner, entries = () => [] } = props
    if (type === '') throw new Error('empty type')
    this.type = type
    this.schema = schema
    this.coercer = coercer
    this.entries = entries
    if (validator) {
      this.validator = (value) => {
        const r = validator(value)
        return r === true ? [] : [String(r)]
      }
    } else {
      this.validator = () => []
    }
    if (refiner) {
      this.refiner = (value) => {
        const r = refiner(value)
        return r === true ? [] : [String(r)]
      }
    } else {
      this.refiner = () => []
    }
  }
}
function num(): St {
  return new St({ type: 'number', schema: null, validator: (v) => typeof v === 'number' || 'not a number' })
}
function optional(s: St): St {
  return new St({
    ...s,
    validator: (value) => value === undefined || s.validator(value).length === 0 || s.validator(value)[0],
    refiner: (value) => value === undefined || s.refiner(value).length === 0,
  })
}
function churn(n: number): number {
  let t = 0
  for (let i = 0; i < n; i++) {
    const o = { a: i, b: [i, i * 2, i * 3], c: 'x' + i, d: i % 3, e: [i], f: (x: number) => x + i }
    t += o.b[1] + o.f(1) + o.e.length
  }
  return t
}
function buildAll(): St[] {
  const all: St[] = []
  for (let i = 0; i < 50; i++) all.push(optional(num()))
  return all
}
const all = buildAll()
console.log(churn(2000), all.length)
for (const s of all.slice(0, 3)) console.log(s.type, s.validator(undefined).length, s.validator(3).length, s.validator('x').join())
