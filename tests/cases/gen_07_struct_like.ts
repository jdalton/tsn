type Failure = { message: string; path: any[] }
type Context = { path: any[] }
type Result = boolean | string | Partial<Failure> | Iterable<boolean | string | Partial<Failure>>
type Validator = (value: unknown, context: Context) => Result
type Coercer<T = unknown> = (value: T, context: Context) => unknown
function* toFailures(result: Result): IterableIterator<Failure> {
  yield { message: String(result), path: [] }
}
class Struct<T = unknown, S = unknown> {
  type: string
  schema: S
  coercer: (value: unknown, context: Context) => unknown
  validator: (value: unknown, context: Context) => Iterable<Failure>
  entries: (value: unknown, context: Context) => Iterable<[string | number, unknown, Struct<any> | Struct<never>]>
  constructor(props: { type: string; schema: S; coercer?: Coercer; validator?: Validator; entries?: Struct<T, S>['entries'] }) {
    const { type, schema, validator, coercer = (value: unknown) => value, entries = function* () {} } = props
    this.type = type
    this.schema = schema
    this.entries = entries
    this.coercer = coercer
    if (validator) {
      this.validator = (value, context) => {
        const result = validator(value, context)
        return toFailures(result)
      }
    } else {
      this.validator = () => []
    }
  }
}
function define<T>(name: string, validator: Validator): Struct<T, null> {
  return new Struct({ type: name, schema: null, validator })
}
const s = define<number>('num', (v) => typeof v === 'number')
for (const f of s.validator(1, { path: [] })) console.log(f.message)
console.log(s.type, [...s.entries(1, { path: [] })].length)
