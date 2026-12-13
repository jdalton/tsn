// yaml's visit_: `node: unknown`, `if (isCollection(node)) for (... node.items.length ...) visit_(i, node.items[i], ...)`.
// Narrowing only affects the type; node is still a dynamic value, and reading the class instance's array field items by name (elements are class instances): the read-by-name hook previously only recognized scalar fields.
const T = Symbol('t')
class Pair { [T] = 'pair'; key: string; value: unknown; constructor(key: string, value: unknown) { this.key = key; this.value = value } }
class Coll { [T] = 'coll'; items: Pair[] = []; flow = false }
class Scalar { [T] = 'scalar'; value: string; constructor(value: string) { this.value = value } }
const isColl = (n: any): n is Coll => !!n && typeof n === 'object' && n[T] === 'coll'
const isPair = (n: any): n is Pair => !!n && typeof n === 'object' && n[T] === 'pair'
function walk(node: unknown, depth: number, out: string[]) {
  if (isColl(node)) {
    out.push(`${depth}:coll(${node.items.length})`)
    for (let i = 0; i < node.items.length; ++i) walk(node.items[i], depth + 1, out)
  } else if (isPair(node)) {
    out.push(`${depth}:pair ${node.key}`)
    walk(node.value, depth + 1, out)
  } else out.push(`${depth}:${node instanceof Scalar ? node.value : String(node)}`)
}
const inner = new Coll()
inner.items.push(new Pair('x', new Scalar('1')))
const root = new Coll()
root.items.push(new Pair('a', new Scalar('A')), new Pair('b', inner))
const out: string[] = []
walk(root, 0, out)
console.log(out.join(' | '))
