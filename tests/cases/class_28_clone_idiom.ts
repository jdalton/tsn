// Shallow copy of a class instance: Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this))
// (yaml's NodeBase.clone). At runtime this may be a subclass instance, and the copy is still that subclass.
abstract class NodeBase {
  range?: number[]
  comment?: string
  clone(): this {
    const copy: this = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this))
    if (this.range) copy.range = this.range.slice()
    return copy
  }
  abstract show(): string
}
class Scalar extends NodeBase {
  value: number
  constructor(v: number) {
    super()
    this.value = v
  }
  show() {
    return `Scalar(${this.value}, ${this.comment}, ${this.range})`
  }
}
class Seq extends NodeBase {
  items: NodeBase[] = []
  show(): string {
    return `Seq[${this.items.map(i => i.show()).join(" ")}]`
  }
}
const s = new Scalar(1)
s.range = [0, 1]
s.comment = "c"
const s2 = s.clone()
s2.value = 2
s2.range![0] = 9
console.log(s.show(), s2.show(), s2 instanceof Scalar)
const q = new Seq()
q.items.push(s)
const nodes: NodeBase[] = [s, q]
for (const n of nodes) {
  const c = n.clone()
  console.log(c.show(), c === n, c instanceof Seq)
}
const q2 = q.clone()
q2.items.push(s2)
console.log(q.items.length, q2.items.length)
