// A generic arrow function constant at module top level: monomorphized per call
const last = <T>(array: T[]): T | undefined => {
  return array[array.length - 1]
}
const pair = <A, B>(a: A, b: B): [A, B] => [a, b]
const first = <T = any>(xs: T[]): T => xs[0]
console.log(last([1, 2, 3]), last(["a", "b"]), last<number>([]))
const p = pair("x", 2)
console.log(p[0].toUpperCase(), p[1] + 1)
console.log(first([true, false]))
