// When filter's callback is written as a type predicate (TS 5.5+), the result array's type is narrowed: `(string | typeof G)[]` is said to be string[] after filter.
// At runtime the array may still contain undefined / null (the type is a lie): they remain in the array, join to an empty string, and still compare equal to undefined.
const G = Symbol('globstar')
const xs: (string | typeof G)[] = ['a', G, 'b']
const filtered = xs.filter(x => x !== G)
console.log(filtered.join('|'), filtered.length, filtered[0], String(filtered[1]))
function one(parts: (string | typeof G)[], i: number): string {
  const next = parts[i + 1]
  const prev = parts[i - 1]
  if (prev === undefined) return 'first:' + String(next)
  if (next === undefined) return 'last:' + String(prev)
  return String(prev) + '>' + String(next)
}
console.log(one(xs, 0), one(xs, 2), one(['a', 'b', 'c'], 1))
