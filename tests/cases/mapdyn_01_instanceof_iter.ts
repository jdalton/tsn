const m = new Map<string, number>([['a', 1], ['b', 2]])
const s = new Set<number>([1, 2, 3])
const things: unknown[] = [m, s, 1, 'x', [1], { a: 1 }, null, new Map<number, string>([[7, 'q']])]
for (const x of things) console.log(x instanceof Map, x instanceof Set)
function sizeOf(v: unknown): number {
  if (v instanceof Map || v instanceof Set) return v.size
  return -1
}
console.log(things.map(sizeOf).join(','))
function entriesOf(v: unknown): string {
  const out: string[] = []
  if (v instanceof Map) {
    for (const [k, val] of v.entries()) out.push(`${k}=${val}`)
  } else if (v instanceof Set) {
    for (const x of v) out.push(`${x}`)
  }
  return out.join(';')
}
for (const x of things) console.log(entriesOf(x))
const u: unknown = m
const back = u as Map<string, number>
back.set('c', 3)
console.log(m.size, m.get('c'))
let n = 0
for (const e of u as Iterable<unknown>) n++
console.log(n)
const copy = new Map(u as Map<any, any>)
copy.set('z', 26)
console.log(copy.size, m.size, JSON.stringify([...copy.keys()]))
const sm = new Map<string, unknown>()
console.log(sm instanceof Map, (s as Set<number> | Map<string, number>) instanceof Set)
