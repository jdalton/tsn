// `x || undefined` where x's static type is a non-nullable object but the value can be absent at runtime (an out-of-bounds index):
// the undefined side must reach the callee as undefined (unist-util-visit-parents: `is(node, index, parents[parents.length - 1] || undefined)`).
interface P {
  type: string
  children: P[]
}
function isRoot(n: P, parent?: P | null | undefined): string {
  return n.type + ':' + (parent === undefined ? 'root' : parent === null ? 'null' : parent.type)
}
const parents: P[] = []
const leaf: P = { type: 'leaf', children: [] }
console.log(isRoot(leaf, parents[parents.length - 1] || undefined))
parents.push({ type: 'list', children: [leaf] })
console.log(isRoot(leaf, parents[parents.length - 1] || undefined))
const q = parents[5] || undefined
console.log(q === undefined, q ? q.type : 'none')
const q2 = parents[5]
console.log(q2 === undefined, q2 ? q2.type : 'none')
