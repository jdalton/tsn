// Object.assign: the target is a written object literal (treated as the first source, a new result); nullable sources (undefined copies nothing)
interface Opts { a: number; b?: string; c: boolean }
interface Ctx { indent: string; actualString?: boolean; opts: Opts }
const show = (o: Opts): string => `${o.a},${o.b},${o.c}`
function mk(o?: Partial<Opts>): Opts {
  return Object.assign({}, { a: 1, c: false } as Opts, o)
}
console.log(show(mk()), show(mk({ b: 'x' })), show(mk({ a: 5, c: true })))
function f(ctx: Ctx): string {
  const c2 = Object.assign({ actualString: true }, ctx)
  return c2.indent + '|' + c2.actualString + '|' + c2.opts.a
}
console.log(f({ indent: '>>', opts: mk() }))
console.log(f({ indent: '>>', actualString: false, opts: mk() }))
