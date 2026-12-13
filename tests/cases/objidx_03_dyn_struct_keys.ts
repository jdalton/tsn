class Box<T = unknown, S = unknown> {
  readonly TYPE!: T
  type: string
  schema: S
  constructor(props: { type: string; schema: S }) {
    this.type = props.type
    this.schema = props.schema
  }
}
type Schema = Record<string, Box<any, any>>
function str(): Box<string, null> { return new Box({ type: 'string', schema: null }) }
function obj(): Box<Record<string, unknown>, null>
function obj<S extends Schema>(schema: S): Box<{ [K in keyof S]: S[K]['TYPE'] }, S>
function obj<S extends Schema>(schema?: S): any {
  return new Box({ type: 'object', schema: schema ? schema : null })
}
function show(b: Box<any, any>) { console.log(b.type, JSON.stringify(Object.keys(b.schema ?? {}))) }
show(str()); show(obj({ a: str(), b: str() })); show(obj())
const u: any = { z: 1, a: 'x', m: [1, 2] }
console.log(Object.keys(u).join(','), JSON.stringify(Object.values(u)), JSON.stringify(Object.entries(u)))
for (const k in u) console.log('key', k)
const opt: { a?: number; b: string } = { b: 'q' }
const uo: unknown = opt
console.log(Object.keys(uo as object).join(','))
