// A small object stored by value → dictionary; → an object with more optional fields (globally compared by identity)
class B { constructor(n: string) { this.n = n } n: string }
function keys(schema: Record<string, B>): string {
  return Object.keys(schema).map((k) => k + ':' + schema[k].n).join(',')
}
console.log(keys({ zeta: new B('z'), alpha: new B('a'), '2': new B('two') }))
const sch = { b: new B('bb'), a: new B('aa') }
console.log(keys(sch), sch.a.n)
type Opts = { coerce?: boolean; mask?: boolean; message?: string }
type Ctx = { coerce?: boolean; mask?: boolean; message?: string; path?: string[]; branch?: string[] }
function run(o: Ctx = {}): string { return [o.coerce, o.mask, o.message, o.path, o.branch].map((v) => String(v)).join('|') }
function validate(o: Opts = {}): string { return run(o) }
console.log(validate({ coerce: true }), validate(), validate({ message: 'm', mask: false }))
const x: unknown = {}
const y: unknown = {}
console.log(x === y)
