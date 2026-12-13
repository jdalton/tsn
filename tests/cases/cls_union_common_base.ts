// A union of several classes with a common ancestor (some of them generic): the representation is determined by TypeScript's inheritance relationship and does not change with how far the class table is filled (see codegen/clsbase.rs)
interface AnchorData { count: number; res: unknown }
interface Ctx { anchors: Map<Node, AnchorData>; keep: boolean }
type Node = Alias | Scalar<unknown> | Box<unknown>
abstract class NodeBase {
  tag?: string
  abstract toJS(ctx: Ctx): unknown
  note(ctx: Ctx): void {
    const d = ctx.anchors.get(this as unknown as Node)
    if (d) d.count++
    else ctx.anchors.set(this as unknown as Node, { count: 1, res: this.toJS(ctx) })
  }
}
class Alias extends NodeBase { src = 'a'; toJS(ctx: Ctx): unknown { return this.src } }
class Scalar<T> extends NodeBase { value: T; constructor(value: T) { super(); this.value = value } toJS(ctx: Ctx): unknown { return this.value } }
class Box<T> extends NodeBase {
  items: Node[] = []
  v: T
  constructor(v: T) { super(); this.v = v }
  toJS(ctx: Ctx): unknown {
    const c: Ctx = { anchors: new Map(), keep: ctx.keep }
    for (const it of this.items) it.note(c)
    let n = 0
    for (const { count } of c.anchors.values()) n += count
    return n
  }
}
const b = new Box(1)
const s = new Scalar('x')
b.items.push(s, s, new Alias())
const ctx: Ctx = { anchors: new Map(), keep: true }
b.note(ctx); s.note(ctx); s.note(ctx)
for (const [k, { count, res }] of ctx.anchors) console.log(k instanceof Scalar, count, res)
