type Ctx = { indent: string; implicitKey?: boolean; inFlow: boolean | null }
interface CTag { tag: string; collection: 'map' | 'seq'; stringify?: never; default?: boolean }
function f(ctx: Ctx, kt: CTag) {
  const itemCtx = Object.assign({}, ctx, { indent: ctx.indent + '  ', type: null })
  console.log(itemCtx.indent.length, itemCtx.type, itemCtx.inFlow, itemCtx.implicitKey)
  const t = Object.assign({}, kt, { default: false })
  console.log(t.tag, t.collection, t.default, t.stringify === undefined)
}
f({ indent: '', implicitKey: true, inFlow: null }, { tag: '!x', collection: 'map' })
f({ indent: '    ', inFlow: true }, { tag: '!y', collection: 'seq', default: true })
const o: { a: number | null; b?: string | null } = { a: null, b: null }
console.log(Object.keys(o).join(','), JSON.stringify(Object.assign({}, o)))
for (const k in o) console.log(k)
