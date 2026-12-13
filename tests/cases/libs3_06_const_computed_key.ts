type Op = 'or' | 'and'
const OR: Op = 'or'
const AND: Op = 'and'
type F = (a: number, b: number) => number
const ops: Record<Op, F> = {
  [OR]: (a, b) => a + b,
  [AND]: (a, b) => a * b,
}
console.log(ops.or(2, 3), ops[AND](2, 3))
const k = 'x' as const
const o = { [k]: 1, y: 2 }
console.log(o.x + o.y, JSON.stringify(o))
