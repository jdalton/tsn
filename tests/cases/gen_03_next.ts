// Manually calling next(): { value, done }, the return value, and calling next() again after it has finished
function* g() {
  yield 1
  yield 2
  return 'end'
}
const it = g()
let r = it.next()
console.log(r.done, r.value)
r = it.next()
console.log(r.done, r.value)
const last = it.next()
console.log(last.done, last.value)
const again = it.next()
console.log(again.done, again.value)

// Destructuring the result of next()
function first<T>(input: Iterator<T>): T | undefined {
  const { done, value } = input.next()
  return done ? undefined : value
}
function* nums() {
  yield 7
  yield 8
}
console.log(first(nums()))
function* none(): Generator<number> {}
console.log(first(none()))

// A single generator object traversed in two passes: the second pass continues where the first stopped
const ns = nums()
for (const x of ns) {
  console.log('first loop', x)
  break
}
for (const x of ns) console.log('second loop', x)
