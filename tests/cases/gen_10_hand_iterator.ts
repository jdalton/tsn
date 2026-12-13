// A hand-written iterator object: { next() { return { value, done } } }
class Countdown implements Iterable<number> {
  from: number
  constructor(from: number) { this.from = from }
  [Symbol.iterator](): Iterator<number> {
    let c = this.from
    return {
      next(): IteratorResult<number> {
        if (c <= 0) return { done: true, value: undefined }
        return { done: false, value: c-- }
      },
    }
  }
}
function sum(xs: Iterable<number>) { let s = 0; for (const x of xs) s += x; return s }
for (const x of new Countdown(3)) console.log('cd', x)
console.log(sum(new Countdown(4)), [...new Countdown(2)].join(','))

function range(n: number): IterableIterator<string> {
  let i = 0
  return {
    next(): IteratorResult<string> {
      return i < n ? { done: false, value: 'r' + i++ } : { done: true, value: undefined }
    },
    return(): IteratorResult<string> {
      console.log('closed at', i)
      return { done: true, value: undefined }
    },
    [Symbol.iterator]() { return this },
  }
}
for (const s of range(5)) {
  if (s === 'r2') break
  console.log(s)
}
console.log(Array.from(range(3)).join('|'))
const it = range(2)
const a = it.next()
console.log(a.done, a.value)
