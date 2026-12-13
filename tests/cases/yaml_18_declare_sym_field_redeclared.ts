// yaml's NodeBase / Collection: the parent class `declare readonly [NODE_TYPE]: symbol`, written in with Object.defineProperty in the constructor;
// the subclass declares `declare [NODE_TYPE]: symbol` again. declare produces no runtime initialization: the value is still there after the subclass is constructed.
const NODE_TYPE = Symbol.for('yaml.node.type')
const SEQ = Symbol.for('yaml.seq')
abstract class NodeBase {
  declare readonly [NODE_TYPE]: symbol
  constructor(type: symbol) {
    Object.defineProperty(this, NODE_TYPE, { value: type })
  }
}
abstract class Collection extends NodeBase {
  declare [NODE_TYPE]: symbol
  items: unknown[] = []
}
class Seq extends Collection {
  constructor() { super(SEQ) }
}
function isNode(n: any): boolean {
  if (n && typeof n === 'object') switch (n[NODE_TYPE]) { case SEQ: return true }
  return false
}
const s = new Seq()
console.log(s[NODE_TYPE] === SEQ, isNode(s), isNode({}), s.items.length)
