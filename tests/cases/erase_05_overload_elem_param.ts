function print(v: any): string { return typeof v === 'string' ? JSON.stringify(v) : `${v}` }
function enums<U extends number, T extends readonly U[]>(values: T): string
function enums<U extends string, T extends readonly U[]>(values: T): string
function enums<U extends string | number, T extends readonly U[]>(values: T): string {
  const schema: any = {}
  const description = values.map((v) => print(v)).join()
  for (const key of values) {
    schema[key] = key
  }
  return description + ' ' + JSON.stringify(schema) + ' ' + values.includes('b' as any)
}
console.log(enums(['a', 'b']))
console.log(enums([1, 2, 3]))
const nums = [5, 6, 7]
const probe: unknown[] = [5, '5', 7, true, 8]
console.log(probe.map((p) => nums.includes(p as any) + ':' + nums.indexOf(p as any)).join(' '))
const strs = ['x', 'y']
console.log(['x', 1, 'y', null].map((p) => strs.includes(p as any)).join(' '))
