class C<K, V> {
  opts?: { cache: C<K, V> }
  m(): C<K, V> { return this }
  get(k: K): V | undefined { return undefined }
}
const c = new C<string, number>()
console.log(c.get('a'), c.m() === c)
