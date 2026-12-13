// A "possibly absent" string cast via as used as a Map key: not found (same as Node), no null-pointer read
class C<K> {
  m = new Map<K, number>()
  ks: (K | undefined)[] = [undefined, undefined]
  ok(i: number) { return this.m.get(this.ks[i] as K) === i }
  has(i: number) { return this.m.has(this.ks[i] as K) }
}
const c = new C<string>()
c.m.set('a', 0)
console.log(c.ok(0), c.has(1))
c.ks[0] = 'a'
console.log(c.ok(0), c.has(0))
