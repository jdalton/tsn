// Two mutually-referencing interfaces with the same fields, except that the self-referencing fields point to their own types (jsonc-parser's NodeImpl extends Node, returned as Node):
// Converting is still the same object (identity unchanged; changes to the original are visible)
interface Node {
  readonly type: string;
  readonly value?: any;
  readonly offset: number;
  readonly parent?: Node;
  readonly children?: Node[];
}
interface NodeImpl extends Node {
  type: string;
  value?: any;
  offset: number;
  parent?: NodeImpl;
  children?: NodeImpl[];
}
function build(): Node | undefined {
  const root: NodeImpl = { type: "array", offset: 0, children: [] };
  const kid: NodeImpl = { type: "number", offset: 1, value: 42, parent: root };
  root.children!.push(kid);
  const asNode: Node = kid;
  kid.offset = 7;
  console.log(asNode.offset, asNode === kid, asNode.parent === root);
  return root.children![0];
}
const n = build();
console.log(n?.type, n?.value, n?.parent?.type, n?.parent?.children?.length);
