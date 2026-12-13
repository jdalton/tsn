// Object.assign whose target is a class instance: copies fields in place and returns the target itself
class Node0 { range?: number[]; comment?: string; addTo?: (m: Map<string, number>) => void }
class Coll extends Node0 {
  items: string[] = []
  flow = false
  size(): number { return this.items.length }
}
class MySet extends Coll { kind = 'set' }
class Scal extends Node0 { value: string; constructor(v: string) { super(); this.value = v } }

const m = new Coll()
m.items.push('a', 'b')
m.comment = 'c1'
const s = Object.assign(new MySet(), m)
console.log(s.kind, s.size(), s.items === m.items, s.comment, s.flow, s instanceof MySet, JSON.stringify(s.range))
const k = Object.assign(new Scal('<<'), { addTo: (mp: Map<string, number>) => { mp.set('merged', 1) } })
const mp = new Map<string, number>()
if (k.addTo) k.addTo(mp)
console.log(k.value, JSON.stringify([...mp]))
function withOpt(opt?: { comment?: string }): string | undefined { return Object.assign(new Scal('x'), opt).comment }
console.log(withOpt(), withOpt({}), withOpt({ comment: 'cc' }))
