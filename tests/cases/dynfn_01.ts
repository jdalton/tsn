type Fn1 = (key: number, node: string) => string | void
type Visitor = Fn1 | { Str?: (key: number, node: string) => string | void; Num?: (k: number) => void }

function run(v: Visitor, key: number, node: string): string {
  if (typeof v === 'function') {
    const r = v(key, node)
    return 'fn:' + (r ?? 'none')
  }
  const r = v.Str?.(key, node)
  v.Num?.(key)
  return 'obj:' + (r ?? 'none')
}

console.log(run((k, n) => n + k, 1, 'a'))
console.log(run((k, n) => { }, 2, 'b'))
console.log(run({ Str: (k, n) => n.toUpperCase() + k }, 3, 'c'))
// After boxing into a dynamic value, calling with another signature: the extra parameters are undefined
const d: any = (a: number, b: string, c?: string) => `${a}|${b}|${c}`
const g = d as (a: number, b: string) => string
console.log(g(5, 'x'))
