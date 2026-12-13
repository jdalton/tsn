// yaml stringifyCollection: itemCtx = Object.assign({}, ctx, { indent, type: null }) passed to a stringify that mutates ctx's fields
type Ctx = { indent: string; indentAtStart?: number; implicitKey?: boolean; inFlow: boolean | null; seen: Set<string> }
function str(item: string, ctx: Ctx): string {
  ctx.indentAtStart = (ctx.indentAtStart ?? 0) + item.length
  return ctx.indent + item + ':' + ctx.indentAtStart
}
function coll(items: string[], ctx: Ctx) {
  const itemCtx = Object.assign({}, ctx, { indent: ctx.indent + '  ', type: null })
  const lines: string[] = []
  for (const it of items) lines.push(str(it, itemCtx))
  return lines.join('\n') + '\n' + String(itemCtx.indentAtStart) + ' ' + String(ctx.indentAtStart)
}
const ctx: Ctx = { indent: '', inFlow: null, seen: new Set() }
console.log(coll(['a', 'bb', 'ccc'], ctx))
console.log(str('top', ctx))
