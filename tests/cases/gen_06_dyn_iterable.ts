// An iterable stored in unknown: checking typeof x[Symbol.iterator], and iterating as an iterator
function isObject(x: unknown): x is { [key: string]: any; [key: symbol]: any } {
  return typeof x === 'object' && x != null
}
function isIterable<T>(x: unknown): x is Iterable<T> {
  return isObject(x) && typeof x[Symbol.iterator] === 'function'
}
class Bag {
  items: string[]
  constructor(items: string[]) { this.items = items }
  *[Symbol.iterator]() { yield* this.items }
}
class Plain { a = 1 }
function* gen() { yield 'g1'; yield 'g2' }
const values: unknown[] = [1, 'str', null, undefined, [1, 2], { a: 1 }, new Bag(['p', 'q']), new Plain(), gen(), true]
for (const v of values) {
  if (isIterable(v)) {
    const out: string[] = []
    for (const x of v) out.push(String(x))
    console.log('iterable', out.join(','))
  } else {
    console.log('not iterable', typeof v)
  }
}
function toList(result: unknown): unknown[] {
  let r = result
  if (!isIterable(r)) r = [r]
  const acc: unknown[] = []
  for (const x of r as Iterable<unknown>) acc.push(x)
  return acc
}
console.log(toList(5).length, toList(gen()).length, toList(new Bag(['a', 'b', 'c'])).length)
