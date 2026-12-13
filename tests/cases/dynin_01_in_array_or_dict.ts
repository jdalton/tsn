function isObject(x: unknown): x is { [key: string]: any } {
  return typeof x === 'object' && x != null
}
function put(value: unknown, k: string | number, v: unknown): unknown {
  if (isObject(value)) {
    if (v !== undefined || k in value) value[k] = v
  }
  return value
}
const arr: unknown = [1, 2]
console.log(JSON.stringify(put(arr, 1, 5)), JSON.stringify(put(arr, 0, undefined)))
const obj: unknown = JSON.parse('{"a":1}')
console.log(JSON.stringify(put(obj, 'a', 'x')), JSON.stringify(put(obj, 'b', undefined)), JSON.stringify(put(obj, 'c', 3)))
