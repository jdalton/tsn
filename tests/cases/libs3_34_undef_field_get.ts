// A field whose type is exactly undefined: there is no slot in the struct, a dynamic read by key yields undefined, and hasOwnProperty is true (minisearch's getDefault)
const defaults = { fields: ["a"], searchOptions: undefined, idField: "id" }
function opt(o: Record<string, any>, k: string) { return o[k] }
console.log(opt(defaults, "searchOptions"), opt(defaults, "idField"), JSON.stringify(opt(defaults, "fields")))
console.log(Object.prototype.hasOwnProperty.call(defaults, "searchOptions"), Object.prototype.hasOwnProperty.call(defaults, "nope"))
