// Symbol.iterator in Object(x): checking iterability (yaml's YAMLSeq.from / createNode)
class Bag { xs = [1, 2]; *[Symbol.iterator]() { yield* this.xs } }
class Plain { a = 1 }
function it(x: unknown): boolean { return !!x && Symbol.iterator in Object(x) }
const vals: unknown[] = ['str', [1], new Map(), new Set([1]), new Bag(), new Plain(), { a: 1 }, 5, true, null, undefined]
console.log(vals.map(it).join(','))
const arr = [3]
const pl = new Plain()
console.log(Symbol.iterator in Object(arr), Symbol.iterator in Object("s"), Symbol.iterator in Object(pl))
