// yaml's initVisitor: `Object.assign({ Alias: v.Node, ... }, v.Value && { ... }, v)`, the result is a dynamic value.
// The target is a freshly written object literal (not an empty {}): no one else holds it, so copying into a new dictionary and modifying in place are indistinguishable.
// (In yaml the final merged visitor is an object of a union group: an omitted optional field and one given undefined are currently indistinguishable, so that step is not supported yet and stops at runtime.)
interface V { Node?: string; Value?: string }
function init(v: V, extra: unknown): any {
  return Object.assign<any, any, any>({ Map: v.Node, Seq: v.Node, n: 1 }, v.Value && { Map: v.Value }, extra)
}
const a = init({ Node: 'node' }, JSON.parse('{"n": 2, "z": true}'))
console.log(a.Map, a.Seq, a.n, a.z, Object.keys(a).join(','))
const b = init({ Node: 'node', Value: 'value' }, null)
console.log(b.Map, b.Seq, b.n, Object.keys(b).join(','))
const c = init({ Value: 'value' }, { Seq: 'own' })
console.log(c.Map, c.Seq, typeof c.Node, Object.keys(c).join(','), JSON.stringify(c))
