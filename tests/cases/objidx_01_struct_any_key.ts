class Checker { t: string; constructor(t: string) { this.t = t } ok(v: unknown) { return typeof v === this.t } }
type Schema = Record<string, Checker>
function check<S extends Schema>(schema: S, value: Record<string, unknown>): string[] {
  const out: string[] = []
  for (const key of Object.keys(value)) {
    const f = schema[key]
    if (f === undefined) out.push(key + ':unknown')
    else out.push(key + ':' + f.ok(value[key]))
    out.push(String(schema[key] === undefined))
  }
  return out
}
const s = { name: new Checker('string'), age: new Checker('number') }
console.log(check(s, { name: 'a', age: 'x', extra: 1 }).join(' '))
