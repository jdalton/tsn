function* pairs(m: Map<string, number>, extra: Set<string>): Generator<[string, number]> {
  for (const [k, v] of m) {
    yield [k, v]
    if (k === 'a') m.set('late', 99)
  }
  for (const k of extra) {
    m.delete(k)
    yield [k, -1]
  }
  for (const k of m.keys()) yield [k, 0]
}
const m = new Map([['a', 1], ['b', 2], ['c', 3]])
for (const [k, v] of pairs(m, new Set(['b', 'zz']))) console.log(k, v)
function* firstTwo(s: Set<number>) {
  for (const x of s) { yield x; if (x >= 2) return }
}
const s = new Set([1, 2, 3, 4])
console.log([...firstTwo(s)].join(','))
for (let i = 0; i < 100; i++) { s.add(100 + i); s.delete(100 + i) }
console.log(s.size, [...s].join(','))
async function am(m: Map<string, number>) {
  let t = 0
  for (const [k, v] of m) { await null; t += v; console.log('async', k) }
  return t
}
am(new Map([['x', 1], ['y', 2]])).then((t) => console.log('total', t))
