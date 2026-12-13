// Calling a function-holding field by name on a dynamic value (yaml merge.ts: `Object.assign(new Scalar(MERGE), { addToJSMap: addMergeToJSMap })`,
// addPairToJSMap.ts：`if (isNode(key) && key.addToJSMap) key.addToJSMap(ctx, map, value)`）
class NodeBase {
  declare addTo?: (m: Map<unknown, unknown>, v: unknown) => void
  kind = "node"
}
class Scalar extends NodeBase {
  value: unknown
  constructor(v: unknown) {
    super()
    this.value = v
  }
}
class Seq extends NodeBase {
  items: unknown[] = []
}
function isNode(x: unknown): x is Scalar | Seq {
  return x instanceof Scalar || x instanceof Seq
}
const merge = new Scalar("<<")
merge.addTo = (m, v) => {
  m.set("merged", v)
}
const keys: unknown[] = [merge, new Scalar("a"), new Seq(), 5]
const m = new Map<unknown, unknown>()
for (const k of keys) {
  if (isNode(k) && k.addTo) k.addTo(m, k.kind)
  else m.set(isNode(k) ? k.kind : k, "plain")
}
console.log([...m.entries()].map(([k, v]) => `${k}=${v}`).join(" "))
