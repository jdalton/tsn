// { ...defaults, ...options }: defaults.fields is undefined and options.fields is always present. Previously, copying defaults.fields couldn't convert and aborted directly (minisearch constructor)
type Options = { fields: string[], idField?: string, store?: string[] }
type Full = { fields: string[], idField: string, store: string[], tag: string }
const defaults = { fields: undefined, idField: "id", store: [] as string[] }
function build(options: Options): Full {
  return { ...defaults, ...options, tag: "t" }
}
const a = build({ fields: ["x", "y"] })
console.log(a.fields.join(","), a.idField, a.store.length, a.tag)
const b = build({ fields: ["z"], idField: "key", store: ["s"] })
console.log(b.fields.join(","), b.idField, b.store.join(","), b.tag)
