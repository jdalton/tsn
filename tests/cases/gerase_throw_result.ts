// A method returning T on an erased generic class throws: before converting the result from a dynamic value to the object at the call site, we must first check for an exception (previously it converted first and stopped on the spot)
class Parser<T> {
  key: string
  constructor(key: string) { this.key = key }
  Parse(v: unknown): T {
    if (typeof v === 'object' && v !== null && this.key in v) return v as T
    throw new Error('bad: ' + this.key)
  }
}
const ps: unknown[] = [new Parser<{ n: number }>('n'), new Parser<{ s: string }>('s')]
const p = ps[0] as Parser<{ n: number }>
console.log(JSON.stringify(p.Parse(JSON.parse('{"n":1}'))))
try {
  const r = p.Parse(JSON.parse('{"m":1}'))
  console.log('no throw', r.n)
} catch (e) {
  console.log('throws', (e as Error).message)
}
const q = ps[1] as Parser<{ s: string }>
console.log(q.Parse({ s: 'x' }).s)
