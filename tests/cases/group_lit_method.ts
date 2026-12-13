// An object literal with a method inside a union group (yaml's visit(root, { Value(_key, node) { ... } }), where the visitor and asyncVisitor object types form a group): methods are picked by name (see codegen.rs variant_of)
class Sc { value: unknown; anchor?: string; constructor(value: unknown, anchor?: string) { this.value = value; this.anchor = anchor } }
class Mp { items: (Sc | Mp)[] = []; anchor?: string }
type VFn<T> = (key: number | null, node: T) => void | symbol
type Visitor = VFn<unknown> | { Scalar?: VFn<Sc>; Map?: VFn<Mp>; Value?: VFn<Sc | Mp> }
type AVFn<T> = (key: number | null, node: T) => void | symbol | Promise<void>
type AVisitor = AVFn<unknown> | { Scalar?: AVFn<Sc>; Map?: AVFn<Mp>; Value?: AVFn<Sc | Mp> }
function hasValue(v: Visitor | AVisitor): boolean { return typeof v === 'object' && !!v.Value }
type Other = { kind: 'a'; n: number } | { kind: 'b'; s: string }
function walk(node: Sc | Mp, v: Visitor, key: number | null = null): void {
  if (typeof v === 'function') { v(key, node); return }
  if (node instanceof Sc) { (v.Scalar ?? v.Value)?.(key, node) }
  else { (v.Map ?? v.Value)?.(key, node); node.items.forEach((it, i) => walk(it, v, i)) }
}
const root = new Mp(); root.anchor = 'r'
root.items.push(new Sc(1, 'one'), new Sc('x'), new Mp())
const seen: string[] = []
walk(root, { Value(_k: unknown, node: Sc | Mp) { if (node.anchor) seen.push(node.anchor) } })
walk(root, { Scalar(_k: unknown, node: Sc) { seen.push(String(node.value)) } })
walk(root, (k) => { seen.push('f' + k) })
console.log(seen.join(','))
const vv: Visitor = { Map() {} }
console.log(hasValue(vv), hasValue(() => {}))
const os: Other[] = [{ kind: 'a', n: 1 }, { kind: 'b', s: 'z' }]
console.log(os.map(o => o.kind === 'a' ? o.n : o.s).join(','))
