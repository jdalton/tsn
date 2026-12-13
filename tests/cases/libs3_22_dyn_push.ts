// push on an array inside a dynamic value, hasOwnProperty on a dictionary with a shape table (minisearch's getOwnProperty(result.match, term).push(field))
type MatchInfo = { [term: string]: string[] }
const getOwnProperty = (object: any, property: string) =>
  Object.prototype.hasOwnProperty.call(object, property) ? object[property] : undefined
const m: MatchInfo = { a: ["x"] }
for (const [t, f] of [["a", "y"], ["b", "z"], ["a", "w"]]) {
  const match = getOwnProperty(m, t)
  if (match) {
    match.push(f)
  } else {
    m[t] = [f]
  }
}
console.log(JSON.stringify(m))
