// const map = new Map() (no type annotation) then return map: follows the function's declared return type
const toNumMap = <T>(object: { [key: string]: T }): Map<number, T> => {
  const map = new Map()
  for (const key of Object.keys(object)) {
    map.set(parseInt(key, 10), object[key])
  }
  return map
}
const m = toNumMap({ "1": "x", "2": "y" })
console.log(m.get(2), m.size, [...m.keys()].join())
async function load(xs: string[]): Promise<Map<string, number>> {
  const out = new Map()
  for (const x of xs) out.set(x, x.length)
  return out
}
load(["ab", "c"]).then((r) => console.log(r.get("ab"), r.get("c")))
