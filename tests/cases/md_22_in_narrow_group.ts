// `'children' in node` narrows a node to `Node & Record<"children", unknown>`; when node values are a group (a union of node kinds
// sharing one struct), the narrowed intersection must use the same group (unist-util-visit-parents' factory).
interface Node {
  type: string
  data?: unknown
}
interface Parent extends Node {
  children: Node[]
}
interface Text extends Node {
  type: 'text'
  value: string
}
interface Para extends Parent {
  type: 'para'
  children: Array<Para | Text>
}
type Any = Para | Text

function walk(node: Node, depth: number, out: string[]): void {
  out.push(depth + ':' + node.type)
  if ('children' in node && node.children) {
    const asParent = node as Parent
    for (const c of asParent.children) walk(c, depth + 1, out)
  }
}
const tree: Any = { type: 'para', children: [{ type: 'text', value: 'a' }, { type: 'para', children: [{ type: 'text', value: 'b' }] }] }
const out: string[] = []
walk(tree, 0, out)
console.log(out.join(' '))

// the same check inside a closure that captures the node (unist-util-visit-parents' factory / visit)
function visitAll(tree: Node, visitor: (n: Node, parents: Parent[]) => void): void {
  factory(tree, [])()
  function factory(node: Node, parents: Parent[]) {
    return visit
    function visit(): void {
      visitor(node, parents)
      if ('children' in node && node.children) {
        const nodeAsParent = node as Parent
        const grand = parents.concat(nodeAsParent)
        let i = -1
        while (++i < nodeAsParent.children.length) factory(nodeAsParent.children[i], grand)()
      }
    }
  }
}
const seen: string[] = []
visitAll(tree, (n, ps) => seen.push(n.type + '/' + ps.length))
console.log(seen.join(' '))
const t: Any = { type: 'text', value: 'z' }
const ok = (n: Any) => (n.type === 'text' ? n.value : n.children.length)
console.log(ok(t), ok(tree))
