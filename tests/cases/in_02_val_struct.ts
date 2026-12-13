// 'key' in on a small object stored by value (yaml's YAMLMap.add: `!('key' in pair)`)
class Pair<K = unknown, V = unknown> { key: K; value: V | null; constructor(key: K, value: V | null = null) { this.key = key; this.value = value } clone(): Pair<K, V> { return new Pair(this.key, this.value) } }
function isPair(x: any): x is Pair { return x instanceof Pair }
class M<K = unknown, V = unknown> {
  items: Pair<K, V>[] = []
  add(pair: Pair<K, V> | { key: K; value: V }): void {
    let _pair: Pair<K, V>
    if (isPair(pair)) _pair = pair
    else if (!pair || typeof pair !== 'object' || !('key' in pair)) {
      _pair = new Pair<K, V>(pair as any, (pair as any)?.value)
    } else _pair = new Pair(pair.key, pair.value)
    this.items.push(_pair)
  }
}
const m = new M<string, number>()
m.add({ key: 'a', value: 1 })
m.add(new Pair('b', 2))
console.log(m.items.map(p => p.key + '=' + p.value).join(' '))
