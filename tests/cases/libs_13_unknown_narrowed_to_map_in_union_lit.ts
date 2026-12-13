// valibot's map(): `const input = dataset.value` (unknown) is narrowed via `input instanceof Map` and then placed into the literal of one union member.
// When picking which union member it is, use the narrowed type (Map), not the variable's own unknown.
interface MapItem {
  readonly type: "map"
  readonly origin: "key" | "value"
  readonly input: Map<unknown, unknown>
  readonly key: unknown
}
interface ArrayItem {
  readonly type: "array"
  readonly origin: "value"
  readonly input: unknown[]
  readonly key: number
}
type Item = MapItem | ArrayItem

function items(data: { value: unknown }): Item[] {
  const out: Item[] = []
  const input = data.value
  if (input instanceof Map) {
    for (const [inputKey] of input) {
      const item: MapItem = {
        type: "map",
        origin: "key",
        input,
        key: inputKey,
      }
      out.push(item)
    }
  }
  return out
}

function show(it: Item): string {
  if (it.type === "map") return "map/" + it.origin + "/" + String(it.key) + "/" + it.input.size
  return "array/" + it.key + "/" + it.input.length
}

const m = new Map<unknown, unknown>([["a", 1], [2, "b"]])
const got = items({ value: m })
console.log(got.length, got.map(show).join(" "))
console.log(got[0].input === m, items({ value: 5 }).length)
const arr: Item = { type: "array", origin: "value", input: [1, 2, 3], key: 1 }
console.log(show(arr))
