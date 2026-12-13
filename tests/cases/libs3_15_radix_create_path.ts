type LeafType = '' & { readonly __tag: unique symbol }
interface RadixTree<T> extends Map<string, T | RadixTree<T>> {
  get(key: LeafType): T | undefined
  get(key: string): RadixTree<T> | undefined
  set(key: LeafType, value: T): this
  set(key: string, value: RadixTree<T>): this
}
const LEAF = '' as LeafType
const createPath = <T = any>(node: RadixTree<T>, key: string): RadixTree<T> => {
  const keyLength = key.length
  outer: for (let pos = 0; node && pos < keyLength;) {
    for (const k of node.keys()) {
      if (k !== LEAF && key[pos] === k[0]) {
        const len = Math.min(keyLength - pos, k.length)
        let offset = 1
        while (offset < len && key[pos + offset] === k[offset]) ++offset
        const child = node.get(k)!
        if (offset === k.length) {
          node = child
        } else {
          const intermediate = new Map()
          intermediate.set(k.slice(offset), child)
          node.set(key.slice(pos, pos + offset), intermediate)
          node.delete(k)
          node = intermediate
        }
        pos += offset
        continue outer
      }
    }
    const child = new Map()
    node.set(key.slice(pos), child)
    return child
  }
  return node
}
const root: RadixTree<number> = new Map()
createPath(root, "abc").set(LEAF, 1)
createPath(root, "abd").set(LEAF, 2)
createPath(root, "x").set(LEAF, 3)
const dump = (t: RadixTree<number>, p: string): void => { for (const [k, v] of t) { if (k === LEAF) console.log(p, v); else dump(v as RadixTree<number>, p + k) } }
dump(root, "")
