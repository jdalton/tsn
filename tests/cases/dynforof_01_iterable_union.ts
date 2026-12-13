type R = boolean | string | { m?: string } | Iterable<boolean | string | { m?: string }>
function isIterable<T>(x: unknown): x is Iterable<T> {
  return typeof x === 'object' && x != null && typeof (x as any)[Symbol.iterator] === 'function'
}
function* list(r: R): Generator<string> {
  if (!isIterable(r)) {
    r = [r]
  }
  for (const x of r) {
    yield typeof x === 'object' ? 'obj:' + x.m : String(x)
  }
}
function* gen(): Generator<{ m?: string }> { yield { m: 'a' }; yield { m: 'b' } }
const cases: R[] = [true, 'msg', { m: 'z' }, [false, 'q'], gen()]
for (const c of cases) console.log([...list(c)].join(','))
