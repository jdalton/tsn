// Calling methods and reading length on a union Stack | number[] (dynamic-value representation); storing in a class field an array of "values or Promises" produced by fill(undefined)
class Stack { heap: number[] = []; length = 0; push(n: number) { this.heap[this.length++] = n }; pop(): number { return this.heap[--this.length] } }
type StackLike = Stack | number[]
const make = (n: number): StackLike => n > 0 ? new Stack() : []
for (const n of [0, 1]) {
  const s = make(n)
  s.push(3)
  s.push(4)
  console.log(s.length, s.pop(), s.length, s.length !== 0 ? s.pop() : -1, s.length)
}
class Holder<V> {
  vals: (V | Promise<V> | undefined)[]
  constructor(max: number) {
    this.vals = Array.from({ length: max }).fill(undefined) as (V | Promise<V> | undefined)[]
  }
}
const h = new Holder<string>(3)
h.vals[1] = 'v'
console.log(h.vals.length, h.vals[0], h.vals[1])
for (const n of [0, 1]) {
  const s = make(n)
  s.push(1); s.push(2)
  s.length = 0
  console.log(s.length, (s.length = 1) + 1, s.length)
}
