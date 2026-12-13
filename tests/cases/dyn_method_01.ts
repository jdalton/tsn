// Calling a method by name on a dynamic value (yaml's `if (isNode(key)) key = key.clone(schema)`):
// key is unknown, the type guard narrows it to a union of several classes, the representation is still a dynamic value, and the method dispatches by the runtime class record.
abstract class Base {
  kind: string
  constructor(kind: string) {
    this.kind = kind
  }
  abstract clone(tag?: string): Base
  toJSON(_arg?: unknown, ctx?: { depth: number }): unknown {
    return this.kind + (ctx ? ":" + ctx.depth : "")
  }
  addTo?(m: Map<unknown, unknown>, v: unknown): void
}
class Box<T = unknown> extends Base {
  value: T
  constructor(value: T) {
    super("box")
    this.value = value
  }
  clone(tag?: string): Box<T> {
    const b = new Box(this.value)
    if (tag) b.kind = tag
    return b
  }
  toJSON(_arg?: unknown, ctx?: { depth: number }): unknown {
    return { box: String(this.value), depth: ctx?.depth ?? -1 }
  }
}
class List extends Base {
  items: unknown[] = []
  constructor() {
    super("list")
  }
  clone(tag?: string): List {
    const l = new List()
    l.items = this.items.slice()
    if (tag) l.kind = tag
    return l
  }
  addTo(m: Map<unknown, unknown>, v: unknown): void {
    m.set("list" + this.items.length, v)
  }
}
type Node = Box | List
function isNode(x: unknown): x is Node {
  return x instanceof Box || x instanceof List
}
class Pair<K = unknown, V = unknown> {
  key: K
  value: V
  constructor(key: K, value: V) {
    this.key = key
    this.value = value
  }
  clone(tag?: string): Pair<K, V> {
    let { key, value } = this
    if (isNode(key)) key = key.clone(tag) as unknown as K
    if (isNode(value)) value = value.clone(tag) as unknown as V
    return new Pair(key, value)
  }
}
function toJS(value: any, ctx?: { depth: number }): any {
  if (value && typeof value.toJSON === "function") return value.toJSON("x", ctx)
  return value
}
const l = new List()
l.items.push(1, 2)
const pairs: Pair[] = [new Pair<unknown, unknown>(new Box(3), l), new Pair<unknown, unknown>("k", 5)]
for (const p of pairs) {
  const c = p.clone("copy")
  console.log(JSON.stringify(toJS(c.key, { depth: 1 })), JSON.stringify(toJS(c.value)))
  console.log(c.key === p.key, isNode(c.key) ? c.key.kind : "plain")
}
const m = new Map<unknown, unknown>()
for (const p of pairs) {
  const k = p.value
  if (isNode(k) && k.addTo) k.addTo(m, "v")
}
console.log(m.size, [...m.keys()].join(","))
