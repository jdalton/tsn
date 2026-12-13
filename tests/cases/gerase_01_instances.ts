// Converting between different instantiations of a generic class (yaml's `node is YAMLMap<K, V>`, `as YAMLMap<ParsedNode, ParsedNode>`),
// The generic class itself used as a value (`isMap ? YAMLMap : YAMLSeq`): erased into a single copy
class Pair<K = unknown, V = unknown> {
  key: K
  value: V | null
  constructor(key: K, value: V | null = null) {
    this.key = key
    this.value = value
  }
  get both(): [K, V | null] { return [this.key, this.value] }
}
class Coll { tag = '' }
class YMap<K = unknown, V = unknown> extends Coll {
  items: Pair<K, V>[] = []
  set(key: K, value: V): void { this.items.push(new Pair(key, value)) }
  get(key: K): V | undefined {
    const p = this.items.find(it => it.key === key)
    return p ? (p.value ?? undefined) : undefined
  }
  get size(): number { return this.items.length }
}
class YSeq<T = unknown> extends Coll {
  items: T[] = []
  add(x: T) { this.items.push(x) }
}
function isMap<K, V>(x: unknown): x is YMap<K, V> { return x instanceof YMap }
const m = new YMap<string, number>()
m.set('a', 1)
m.set('b', 2)
const u: unknown = m
if (isMap<unknown, unknown>(u)) {
  u.set('c', 'three')
  console.log(u.size, String(u.get('c')))
}
console.log(m.get('a')! + m.get('b')!, m.size)
const pairs = m.items.map(p => p.both.join('='))
console.log(pairs.join(','))
const mk = (isMapLike: boolean): new () => Coll => (isMapLike ? YMap : YSeq)
const C = mk(true)
const c = new C()
console.log(c instanceof YMap, c instanceof YSeq, c instanceof Coll)
const s = new YSeq<number>()
s.add(5)
const s2 = s as unknown as YSeq<string>
s2.add('x')
console.log(s.items.length, JSON.stringify(s2.items))
