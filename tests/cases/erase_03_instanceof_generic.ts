class Box<T = unknown, S = unknown> {
  readonly TYPE!: T
  type: string
  schema: S
  check: (v: unknown) => boolean
  constructor(props: { type: string; schema: S; check?: (v: unknown) => boolean }) {
    this.type = props.type
    this.schema = props.schema
    this.check = props.check ?? (() => true)
  }
}
function str(): Box<string, null> { return new Box({ type: 'string', schema: null, check: (v) => typeof v === 'string' }) }
function num(): Box<number, null> { return new Box({ type: 'number', schema: null, check: (v) => typeof v === 'number' }) }
function arr<T extends Box<any>>(e: T): Box<T['TYPE'][], T> { return new Box({ type: 'array', schema: e, check: (v) => Array.isArray(v) }) }
function show(b: Box<any, any>, v: unknown) { console.log(b.type, b.check(v)) }
show(str(), 'x'); show(num(), 'x'); show(arr(num()), [1])
const all: Box<any, any>[] = [str(), num(), arr(str())]
for (const b of all) console.log(b.type, b instanceof Box)
const m = new Map<string, number>()
const u: unknown = m

class Other<T> { v!: T }
const o: unknown = new Other<number>()
console.log(o instanceof Box, o instanceof Other, (all[0] as unknown) instanceof Other)
