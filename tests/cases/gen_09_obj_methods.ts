// Methods in an object literal (including generator methods) as function fields
type Ctx = { path: string[] }
type Props = {
  type: string
  entries?: (value: unknown, ctx: Ctx) => Iterable<[string, unknown]>
  coercer?: (value: unknown) => unknown
  validator?: (value: unknown) => boolean | string
}
function make(p: Props) {
  const out: string[] = [p.type]
  if (p.entries) for (const [k, v] of p.entries({ a: 1, b: 'x' }, { path: [] })) out.push(k + '=' + String(v))
  if (p.coercer) out.push(String(p.coercer(5)))
  if (p.validator) out.push(String(p.validator(7)))
  return out.join(' ')
}
console.log(make({
  type: 'obj',
  *entries(value, ctx) {
    if (typeof value === 'object' && value !== null) {
      for (const k of Object.keys(value)) yield [k, (value as Record<string, unknown>)[k]]
    }
  },
  coercer(value) {
    return typeof value === 'number' ? value * 2 : value
  },
  validator(value) {
    return typeof value === 'number' || `bad ${String(value)}`
  },
}))
console.log(make({ type: 'plain' }))
