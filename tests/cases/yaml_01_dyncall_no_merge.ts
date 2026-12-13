// yaml: call createNode(schema, value, ctx) by name on a dynamic value; the candidates also include Doc.createNode(value, options):
// That candidate cannot convert the arguments (it only stops when reached at runtime), so CreateNodeContext and CreateNodeOptions should not be merged into one struct because of it.
// (After merging, fields deleted from ctx would count as "changed", and the options object could not be copied into createNode's parameter.)
interface CreateNodeOptions {
  keepUndefined?: boolean
  onTagObj?: (t: string) => void
  tag?: string
}
interface CreateNodeContext {
  keepUndefined: boolean
  onAnchor: (source: unknown) => string
  onTagObj?: (t: string) => void
  name: string
  schema: Schema
}
class Schema { id: string; constructor(id: string) { this.id = id } }
interface DocumentOptions { version?: string; strict?: boolean; schema?: string | Schema }

class Tag {
  createNode(name: string, value: unknown, ctx: CreateNodeContext): string {
    if (ctx.onTagObj) {
      ctx.onTagObj(name)
      delete ctx.onTagObj
    }
    return ctx.schema.id + ':' + name + '(' + String(value) + (ctx.keepUndefined ? '!' : '') + ')'
  }
}

class Doc {
  out: string
  constructor(value: unknown, options?: DocumentOptions & CreateNodeOptions) {
    this.out = this.createNode(value, null, options)
  }
  createNode(value: unknown, replacer?: ((k: string) => string) | null, options?: CreateNodeOptions): string {
    if (replacer) value = replacer(String(value))
    const { keepUndefined, onTagObj, tag } = options ?? {}
    const ctx: CreateNodeContext = { keepUndefined: keepUndefined ?? false, onAnchor: () => 'a', onTagObj, name: tag ?? 'str', schema: new Schema('core') }
    const t: any = tags[value === 1 ? 0 : 1]
    return t.createNode(ctx.name, value, ctx)
  }
}
const tags: unknown[] = [new Tag(), new Tag()]

const seen: string[] = []
const d = new Doc(1, { version: '1.1', schema: 'core', keepUndefined: true, onTagObj: t => { seen.push(t) } })
console.log(d.out, seen.join(';'))
const d2 = new Doc('x', { tag: 'seq' })
console.log(d2.out, d2.createNode(2, undefined, { onTagObj: t => seen.push('again ' + t) }), seen.length)
// A pair that genuinely needs merging elsewhere (fields changed, cannot copy): make that merge round actually run.
type Bounds = { min?: number; max?: number }
type Range = { min?: number; max?: number; step?: number }
const rs: Range[] = [{ min: 1, step: 2 }]
const bs: Bounds[] = rs
bs.push({ max: 5 })
rs[0].min = 7
console.log(rs.length, bs[0].min, rs[1].max, rs[1].step)
