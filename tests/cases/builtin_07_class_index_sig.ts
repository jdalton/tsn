type F = { value: any; key: any; type: string; path: Array<any>; message: string; explanation?: string }
class SE extends TypeError {
  value: any
  key!: any
  type!: string
  path!: Array<any>
  [x: string]: any
  constructor(f: F, extra: { type: string; path: Array<any>; value: any; key: any }) {
    const msg = f.path.length === 0 ? f.message : `At path: ${f.path.join('.')} -- ${f.message}`
    super(f.explanation ?? msg)
    if (f.explanation != null) this.cause = msg
    Object.assign(this, extra)
    this.name = this.constructor.name
  }
}
const f: F = { value: 1, key: 'k', type: 'string', path: ['a', 'b'], message: 'bad' }
const e = new SE(f, { type: f.type, path: f.path, value: f.value, key: f.key })
console.log(e.message, e.name, e.type, e.key, e.value, e.path.length, String(e.explanation), String(e.cause))
console.log(e instanceof SE, e instanceof TypeError, e instanceof Error)
e.foo = 3
console.log(e.foo, typeof e.bar)
const g = new SE({ ...f, explanation: 'why' }, { type: 'x', path: [], value: null, key: undefined })
console.log(g.message, String(g.cause), g.type, g.value, g.key)
try { throw g } catch (x) { const err = x as SE; console.log(err.message, String(err.explanation)) }
