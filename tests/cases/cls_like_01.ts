// At runtime a class instance, but phrased differently in the type: Readonly<Class>, Class & an interface narrowing its fields (yaml's Readonly<Collection>, Alias.Parsed & Alias)
class Coll {
  items: number[] = []
  comment: string | null = null
  sum(): number { return this.items.reduce((a, b) => a + b, 0) }
}
interface Parsed extends Coll { comment: string }
class Al extends Coll { source = 'x' }
function show(c: Readonly<Coll>): string { return `${c.items.length} ${c.comment} ${c.sum()}` }
function parsed(p: Parsed & Al): string { return p.comment + p.source + p.items.join("-") }
const c = new Coll()
c.items.push(1, 2, 3)
console.log(show(c))
const a = new Al() as Al & Parsed
a.comment = 'hi'
console.log(parsed(a), show(a))
class P<V = unknown> { value: V | null = null }
const ps: (P | undefined)[] = [new P(), undefined]
ps[0]!.value = 5
for (const p of ps) console.log(String(p?.value))
