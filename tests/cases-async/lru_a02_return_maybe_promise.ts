type BF<V> = Promise<V | undefined> & { __s?: V; __r?: BF<V> }
class C<V> {
  async fetch(v: BF<V>, stale: boolean): Promise<V | undefined> {
    return stale ? v.__s : (v.__r = v)
  }
}
const mk = (x: number): BF<number> => {
  const p = new Promise<number | undefined>(r => setTimeout(() => r(x), 1)) as BF<number>
  p.__s = x - 1
  return p
}
const c = new C<number>()
c.fetch(mk(5), true).then(v => console.log('stale', v))
c.fetch(mk(7), false).then(v => console.log('fresh', v))
