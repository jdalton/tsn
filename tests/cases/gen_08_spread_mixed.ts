// An array literal with other elements mixed in spreads an iterator; writing Generator in a function parameter type
type F = { message: string }
class Err {
  failures: () => Array<F>
  constructor(failure: F, failures: () => Generator<F>) {
    let cached: Array<F> | undefined
    this.failures = () => {
      return (cached ??= [failure, ...failures()])
    }
  }
}
function* more(): Generator<F> {
  yield { message: 'b' }
  yield { message: 'c' }
}
const e = new Err({ message: 'a' }, more)
console.log(e.failures().map((f) => f.message).join(','))
console.log(e.failures() === e.failures())
function* nums() { yield 1; yield 2 }
const xs = [0, ...nums(), 3, ...[4, 5], ...nums()]
console.log(xs.join(' '))
console.log(Math.max(...nums()))
function f(...a: number[]) { return a.length }
console.log(f(...nums(), 9))
