class Range {
  n: number
  constructor(n: number) { this.n = n }
  *[Symbol.iterator]() {
    for (let i = 0; i < this.n; i++) yield i
  }
}
for (const x of new Range(3)) console.log(x)
console.log([...new Range(4)].join(","))
console.log(Array.from(new Range(2)).join(","))
function sum(xs: Iterable<number>) { let s = 0; for (const x of xs) s += x; return s }
console.log(sum(new Range(5)), sum([1, 2, 3]))

// A subclass overrides [Symbol.iterator](); traversing through the parent-class type
class Evens extends Range {
  *[Symbol.iterator]() {
    for (let i = 0; i < this.n; i++) yield i * 2
  }
}
const rs: Range[] = [new Range(2), new Evens(3)]
for (const r of rs) console.log([...r].join(' '), sum(r))
// Using this inside a generator method, and yield* another iterable
class Pair {
  a: Range
  b: number[]
  constructor(a: Range, b: number[]) { this.a = a; this.b = b }
  *[Symbol.iterator](): Generator<number> {
    yield* this.a
    yield* this.b
  }
}
const p = new Pair(new Range(2), [7, 8])
console.log([...p].join(','), Array.from(p).length)
const pi: Iterable<number> = p
for (const x of pi) console.log('pi', x)
for (const x of pi) { console.log('again', x); break }
