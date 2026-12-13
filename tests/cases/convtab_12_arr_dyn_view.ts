// Arr(Dyn) -> Arr(T) is a checked view, not a copy (codegen/arrview.rs): a subclass narrows the parent's `unknown[]` field to
// Pair[] (the slot stays an array of dynamic values, codegen/fieldwiden.rs). Reads at type Pair[] — directly on the class
// and through an interface — see the stored array: element reads are checked and unboxed, writes box into the same array,
// so identity and mutations are shared both ways.
abstract class Coll {
  declare items: unknown[]
  flow = false
}
class Pair {
  k: string
  v: number
  constructor(k: string, v: number) {
    this.k = k
    this.v = v
  }
}
class M extends Coll {
  items: Pair[] = []
  add(p: Pair) {
    this.items.push(p)
  }
}
class S extends Coll {
  items: string[] = []
}
interface Parsed extends M {
  items: Pair[]
}
function sum(m: Parsed): number {
  let t = 0
  for (const p of m.items) t += p.v
  return t + m.items.length
}
function first(m: Parsed): string {
  return m.items[0].k
}
function grow(m: Parsed) {
  m.items.push(new Pair("z", 9))
}
const m = new M()
m.add(new Pair("a", 1))
m.add(new Pair("b", 2))
const pm = m as unknown as Parsed
console.log(sum(pm), first(pm))
grow(pm)
console.log(m.items.length, m.items[2].k, sum(pm))
// identity: the interface read and the class read are the same array, and so are its elements
console.log(pm.items === m.items, pm.items[0] === m.items[0])
m.items[1] = new Pair("c", 5)
console.log(first(pm), pm.items[1].k, sum(pm))
pm.items.splice(0, 1)
console.log(m.items.map((p) => p.k).join(","), m.items.indexOf(pm.items[0]))
// a whole Pair[] handed to a read-only, non-retaining parameter (codegen/dynarrarg.rs), through the class and the interface
function has(ps: Pair[], k: string): boolean {
  return ps.some((p) => p.k === k)
}
console.log(has(m.items, "z"), has(pm.items, "a"), has(pm.items, "c"))
const s = new S()
s.items.push("x")
s.items.push("y")
console.log(s.items.join(","), s.items[1].toUpperCase(), s.items.length)
