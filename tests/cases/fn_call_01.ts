// f.call(thisArg, …): since this cannot be read from a function value, it is just f(…) (yaml's `replacer.call(obj, key, value)`)
type Replacer = ((key: unknown, value: unknown) => unknown) | Array<string | number>
function apply(obj: unknown, replacer: Replacer | undefined, key: string, value: unknown): unknown {
  if (typeof replacer === 'function') return replacer.call(obj, key, value)
  else if (Array.isArray(replacer) && !replacer.includes(key)) return 'skip'
  return value
}
const log: string[] = []
const r = (k: unknown, v: unknown) => { log.push(String(k)); return typeof v === 'number' ? v * 10 : v }
console.log(apply({}, r, 'a', 4), apply(null, r, 'b', 'x'), apply({}, ['a'], 'b', 1), apply({}, undefined, 'c', 2))
console.log(log.join(','))
const add = (a: number, b: number) => a + b
console.log(add.call(undefined, 2, 3))
