// string | undefined += a dynamic value (entities' out += value)
type T = string | { value: string | null; next: Map<number, T> }
const m = new Map<number, T>(); m.set(1, "hello")
const node = ([{ value: null, next: m }] as (T | null)[])[0]
if (typeof node === "object" && node !== null) {
  const value = node.next.get(1)
  if (value != null) { let out: string | undefined = ""; out += value; console.log(out) }
}
// node: hello
// tsn: compound assignment where the right side is a dynamic value (any / unknown): the left side only supports numbers or strings
