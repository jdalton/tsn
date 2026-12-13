// dynamic value[string] ??= / ||= / &&= (hono's url.ts: results is a union of two dictionaries, stored by dynamic value).
function q(pairs: string[][], multiple: boolean): Record<string, string> | Record<string, string[]> {
  const results: Record<string, string> | Record<string, string[]> = Object.create(null)
  for (const [name, value] of pairs) {
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name]))) {
        results[name] = []
      }
      ;(results[name] as string[]).push(value)
    } else {
      results[name] ??= value
    }
  }
  return results
}
console.log(JSON.stringify(q([["a", "1"], ["b", "2"], ["a", "3"]], false)))
console.log(JSON.stringify(q([["a", "1"], ["b", "2"], ["a", "3"]], true)))
const d: Record<string, number> | Record<string, string> = Object.create(null)
d["x"] ||= 5
d["y"] = 0
d["y"] ||= 7
d["x"] &&= 9
d["z"] &&= 1
const r = (d["w"] ??= "w0")
console.log(JSON.stringify(d), r, d["z"])
