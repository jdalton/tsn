// The generic class itself passed to an unknown parameter: all type arguments share one class (the same one in JS), typeof is function, and identity comparison says they are equal
let seen: unknown = undefined
const same = (x: unknown): boolean => {
  const r = seen === undefined || seen === x
  seen = x
  return r
}
class Pair<A, B> {
  a: A
  b: B
  constructor(a: A, b: B) {
    this.a = a
    this.b = b
  }
  report(): string {
    return `${typeof (Pair as unknown)} ${same(Pair)}`
  }
}
console.log(new Pair(1, 'x').report())
console.log(new Pair('y', true).report())
console.log(new Pair(2, 3).report())
