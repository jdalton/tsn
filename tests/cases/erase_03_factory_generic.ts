// Same as erase_02, with YMap a generic class (yaml's YAMLMap<K, V>, YAMLSet<T> extends YAMLMap<T, null>): the argument of super.toJSON(_, ctx, Set) takes the by-value evaluation path
type MapLike = Map<unknown, unknown> | Set<unknown> | Record<string | number | symbol, unknown>
abstract class NodeBase {
  abstract toJSON(): any
}
function addPair(map: MapLike, key: string, value: unknown) {
  if (map instanceof Map) map.set(key, value)
  else if (map instanceof Set) map.add(key)
  else map[key] = value
}
class YMap<K = unknown, V = unknown> extends NodeBase {
  k?: K; v?: V
  items: [string, number][] = []
  toJSON<T extends MapLike = Map<unknown, unknown>>(_?: unknown, ctx?: { mapAsMap: boolean }, Type?: { new (): T }): any {
    const map = Type ? new Type() : ctx?.mapAsMap ? new Map() : {}
    for (const [k, v] of this.items) addPair(map, k, v)
    return map
  }
}
class YSet<T = unknown> extends YMap<T, null> {
  toJSON(_?: unknown, ctx?: { mapAsMap: boolean }): any {
    return super.toJSON(_, ctx, Set)
  }
}
const m = new YMap()
m.items.push(["a", 1], ["b", 2])
const s = new YSet()
s.items.push(["x", 0], ["y", 0])
console.log(JSON.stringify(m.toJSON()))
const mm = m.toJSON(null, undefined, Map) as Map<unknown, unknown>
console.log(mm instanceof Map, mm.size, mm.get("b"))
const m2 = m.toJSON(null, { mapAsMap: true })
console.log(m2 instanceof Map, m2 instanceof Set)
const ss = s.toJSON() as Set<unknown>
console.log(ss instanceof Set, ss.size, ss.has("y"))
const ns: NodeBase[] = [m, s]
for (const n of ns) {
  const j = n.toJSON()
  console.log(j instanceof Map, j instanceof Set, JSON.stringify(j))
}
