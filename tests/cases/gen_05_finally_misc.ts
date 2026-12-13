// finally runs on early termination; throwing inside a generator; generic generators; a generator expression as a field; a closure capturing the generator's parameters
function* withFinally(n: number) {
  try {
    for (let i = 0; i < n; i++) yield i
  } finally {
    console.log('cleanup', n)
  }
}
for (const x of withFinally(5)) {
  if (x === 2) break
  console.log('got', x)
}
function firstOf(it: Iterable<number>): number {
  for (const x of it) return x
  return -1
}
console.log(firstOf(withFinally(3)))
try {
  for (const x of withFinally(4)) {
    if (x === 1) throw new Error('boom ' + x)
  }
} catch (e) {
  console.log('caught', (e as Error).message)
}

function* thrower() {
  yield 1
  throw new Error('inside')
}
try {
  for (const x of thrower()) console.log('t', x)
} catch (e) {
  console.log('caught2', (e as Error).message)
}

function* map<T, U>(xs: Iterable<T>, f: (x: T) => U): Generator<U> {
  for (const x of xs) yield f(x)
}
console.log([...map([1, 2, 3], (x) => 'n' + x)].join('|'))
console.log([...map(map(['a', 'bb'], (s) => s.length), (n) => n * 10)].join('|'))

type Holder = { items: () => Iterable<string> }
const h: Holder = {
  items: function* () {
    yield 'x'
    yield 'y'
  },
}
for (const s of h.items()) console.log('item', s)

function counter(start: number) {
  return function* () {
    let c = start
    while (c < start + 3) yield c++
  }
}
const mk = counter(10)
console.log([...mk()].join(','), [...mk()].join(','))

// The generator's return value and the value of yield*
function* inner(): Generator<number, string> {
  yield 1
  return 'done-inner'
}
function* outer() {
  const r = yield* inner()
  console.log('inner returned', r)
  yield 2
}
console.log([...outer()].join(','))

// next(value)
function* acc(): Generator<number, void, number> {
  let total = 0
  while (true) {
    const v = yield total
    total += v
  }
}
const a = acc()
a.next(0)
a.next(5)
console.log(a.next(7).value)
// Manually calling return()
const w = withFinally(10)
w.next()
const rr = w.return(undefined)
console.log(rr.done, w.next().done)
