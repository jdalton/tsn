class View<T> {
  tree: Map<string, T>
  prefix: string
  constructor(tree: Map<string, T> = new Map(), prefix = '') { this.tree = tree; this.prefix = prefix }
  sub(key: string): View<T> {
    for (const k of this.tree.keys()) {
      if (k === key) {
        const node = new Map()
        node.set(key, this.tree.get(key)!)
        return new View(node, key)
      }
    }
    return new View<T>()
  }
  first(): T | undefined { for (const v of this.tree.values()) return v; return undefined }
}
const v = new View<number>(new Map<string, number>([["a", 1], ["b", 2]]))
console.log(v.sub("b").first(), v.sub("a").prefix, v.sub("z").first())
