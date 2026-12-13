// Calling a method on a dynamic value where each class has a different signature (yaml: Collection.clone(schema?) and NodeBase.clone()):
// The method's type is a union of several function types; arguments are passed as given, and the extra implementations are not used.
abstract class NodeBase {
  tag = "n"
  clone(): NodeBase {
    return this
  }
}
class Leaf extends NodeBase {
  v = 1
  clone(): Leaf {
    const l = new Leaf()
    l.v = this.v + 100
    return l
  }
}
class Coll extends NodeBase {
  items: number[] = [1, 2]
  clone(prefix?: string): Coll {
    const c = new Coll()
    c.items = this.items.map(x => x * 10)
    if (prefix) c.tag = prefix + this.tag
    return c
  }
}
type N = Leaf | Coll
function isN(x: unknown): x is N {
  return x instanceof Leaf || x instanceof Coll
}
const vals: unknown[] = [new Leaf(), new Coll(), "s"]
for (let v of vals) {
  if (isN(v)) v = v.clone("p:")
  if (v instanceof Leaf) console.log("leaf", v.v, v.tag)
  else if (v instanceof Coll) console.log("coll", v.items.join(","), v.tag)
  else console.log("other", v)
}
