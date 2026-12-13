// A function that only returns the Map it just created, with the result stored into a Map whose values have a different representation (minisearch's objectToNumericMap)
function toNumMap<T>(o: { [k: string]: T }): Map<number, T> {
  const m = new Map()
  for (const k of Object.keys(o)) m.set(parseInt(k, 10), o[k])
  return m
}
class Store {
  fields: Map<number, Record<string, unknown>> = new Map()
  load(js: { [id: string]: any }) { this.fields = toNumMap(js) }
}
const s = new Store()
s.load(JSON.parse('{"1":{"title":"a"},"2":{"title":"b","n":3}}'))
for (const [k, v] of s.fields) console.log(k, JSON.stringify(v))
s.fields.set(9, { x: true })
console.log(s.fields.size)
