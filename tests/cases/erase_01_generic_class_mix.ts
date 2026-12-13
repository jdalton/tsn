class Box<T = unknown, S = unknown> {
  readonly TYPE!: T
  type: string
  schema: S
  check: (v: T) => boolean
  constructor(props: { type: string; schema: S; check?: (v: T) => boolean }) {
    this.type = props.type
    this.schema = props.schema
    this.check = props.check ?? (() => true)
  }
  run(v: T): string { return this.type + ':' + this.check(v) }
}
function str(): Box<string, null> { return new Box({ type: 'string', schema: null, check: (v) => v.length > 1 }) }
function num(): Box<number, { n: number }> { return new Box({ type: 'number', schema: { n: 3 }, check: (v) => v > 2 }) }
function show(b: Box<any, any>, v: unknown) { console.log(b.type, b.check(v), b.run(v)) }
const s = str(), n = num()
console.log(s.check('ab'), n.check(5), s.run('a'), n.run(1), n.schema.n, s.schema)
show(s, 'xyz'); show(n, 7)
const all: Box<any, any>[] = [s, n]
for (const b of all) console.log(b.type, JSON.stringify(b.schema))
n.schema = { n: 9 }
console.log(n.schema.n)
