// o.hasOwnProperty(k) is the same as Object.hasOwn; a key required by the type (with the value written as undefined) also counts as present; arguments.length in a branch not reached (minisearch's getDefault, removeAll)
const defaults = { fuzzy: false, prefix: true, limit: 3 as number | undefined }
function getDefault(name: string): any {
  if (defaults.hasOwnProperty(name)) return (defaults as any)[name]
  throw new Error(`no ${name}`)
}
console.log(getDefault("prefix"), getDefault("fuzzy"), defaults.hasOwnProperty("x"))
const rec: Record<string, number> = { a: 1 }
console.log(rec.hasOwnProperty("a"), rec.hasOwnProperty("b"))
try { getDefault("zzz") } catch (e) { console.log((e as Error).message) }
class Store {
  items: number[] = []
  removeAll(xs?: number[]): void {
    if (xs) { this.items = this.items.filter(i => !xs.includes(i)) }
    else if (arguments.length > 0) { throw new Error("explicit undefined") }
    else { this.items = [] }
  }
}
const s = new Store(); s.items = [1, 2, 3]; s.removeAll([2]); console.log(s.items.join(","))
const opts = { a: 1, b: undefined as string | undefined, c: undefined }
const opt2: { a?: number, b?: string } = { a: 1 }
const keys = ["a", "b", "c", "d"]
console.log(keys.map(k => opts.hasOwnProperty(k)).join(","), opts.hasOwnProperty("b"), opts.hasOwnProperty("c"))
console.log(keys.map(k => opt2.hasOwnProperty(k)).join(","), opt2.hasOwnProperty("b"))
const getOwn = (object: any, property: string) =>
  Object.prototype.hasOwnProperty.call(object, property) ? object[property] : undefined
const dflt = { fields: undefined, idField: "id", n: 3, opt: undefined as number | undefined }
console.log(getOwn(dflt, "fields"), getOwn(dflt, "idField"), getOwn(dflt, "zz"), getOwn(dflt, "opt"))
console.log(JSON.stringify(dflt), Object.prototype.hasOwnProperty.call(dflt, "fields"))
