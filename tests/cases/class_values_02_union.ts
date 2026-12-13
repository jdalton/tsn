// A type whose construct signature returns "a union of several classes", used as a class value (yaml's Tag.nodeClass: { new (schema?: Schema): Node }):
// At new it is built according to the runtime class record (each class in the union, the common ancestor); the optional static method from is looked up at runtime by class record.
abstract class NodeBase {
  kind: number
  constructor(kind: number) {
    this.kind = kind
  }
  describe(): string {
    return "node" + this.kind
  }
}
class Leaf extends NodeBase {
  v: number
  constructor() {
    super(1)
    this.v = 0
  }
  static from(obj: unknown): Node {
    const s = new Leaf()
    s.v = obj as number
    return s
  }
}
class Group extends NodeBase {
  items: NodeBase[]
  constructor() {
    super(2)
    this.items = []
  }
}
class Other extends NodeBase {
  constructor() {
    super(3)
  }
}
type Node = Leaf | Group | Other
interface Tag {
  nodeClass?: {
    new (): Node
    from?: (obj: unknown) => Node
  }
  default?: boolean
}

const tags: Tag[] = [{ nodeClass: Group }, { nodeClass: Leaf }, { nodeClass: Other }]

function makeNode(tag: Tag | undefined, value: unknown): Node {
  const NodeClass = tag?.nodeClass ?? Leaf
  if (tag?.nodeClass && typeof tag.nodeClass.from === "function") {
    return tag.nodeClass.from(value)
  }
  return new NodeClass()
}

function show(n: Node): void {
  console.log(n.describe(), n instanceof Leaf, n instanceof Group, n instanceof NodeBase)
}

for (const tag of tags) {
  const n = makeNode(tag, 42)
  show(n)
}
console.log(makeNode({ nodeClass: Leaf }, 7).describe())
console.log(makeNode(undefined, 0).describe())
const first = new (tags[0].nodeClass ?? Leaf)()
console.log(first.kind, first instanceof Group)
