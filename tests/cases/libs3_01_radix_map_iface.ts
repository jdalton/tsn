type LeafType = '' & { readonly __tag: unique symbol }
interface RadixTree<T> extends Map<string, T | RadixTree<T>> {
  get(key: LeafType): T | undefined
  get(key: string): RadixTree<T> | undefined
  set(key: LeafType, value: T): this
  set(key: string, value: RadixTree<T>): this
}
const LEAF = '' as LeafType
function walk<T>(t: RadixTree<T>, pre: string): void {
  for (const k of t.keys()) {
    if (k === LEAF) console.log(pre, t.get(LEAF))
    else walk<T>(t.get(k)!, pre + k)
  }
}
const m: RadixTree<number> = new Map()
const c: RadixTree<number> = new Map()
c.set(LEAF, 3)
m.set('ab', c)
walk(m, '')
console.log(Array.from(m.keys()).join())
const [kk, vv] = m.entries().next().value!
console.log(kk)
