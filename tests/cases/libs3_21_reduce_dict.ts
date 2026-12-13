// reduce building a dictionary item by item: xs.reduce((acc, x) => ({ ...acc, [k]: v }), {}) (minisearch's executeQuerySpec)
const getOwn = (o: { [k: string]: number } | undefined, k: string): number | undefined =>
  o != null && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined
function score(fields: string[], boost?: { [k: string]: number }): number {
  const boosts = fields.reduce((boosts, field) =>
    ({ ...boosts, [field]: getOwn(boost, field) || 1 }), {})
  return total(boosts, fields)
}
function total(b: { [f: string]: number }, fs: string[]): number {
  let s = 0
  for (const f of fs) s += b[f]
  console.log(JSON.stringify(b))
  return s
}
console.log(score(["title", "text", "title"], { title: 2 }))
console.log(score([]))
const byLen = ["aa", "b", "ccc"].reduce((acc, w) => ({ ...acc, [w]: w.length }), {})
console.log(JSON.stringify(byLen))
