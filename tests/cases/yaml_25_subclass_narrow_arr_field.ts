// yaml's Collection `declare items: unknown[]`, YAMLMap `items: Pair<K, V>[] = []`: the parent class's method reads elements as dynamic values, the subclass writes by pointer,
// a misread (when YAMLMap_e is registered before Collection, even the check is skipped). Now the subclass also stores in the parent class's cell representation (elements are dynamic values).
class Pair<K = unknown> { key: K; constructor(k: K) { this.key = k } }
abstract class Coll {
  declare items: unknown[]
  allPairs(): boolean { return this.items.every(n => n instanceof Pair) }
  count(): number { return this.items.length }
}
class Map1<K = unknown> extends Coll {
  items: Pair<K>[] = []
  static from<K>(ks: K[]): Map1<K> { const m = new Map1<K>(); for (const k of ks) m.items.push(new Pair(k)); return m }
}
const isMap = <K>(n: any): n is Map1<K> => n instanceof Map1
const m = Map1.from(['a', 'b'])
const u: unknown = m
if (isMap<number>(u)) console.log(u.count())
const k = Math.random() > 2 ? Map1 : Map1
console.log(new k().count())
console.log(m.allPairs(), m.count(), m.items.map(p => p.key).join(','))
